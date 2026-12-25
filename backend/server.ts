
import "dotenv/config";

import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { createServer } from "http";

import prisma from "./api/config/prisma";
import routes from "./api/routes/routes";
import { initializeSocket } from "./api/realtime/socket";
import redisConnection from "./api/config/redis";
import { slaWorker } from "./api/workers/sla.worker";
import { slaQueue } from "./api/queues/sla.queue";

const app = express();

const PORT = Number(process.env.PORT) || 5000;

app.use(helmet());

app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    credentials: true,
  }),
);

app.use(express.json());
app.use(cookieParser());

app.use("/api", routes);

const httpServer = createServer(app);

// Attach Socket.IO to the same HTTP server
initializeSocket(httpServer);

const startServer = async () => {
  try {
    await redisConnection.ping();
    console.log("Redis connected successfully!");

    await prisma.$queryRaw`SELECT 1`;
    console.log("Database connected successfully!");

    httpServer.listen(PORT, () => {
      console.log(`SliqDesk API running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Application startup failed:", error);
    process.exit(1);
  }
};

startServer();

// 6. Graceful shutdown
const shutdown = async () => {
  console.log("Shutting down SliqDesk...");

  httpServer.close();

  await slaWorker.close();
  await slaQueue.close();

  await redisConnection.quit();
  await prisma.$disconnect();

  process.exit(0);
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
