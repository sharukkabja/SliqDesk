import { Server } from "socket.io";
import type { Server as HttpServer } from "http";
import jwt, { type JwtPayload } from "jsonwebtoken";

import prisma from "../config/prisma";

interface SocketAuth {
  userId: string;
  organizationId: string;
  role: "ADMIN" | "AGENT" | "VIEWER";
}

let io: Server | null = null;

// Initialize Socket.IO
export const initializeSocket = (httpServer: HttpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: process.env.FRONTEND_URL || "http://localhost:5173",
      credentials: true,
    },
  });

  // Socket authentication middleware
  io.use(async (socket, next) => {
    try {
      const secret = process.env.JWT_ACCESS_SECRET;

      if (!secret) {
        return next(new Error("JWT_ACCESS_SECRET is missing"));
      }

      // Get token from handshake auth or Authorization header
      let token = socket.handshake.auth?.token as string | undefined;

      if (!token) {
        const authorization =
          socket.handshake.headers.authorization;

        if (authorization?.startsWith("Bearer ")) {
          token = authorization.substring(7);
        }
      }

      if (!token) {
        return next(new Error("Authentication token required"));
      }

      // Verify JWT
      const decoded = jwt.verify(token, secret) as JwtPayload;

      const userId = decoded.sub;
      const organizationId = decoded.organizationId;

      if (
        typeof userId !== "string" ||
        typeof organizationId !== "string"
      ) {
        return next(new Error("Invalid authentication token"));
      }

      // Verify current user from database
      const user = await prisma.user.findFirst({
        where: {
          id: userId,
          organizationId,
          isActive: true,
        },
        select: {
          id: true,
          organizationId: true,
          role: true,
        },
      });

      if (!user) {
        return next(new Error("User not found or inactive"));
      }

      // Store verified user information
      socket.data.auth = {
        userId: user.id,
        organizationId: user.organizationId,
        role: user.role,
      } satisfies SocketAuth;

      next();
    } catch (error) {
      console.error("Socket authentication error:", error);
      next(new Error("Invalid or expired access token"));
    }
  });

  // Handle authenticated connections
  io.on("connection", async (socket) => {
    const auth = socket.data.auth as SocketAuth;

    // Automatically join server-controlled rooms
    const organizationRoom = `org:${auth.organizationId}`;
    const userRoom = `user:${auth.userId}`;

    await socket.join([organizationRoom, userRoom]);

    console.log(
      `Socket connected: ${auth.userId} | ${auth.role}`,
    );

    socket.on("disconnect", (reason) => {
      console.log(
        `Socket disconnected: ${auth.userId} | ${reason}`,
      );
    });
  });

  console.log("Socket.IO initialized successfully");

  return io;
};

// Get initialized Socket.IO instance
export const getIO = (): Server => {
  if (!io) {
    throw new Error("Socket.IO has not been initialized");
  }

  return io;
};

// Send event to a specific user
export const emitToUser = (
  userId: string,
  event: string,
  data: unknown,
) => {
  getIO().to(`user:${userId}`).emit(event, data);
};

// Send event to an organization
export const emitToOrganization = (
  organizationId: string,
  event: string,
  data: unknown,
) => {
  getIO().to(`org:${organizationId}`).emit(event, data);
};