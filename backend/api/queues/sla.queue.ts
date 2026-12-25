import { Queue } from "bullmq";
import redisConnection from "../config/redis";

export const SLA_QUEUE_NAME = "ticket-sla";

export interface SlaJobData {
  ticketId: string;
  organizationId: string;
}

export const slaQueue = new Queue<SlaJobData>(SLA_QUEUE_NAME, {
  connection: redisConnection,

  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: "exponential",
      delay: 5000,
    },
    removeOnComplete: 1000,
    removeOnFail: 5000,
  },
});

export const scheduleSlaJob = async (
  ticketId: string,
  organizationId: string,
  slaDueAt: Date,
) => {
  const jobId = `sla-${ticketId}`;

  // Remove an existing pending job before rescheduling
  const existingJob = await slaQueue.getJob(jobId);

  if (existingJob) {
    await existingJob.remove();
  }

  const delay = Math.max(0, slaDueAt.getTime() - Date.now());

  return slaQueue.add(
    "check-ticket-sla",
    {
      ticketId,
      organizationId,
    },
    {
      jobId,
      delay,
    },
  );
};

export const removeSlaJob = async (ticketId: string) => {
  const job = await slaQueue.getJob(`sla-${ticketId}`);

  if (job) {
    await job.remove();
  }
};