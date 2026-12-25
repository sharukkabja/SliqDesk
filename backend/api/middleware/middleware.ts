
import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

export interface AuthPayload {
  userId: string;
  organizationId: string;
  role: "ADMIN" | "AGENT" | "VIEWER";
}

export const authenticateToken = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader?.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Access token is required",
      });
    }

    const token = authHeader.split(" ")[1];
    const secret = process.env.JWT_ACCESS_SECRET;

    if (!secret) {
      throw new Error("JWT_ACCESS_SECRET is missing");
    }

    const decoded = jwt.verify(token, secret) as jwt.JwtPayload;

    if (!decoded.sub || !decoded.organizationId || !decoded.role) {
      return res.status(401).json({
        success: false,
        message: "Invalid access token payload",
      });
    }

    const auth: AuthPayload = {
      userId: decoded.sub,
      organizationId: decoded.organizationId,
      role: decoded.role,
    };

    res.locals.auth = auth;

    next();
  } catch {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired access token",
    });
  }
};
export const requireAdmin = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const auth = res.locals.auth as AuthPayload | undefined;

  if (!auth) {
    return res.status(401).json({
      success: false,
      message: "Authentication required",
    });
  }

  if (auth.role !== "ADMIN") {
    return res.status(403).json({
      success: false,
      message: "Only Admin can perform this action",
    });
  }

  next();
};

export const requireStaff = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const auth = res.locals.auth as AuthPayload | undefined;

  if (!auth) {
    return res.status(401).json({
      success: false,
      message: "Authentication required",
    });
  }

  if (auth.role !== "ADMIN" && auth.role !== "AGENT") {
    return res.status(403).json({
      success: false,
      message: "Only Admin and Agent can perform this action",
    });
  }

  next();
};