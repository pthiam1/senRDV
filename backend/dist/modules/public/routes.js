"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.publicRouter = void 0;
const express_1 = require("express");
const zod_1 = require("zod");
const async_handler_1 = require("../../utils/async-handler");
const prisma_1 = require("../../lib/prisma");
const errors_1 = require("../../lib/errors");
const reference_1 = require("../../utils/reference");
const checkin_1 = require("../../utils/checkin");
const publicCreateSchema = zod_1.z.object({
    guestFullName: zod_1.z.string().min(2),
    guestPhone: zod_1.z.string().min(6),
    guestEmail: zod_1.z.string().email().optional(),
    serviceId: zod_1.z.string().min(1),
    siteId: zod_1.z.string().optional(),
    slotId: zod_1.z.string().optional(),
    appointmentAt: zod_1.z.coerce.date(),
    priority: zod_1.z.enum(["NORMAL", "VIP", "URGENCY"]).default("NORMAL"),
    notes: zod_1.z.string().optional(),
});
exports.publicRouter = (0, express_1.Router)();
exports.publicRouter.post("/appointments", (0, async_handler_1.asyncHandler)(async (req, res) => {
    const payload = publicCreateSchema.parse(req.body);
    const service = await prisma_1.prisma.service.findUnique({ where: { id: payload.serviceId } });
    if (!service || !service.active) {
        throw new errors_1.ApiError(404, "Service introuvable ou inactif");
    }
    if (payload.siteId) {
        const site = await prisma_1.prisma.site.findUnique({ where: { id: payload.siteId } });
        if (!site || !site.active) {
            throw new errors_1.ApiError(404, "Site introuvable ou inactif");
        }
    }
    if (payload.slotId) {
        const slot = await prisma_1.prisma.timeSlot.findUnique({ where: { id: payload.slotId } });
        if (!slot || !slot.active) {
            throw new errors_1.ApiError(404, "Créneau introuvable ou inactif");
        }
        const slotCount = await prisma_1.prisma.appointment.count({
            where: {
                slotId: payload.slotId,
                status: { in: ["PENDING", "CONFIRMED"] },
            },
        });
        if (slotCount >= slot.capacity) {
            throw new errors_1.ApiError(409, "Capacité du créneau atteinte");
        }
    }
    const start = new Date(payload.appointmentAt);
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);
    const serviceDayCount = await prisma_1.prisma.appointment.count({
        where: {
            serviceId: payload.serviceId,
            appointmentAt: { gte: start, lt: end },
            status: { in: ["PENDING", "CONFIRMED"] },
        },
    });
    if (serviceDayCount >= service.dailyLimit) {
        throw new errors_1.ApiError(409, "Limite quotidienne atteinte pour ce service");
    }
    const checkInCode = (0, checkin_1.generateCheckInCode)();
    const appointment = await prisma_1.prisma.appointment.create({
        data: {
            serviceName: service.name,
            referenceCode: (0, reference_1.generateReferenceCode)(),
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
    await prisma_1.prisma.notificationLog.create({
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
        qrPayload: (0, checkin_1.buildQrPayload)(checkInCode),
    });
}));
//# sourceMappingURL=routes.js.map