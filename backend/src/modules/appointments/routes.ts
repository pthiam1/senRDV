import { Router } from "express";
import { z } from "zod";
import { authenticate } from "../../middlewares/auth";
import { prisma } from "../../lib/prisma";
import { asyncHandler } from "../../utils/async-handler";
import { ApiError } from "../../lib/errors";
import { generateReferenceCode } from "../../utils/reference";
import { buildQrPayload, generateCheckInCode } from "../../utils/checkin";

const createAppointmentSchema = z.object({
  serviceId: z.string().min(1),
  siteId: z.string().optional(),
  slotId: z.string().optional(),
  appointmentAt: z.coerce.date(),
  priority: z.enum(["NORMAL", "VIP", "URGENCY"]).default("NORMAL"),
  notes: z.string().optional(),
});

const updateStatusSchema = z.object({
  status: z.enum(["PENDING", "CONFIRMED", "CANCELLED", "DONE"]),
});

const rescheduleSchema = z.object({
  appointmentAt: z.coerce.date(),
  slotId: z.string().optional(),
});

export const appointmentsRouter = Router();

appointmentsRouter.use(authenticate);

appointmentsRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    const payload = createAppointmentSchema.parse(req.body);

    const service = await prisma.service.findUnique({ where: { id: payload.serviceId } });
    if (!service || !service.active) {
      throw new ApiError(404, "Service introuvable ou inactif");
    }

    if (payload.siteId) {
      const site = await prisma.site.findUnique({ where: { id: payload.siteId } });
      if (!site || !site.active) {
        throw new ApiError(404, "Site introuvable ou inactif");
      }
    }

    if (payload.slotId) {
      const slot = await prisma.timeSlot.findUnique({ where: { id: payload.slotId } });
      if (!slot || !slot.active) {
        throw new ApiError(404, "Créneau introuvable ou inactif");
      }

      const slotCount = await prisma.appointment.count({
        where: {
          slotId: payload.slotId,
          status: { in: ["PENDING", "CONFIRMED"] },
        },
      });

      if (slotCount >= slot.capacity) {
        throw new ApiError(409, "Capacité du créneau atteinte");
      }
    }

    const start = new Date(payload.appointmentAt);
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);

    const serviceDayCount = await prisma.appointment.count({
      where: {
        serviceId: payload.serviceId,
        appointmentAt: { gte: start, lt: end },
        status: { in: ["PENDING", "CONFIRMED"] },
      },
    });

    if (serviceDayCount >= service.dailyLimit) {
      throw new ApiError(409, "Limite quotidienne atteinte pour ce service");
    }

    const checkInCode = generateCheckInCode();

    const appointment = await prisma.appointment.create({
      data: {
        serviceName: service.name,
        appointmentAt: payload.appointmentAt,
        priority: payload.priority,
        notes: payload.notes,
        userId: req.user!.id,
        siteId: payload.siteId,
        serviceId: payload.serviceId,
        slotId: payload.slotId,
        checkInCode,
        referenceCode: generateReferenceCode(),
      },
    });

    await prisma.notificationLog.create({
      data: {
        channel: "SMS",
        recipient: req.user!.email,
        message: `Confirmation RDV ${appointment.referenceCode}`,
        status: "SENT",
        sentAt: new Date(),
        userId: req.user!.id,
      },
    });

    res.status(201).json({
      message: "Rendez-vous créé",
      appointment,
      qrPayload: buildQrPayload(checkInCode),
    });
  })
);

appointmentsRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const isAdminLike = req.user!.role === "ADMIN" || req.user!.role === "AGENT";

    const appointments = await prisma.appointment.findMany({
      where: isAdminLike ? {} : { userId: req.user!.id },
      include: {
        user: {
          select: { id: true, fullName: true, email: true, phone: true },
        },
        site: {
          select: { id: true, name: true },
        },
        service: {
          select: { id: true, name: true, dailyLimit: true },
        },
        slot: {
          select: { id: true, startAt: true, endAt: true, capacity: true },
        },
      },
      orderBy: { appointmentAt: "asc" },
    });

    res.json(appointments);
  })
);

appointmentsRouter.patch(
  "/:id/status",
  asyncHandler(async (req, res) => {
    const appointmentId = String(req.params.id);
    const { status } = updateStatusSchema.parse(req.body);

    const existing = await prisma.appointment.findUnique({ where: { id: appointmentId } });
    if (!existing) {
      throw new ApiError(404, "Rendez-vous introuvable");
    }

    const isOwner = existing.userId === req.user!.id;
    const isAdminLike = req.user!.role === "ADMIN" || req.user!.role === "AGENT";

    if (!isOwner && !isAdminLike) {
      throw new ApiError(403, "Vous ne pouvez pas modifier ce rendez-vous");
    }

    const updated = await prisma.appointment.update({
      where: { id: appointmentId },
      data: { status },
    });

    res.json({ message: "Statut mis à jour", appointment: updated });
  })
);

appointmentsRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const appointmentId = String(req.params.id);
    const existing = await prisma.appointment.findUnique({ where: { id: appointmentId } });
    if (!existing) {
      throw new ApiError(404, "Rendez-vous introuvable");
    }

    const isOwner = existing.userId === req.user!.id;
    const isAdminLike = req.user!.role === "ADMIN" || req.user!.role === "AGENT";

    if (!isOwner && !isAdminLike) {
      throw new ApiError(403, "Suppression non autorisée");
    }

    await prisma.appointment.delete({ where: { id: appointmentId } });
    res.status(204).send();
  })
);

appointmentsRouter.patch(
  "/:id/reschedule",
  asyncHandler(async (req, res) => {
    const appointmentId = String(req.params.id);
    const payload = rescheduleSchema.parse(req.body);

    const existing = await prisma.appointment.findUnique({ where: { id: appointmentId } });
    if (!existing) {
      throw new ApiError(404, "Rendez-vous introuvable");
    }

    const isOwner = existing.userId === req.user!.id;
    const isAdminLike = req.user!.role === "ADMIN" || req.user!.role === "AGENT";
    if (!isOwner && !isAdminLike) {
      throw new ApiError(403, "Modification non autorisée");
    }

    const updated = await prisma.appointment.update({
      where: { id: appointmentId },
      data: {
        appointmentAt: payload.appointmentAt,
        slotId: payload.slotId,
        status: "PENDING",
      },
    });

    res.json({ message: "Rendez-vous replanifié", appointment: updated });
  })
);

appointmentsRouter.patch(
  "/:id/check-in",
  asyncHandler(async (req, res) => {
    const appointmentId = String(req.params.id);
    const existing = await prisma.appointment.findUnique({ where: { id: appointmentId } });
    if (!existing) {
      throw new ApiError(404, "Rendez-vous introuvable");
    }

    const isAdminLike = req.user!.role === "ADMIN" || req.user!.role === "AGENT";
    if (!isAdminLike) {
      throw new ApiError(403, "Check-in réservé aux agents/admin");
    }

    const updated = await prisma.appointment.update({
      where: { id: appointmentId },
      data: {
        checkedInAt: new Date(),
        status: "DONE",
      },
    });

    res.json({ message: "Check-in effectué", appointment: updated });
  })
);
