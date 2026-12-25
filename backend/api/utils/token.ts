import jwt, { SignOptions } from "jsonwebtoken";
import { randomBytes, createHash } from "crypto";

interface TokenPayload {
  userId: string;
  organizationId: string;
  role: string;
}

export const generateAccessToken = (payload: TokenPayload): string => {
  const secret = process.env.JWT_ACCESS_SECRET;

  if (!secret) {
    throw new Error("JWT_ACCESS_SECRET is missing");
  }

  return jwt.sign(
    {
      organizationId: payload.organizationId,
      role: payload.role,
    },
    secret,
    {
      subject: payload.userId,
      expiresIn: (process.env.ACCESS_TOKEN_EXPIRES_IN ||
        "15m") as SignOptions["expiresIn"],
    },
  );
};

export const generateRefreshToken = (): string => {
  return randomBytes(64).toString("hex");
};

export const hashRefreshToken = (token: string): string => {
  return createHash("sha256").update(token).digest("hex");
};

export const getRefreshTokenExpiry = (): Date => {
  const days = Number(process.env.REFRESH_TOKEN_EXPIRES_DAYS || 7);

  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
};