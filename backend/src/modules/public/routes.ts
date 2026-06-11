import { Router } from "express";
import { z } from "zod";
import { asyncHandler } from "../../utils/async-handler";
import { prisma } from "../../lib/prisma";
import { ApiError } from "../../lib/errors";
import { generateReferenceCode } from "../../utils/reference";
import { buildQrPayload, generateCheckInCode } from "../../utils/checkin";

const publicCreateSchema = z.object({
  guestFullName: z.string().min(2),
  guestPhone: z.string().min(6),
  guestEmail: z.string().email().optional(),
  serviceId: z.string().min(1),
  siteId: z.string().optional(),
  slotId: z.string().optional(),
  appointmentAt: z.coerce.date(),
  priority: z.enum(["NORMAL", "VIP", "URGENCY"]).default("NORMAL"),
  notes: z.string().optional(),
});

export const publicRouter = Router();

publicRouter.post(
  "/appointments",
  asyncHandler(async (req, res) => {
    const payload = publicCreateSchema.parse(req.body);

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
        referenceCode: generateReferenceCode(),
        appointmentAt: payload.appointmentAt,
        status: "CONFIRMED",
        priority: payload.priority,
        notes: payload.notes,
        guestFullName: payload.guestFullName,
        guestPhone: payload.guestPhone,
        guestEmail: payload.guestEmail,
        siteId: payload.siteId,
        serviceId: payload.serviceId,
        slotId: payload.slotId,
        checkInCode,
      },
    });

    await prisma.notificationLog.create({
      data: {
        channel: "SMS",
        recipient: payload.guestPhone,
        message: `Confirmation RDV ${appointment.referenceCode} le ${appointment.appointmentAt.toISOString()}`,
        status: "SENT",
        sentAt: new Date(),
      },
    });

    res.status(201).json({
      message: "Rendez-vous confirmé par SMS",
      appointment,
      qrPayload: buildQrPayload(checkInCode),
    });
  })
);
