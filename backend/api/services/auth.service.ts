import bcrypt from "bcryptjs";
import { randomBytes } from "crypto";
import prisma from "../config/prisma";
import { SignupInput } from "../validators/auth.validator";
import {
  generateAccessToken,
  generateRefreshToken,
  hashRefreshToken,
  getRefreshTokenExpiry,
} from "../utils/token";

export const signup = async (data: SignupInput) => {
  const email = data.email.toLowerCase().trim();

  // Check whether email already exists
  const existingUser = await prisma.user.findUnique({
    where: { email },
  });

  if (existingUser) {
    throw new Error("EMAIL_ALREADY_EXISTS");
  }

  // Hash password
  const passwordHash = await bcrypt.hash(data.password, 12);

  // Generate unique organization slug
  const baseSlug = data.organizationName
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  const slug = `${baseSlug}-${randomBytes(3).toString("hex")}`;

  // Generate refresh token
  const refreshToken = generateRefreshToken();
  const tokenHash = hashRefreshToken(refreshToken);

  // Create organization, admin and refresh token atomically
  const result = await prisma.$transaction(async (tx) => {
    const organization = await tx.organization.create({
      data: {
        name: data.organizationName.trim(),
        slug,
      },
    });

    const user = await tx.user.create({
      data: {
        name: data.name.trim(),
        email,
        passwordHash,
        role: "ADMIN",
        organizationId: organization.id,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        organizationId: true,
        isActive: true,
        createdAt: true,
      },
    });

    await tx.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash,
        expiresAt: getRefreshTokenExpiry(),
      },
    });

    const accessToken = generateAccessToken({
      userId: user.id,
      organizationId: organization.id,
      role: user.role,
    });

    return {
      organization,
      user,
      accessToken,
    };
  });

  return {
    ...result,
    refreshToken,
  };
};

// LOGIN
export const login = async (email: string, password: string) => {
  const normalizedEmail = email.toLowerCase().trim();

  const user = await prisma.user.findUnique({
    where: { email: normalizedEmail },
  });

  if (!user || !user.isActive) {
    throw new Error("INVALID_CREDENTIALS");
  }

  const isPasswordValid = await bcrypt.compare(
    password,
    user.passwordHash,
  );

  if (!isPasswordValid) {
    throw new Error("INVALID_CREDENTIALS");
  }

  const refreshToken = generateRefreshToken();

  const accessToken = generateAccessToken({
    userId: user.id,
    organizationId: user.organizationId,
    role: user.role,
  });

  await prisma.refreshToken.create({
    data: {
      userId: user.id,
      tokenHash: hashRefreshToken(refreshToken),
      expiresAt: getRefreshTokenExpiry(),
    },
  });

  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      organizationId: user.organizationId,
    },
    accessToken,
    refreshToken,
  };
};

// REFRESH TOKEN
export const refresh = async (oldRefreshToken: string) => {
  const oldTokenHash = hashRefreshToken(oldRefreshToken);

  const storedToken = await prisma.refreshToken.findUnique({
    where: { tokenHash: oldTokenHash },
    include: { user: true },
  });

  if (
    !storedToken ||
    storedToken.revokedAt ||
    storedToken.expiresAt <= new Date() ||
    !storedToken.user.isActive
  ) {
    throw new Error("INVALID_REFRESH_TOKEN");
  }

  const newRefreshToken = generateRefreshToken();
  const newTokenHash = hashRefreshToken(newRefreshToken);

  const accessToken = generateAccessToken({
    userId: storedToken.user.id,
    organizationId: storedToken.user.organizationId,
    role: storedToken.user.role,
  });

  // Rotate refresh token atomically.
  await prisma.$transaction(async (tx) => {
    const revoked = await tx.refreshToken.updateMany({
      where: {
        id: storedToken.id,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      data: {
        revokedAt: new Date(),
      },
    });

    if (revoked.count !== 1) {
      throw new Error("INVALID_REFRESH_TOKEN");
    }

    await tx.refreshToken.create({
      data: {
        userId: storedToken.userId,
        tokenHash: newTokenHash,
        expiresAt: getRefreshTokenExpiry(),
      },
    });
  });

  return {
    accessToken,
    refreshToken: newRefreshToken,
  };
};

// LOGOUT
export const logout = async (refreshToken: string) => {
  const tokenHash = hashRefreshToken(refreshToken);

  await prisma.refreshToken.updateMany({
    where: {
      tokenHash,
      revokedAt: null,
    },
    data: {
      revokedAt: new Date(),
    },
  });
};

// GET CURRENT USER
export const getMe = async (userId: string, organizationId: string) => {
  const user = await prisma.user.findFirst({
    where: {
      id: userId,
      organizationId,
      isActive: true,
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      organizationId: true,
      isActive: true,
      createdAt: true,
    },
  });

  if (!user) {
    throw new Error("USER_NOT_FOUND");
  }

  return user;
};