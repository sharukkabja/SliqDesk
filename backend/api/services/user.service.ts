
import bcrypt from "bcryptjs";
import prisma from "../config/prisma";
import { CreateUserInput } from "../validators/user.validator";
import type { GetUsersQuery } from "../validators/user.validator";


// 1. Create a new organization member
export const createUser = async (
  data: CreateUserInput,
  organizationId: string,
) => {
  const email = data.email.toLowerCase().trim();

  // Check whether email is already registered
  const existingUser = await prisma.user.findUnique({
    where: { email },
  });

  if (existingUser) {
    throw new Error("EMAIL_ALREADY_EXISTS");
  }

  // Never store plain-text passwords
  const passwordHash = await bcrypt.hash(data.password, 12);

  const user = await prisma.user.create({
    data: {
      name: data.name.trim(),
      email,
      passwordHash,
      role: data.role,
      organizationId,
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

  return user;
};

// 2. Update an existing member's role
export const updateUserRole = async (
  userId: string,
  organizationId: string,
  actorUserId: string,
  newRole: "ADMIN" | "AGENT" | "VIEWER",
) => {
  if (userId === actorUserId) {
    throw new Error("CANNOT_CHANGE_OWN_ROLE");
  }

  return prisma.$transaction(
    async (tx) => {
      // Find the target user inside the Admin's organization
      const targetUser = await tx.user.findFirst({
        where: {
          id: userId,
          organizationId,
          isActive: true,
        },
      });

      if (!targetUser) {
        throw new Error("USER_NOT_FOUND");
      }

      // Prevent removing the last active Admin
      if (targetUser.role === "ADMIN" && newRole !== "ADMIN") {
        const activeAdminCount = await tx.user.count({
          where: {
            organizationId,
            role: "ADMIN",
            isActive: true,
          },
        });

        if (activeAdminCount <= 1) {
          throw new Error("LAST_ADMIN_REQUIRED");
        }
      }

      return tx.user.update({
        where: {
          id_organizationId: {
            id: userId,
            organizationId,
          },
        },
        data: {
          role: newRole,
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
    },
    {
      isolationLevel: "Serializable",
    },
  );
};

// 3. Deactivate an organization member
export const deactivateUser = async (
  userId: string,
  organizationId: string,
  actorUserId: string,
) => {
  if (userId === actorUserId) {
    throw new Error("CANNOT_DEACTIVATE_SELF");
  }

  return prisma.$transaction(
    async (tx) => {
      // Find active user within the Admin's organization
      const targetUser = await tx.user.findFirst({
        where: {
          id: userId,
          organizationId,
          isActive: true,
        },
      });

      if (!targetUser) {
        throw new Error("USER_NOT_FOUND");
      }

      // Prevent deactivation of the last active Admin
      if (targetUser.role === "ADMIN") {
        const activeAdminCount = await tx.user.count({
          where: {
            organizationId,
            role: "ADMIN",
            isActive: true,
          },
        });

        if (activeAdminCount <= 1) {
          throw new Error("LAST_ADMIN_REQUIRED");
        }
      }

      // Deactivate the user
      const deactivatedUser = await tx.user.update({
        where: {
          id_organizationId: {
            id: userId,
            organizationId,
          },
        },
        data: {
          isActive: false,
        },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          organizationId: true,
          isActive: true,
        },
      });

      // Revoke all active refresh tokens of this user
      await tx.refreshToken.updateMany({
        where: {
          userId,
          revokedAt: null,
        },
        data: {
          revokedAt: new Date(),
        },
      });

      return deactivatedUser;
    },
    {
      isolationLevel: "Serializable",
    },
  );
};

// 4. Get organization members with filters and pagination
export const getUsers = async (
  organizationId: string,
  filters: GetUsersQuery,
) => {
  const { page, limit, search, role, isActive } = filters;

  const where = {
    organizationId,

    ...(role && { role }),

    isActive: isActive ?? true,

    ...(search && {
      OR: [
        {
          name: {
            contains: search,
            mode: "insensitive" as const,
          },
        },
        {
          email: {
            contains: search,
            mode: "insensitive" as const,
          },
        },
      ],
    }),
  };

  const [users, total] = await prisma.$transaction([
    prisma.user.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: {
        createdAt: "desc",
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
    }),

    prisma.user.count({ where }),
  ]);

  return {
    users,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};
