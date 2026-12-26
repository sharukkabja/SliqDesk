import { Router } from "express";
import * as authController from "../controllers/auth.controller";
import { authenticateToken } from "../middleware/middleware";
import { requireAdmin } from "../middleware/middleware";
import * as userController from "../controllers/user.controller";
import * as ticketController from "../controllers/ticket.controller";
import { requireStaff } from "../middleware/middleware";
import * as commentController from "../controllers/comment.controller";
import * as notificationController from "../controllers/notification.controller";
import * as slaController from "../controllers/sla.controller";

const router = Router();

// Public routes
router.post("/auth/signup", authController.signup);
router.post("/auth/login", authController.login);
router.post("/auth/refresh", authController.refresh);
router.post("/auth/logout", authController.logout);
// Protected route
router.get("/auth/me", authenticateToken, authController.getMe);
router.post("/user/create", authenticateToken, requireAdmin, userController.createUser);
router.patch("/user/:userId/role", authenticateToken, requireAdmin, userController.updateUserRole);
router.patch(
  "/user/:userId/deactivate",
  authenticateToken,
  requireAdmin,
  userController.deactivateUser,
);
router.post("/users", authenticateToken, requireAdmin, userController.getUsers);
// Ticket Management APIs
router.post("/ticket/create", authenticateToken, requireStaff, ticketController.createTicket);
router.post("/tickets", authenticateToken, ticketController.getTickets);
router.get("/tickets/:ticketId", authenticateToken, ticketController.getTicketById);
router.patch("/tickets/:ticketId", authenticateToken, requireStaff, ticketController.updateTicket);
router.patch(
  "/tickets/:ticketId/assign",
  authenticateToken,
  requireStaff,
  ticketController.assignTicket,
);
router.patch(
  "/tickets/:ticketId/status",
  authenticateToken,
  requireStaff,
  ticketController.updateTicketStatus,
);
router.post(
  "/tickets/assignees",
  authenticateToken,
  requireStaff,
  ticketController.getTicketAssignees,
);
// Ticket comments
router.post(
  "/tickets/:ticketId/comments",
  authenticateToken,
  requireStaff,
  commentController.createComment,
);
router.get("/tickets/:ticketId/comments", authenticateToken, commentController.getTicketComments);
// Notifications
router.post("/notifications", authenticateToken, notificationController.getMyNotifications);
router.patch("/notifications/read-all", authenticateToken, notificationController.markAllAsRead);
router.patch(
  "/notifications/:notificationId/read",
  authenticateToken,
  notificationController.markAsRead,
);
// SLA Settings APIs
router.get("/sla-settings", authenticateToken, requireAdmin, slaController.getSettings);
router.patch("/sla-settings", authenticateToken, requireAdmin, slaController.updateSettings);

export default router;
