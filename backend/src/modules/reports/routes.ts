import { Router } from "express";
import { authenticate, authorize } from "../../middlewares/auth";
import { asyncHandler } from "../../utils/async-handler";
import { prisma } from "../../lib/prisma";

export const reportsRouter = Router();

reportsRouter.use(authenticate, authorize("ADMIN", "AGENT"));

reportsRouter.get(
  "/overview",
  asyncHandler(async (_req, res) => {
    const [users, appointments, notifications] = await Promise.all([
      prisma.user.count(),
      prisma.appointment.count(),
      prisma.notificationLog.count(),
    ]);

    const upcomingAppointments = await prisma.appointment.count({
      where: {
        appointmentAt: { gte: new Date() },
        status: { in: ["PENDING", "CONFIRMED"] },
      },
    });

    res.json({
      users,
      appointments,
      notifications,
      upcomingAppointments,
    });
  })
);
