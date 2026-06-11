import { Router } from "express";
import { z } from "zod";
import { authenticate, authorize } from "../../middlewares/auth";
import { asyncHandler } from "../../utils/async-handler";
import { prisma } from "../../lib/prisma";

const notificationSchema = z.object({
  channel: z.enum(["SMS", "WHATSAPP", "EMAIL"]),
  recipient: z.string().min(3),
  message: z.string().min(3),
  userId: z.string().optional(),
});

export const notificationsRouter = Router();

notificationsRouter.use(authenticate, authorize("ADMIN", "AGENT"));

notificationsRouter.post(
  "/send",
  asyncHandler(async (req, res) => {
    const payload = notificationSchema.parse(req.body);

    const log = await prisma.notificationLog.create({
      data: {
        channel: payload.channel,
        recipient: payload.recipient,
        message: payload.message,
        status: "SENT",
        sentAt: new Date(),
        userId: payload.userId,
      },
    });

    res.status(201).json({
      message: "Notification enregistrée (mock envoi)",
      notification: log,
    });
  })
);
