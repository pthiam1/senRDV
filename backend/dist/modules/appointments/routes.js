"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.appointmentsRouter = void 0;
const express_1 = require("express");
const zod_1 = require("zod");
const auth_1 = require("../../middlewares/auth");
const prisma_1 = require("../../lib/prisma");
const async_handler_1 = require("../../utils/async-handler");
const errors_1 = require("../../lib/errors");
const reference_1 = require("../../utils/reference");
const checkin_1 = require("../../utils/checkin");
const createAppointmentSchema = zod_1.z.object({
    serviceId: zod_1.z.string().min(1),
    siteId: zod_1.z.string().optional(),
    slotId: zod_1.z.string().optional(),
    appointmentAt: zod_1.z.coerce.date(),
    priority: zod_1.z.enum(["NORMAL", "VIP", "URGENCY"]).default("NORMAL"),
    notes: zod_1.z.string().optional(),
});
const updateStatusSchema = zod_1.z.object({
    status: zod_1.z.enum(["PENDING", "CONFIRMED", "CANCELLED", "DONE"]),
});
const rescheduleSchema = zod_1.z.object({
    appointmentAt: zod_1.z.coerce.date(),
    slotId: zod_1.z.string().optional(),
});
exports.appointmentsRouter = (0, express_1.Router)();
exports.appointmentsRouter.use(auth_1.authenticate);
exports.appointmentsRouter.post("/", (0, async_handler_1.asyncHandler)(async (req, res) => {
    const payload = createAppointmentSchema.parse(req.body);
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
            appointmentAt: payload.appointmentAt,
            priority: payload.priority,
            notes: payload.notes,
            userId: req.user.id,
            siteId: payload.siteId,
            serviceId: payload.serviceId,
            slotId: payload.slotId,
            checkInCode,
            referenceCode: (0, reference_1.generateReferenceCode)(),
        },
    });
    await prisma_1.prisma.notificationLog.create({
        data: {
            channel: "SMS",
            recipient: req.user.email,
            message: `Confirmation RDV ${appointment.referenceCode}`,
            status: "SENT",
            sentAt: new Date(),
            userId: req.user.id,
        },
    });
    res.status(201).json({
        message: "Rendez-vous créé",
        appointment,
        qrPayload: (0, checkin_1.buildQrPayload)(checkInCode),
    });
}));
exports.appointmentsRouter.get("/", (0, async_handler_1.asyncHandler)(async (req, res) => {
    const isAdminLike = req.user.role === "ADMIN" || req.user.role === "AGENT";
    const appointments = await prisma_1.prisma.appointment.findMany({
        where: isAdminLike ? {} : { userId: req.user.id },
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
}));
exports.appointmentsRouter.patch("/:id/status", (0, async_handler_1.asyncHandler)(async (req, res) => {
    const appointmentId = String(req.params.id);
    const { status } = updateStatusSchema.parse(req.body);
    const existing = await prisma_1.prisma.appointment.findUnique({ where: { id: appointmentId } });
    if (!existing) {
        throw new errors_1.ApiError(404, "Rendez-vous introuvable");
    }
    const isOwner = existing.userId === req.user.id;
    const isAdminLike = req.user.role === "ADMIN" || req.user.role === "AGENT";
    if (!isOwner && !isAdminLike) {
        throw new errors_1.ApiError(403, "Vous ne pouvez pas modifier ce rendez-vous");
    }
    const updated = await prisma_1.prisma.appointment.update({
        where: { id: appointmentId },
        data: { status },
    });
    res.json({ message: "Statut mis à jour", appointment: updated });
}));
exports.appointmentsRouter.delete("/:id", (0, async_handler_1.asyncHandler)(async (req, res) => {
    const appointmentId = String(req.params.id);
    const existing = await prisma_1.prisma.appointment.findUnique({ where: { id: appointmentId } });
    if (!existing) {
        throw new errors_1.ApiError(404, "Rendez-vous introuvable");
    }
    const isOwner = existing.userId === req.user.id;
    const isAdminLike = req.user.role === "ADMIN" || req.user.role === "AGENT";
    if (!isOwner && !isAdminLike) {
        throw new errors_1.ApiError(403, "Suppression non autorisée");
    }
    await prisma_1.prisma.appointment.delete({ where: { id: appointmentId } });
    res.status(204).send();
}));
exports.appointmentsRouter.patch("/:id/reschedule", (0, async_handler_1.asyncHandler)(async (req, res) => {
    const appointmentId = String(req.params.id);
    const payload = rescheduleSchema.parse(req.body);
    const existing = await prisma_1.prisma.appointment.findUnique({ where: { id: appointmentId } });
    if (!existing) {
        throw new errors_1.ApiError(404, "Rendez-vous introuvable");
    }
    const isOwner = existing.userId === req.user.id;
    const isAdminLike = req.user.role === "ADMIN" || req.user.role === "AGENT";
    if (!isOwner && !isAdminLike) {
        throw new errors_1.ApiError(403, "Modification non autorisée");
    }
    const updated = await prisma_1.prisma.appointment.update({
        where: { id: appointmentId },
        data: {
            appointmentAt: payload.appointmentAt,
            slotId: payload.slotId,
            status: "PENDING",
        },
    });
    res.json({ message: "Rendez-vous replanifié", appointment: updated });
}));
exports.appointmentsRouter.patch("/:id/check-in", (0, async_handler_1.asyncHandler)(async (req, res) => {
    const appointmentId = String(req.params.id);
    const existing = await prisma_1.prisma.appointment.findUnique({ where: { id: appointmentId } });
    if (!existing) {
        throw new errors_1.ApiError(404, "Rendez-vous introuvable");
    }
    const isAdminLike = req.user.role === "ADMIN" || req.user.role === "AGENT";
    if (!isAdminLike) {
        throw new errors_1.ApiError(403, "Check-in réservé aux agents/admin");
    }
    const updated = await prisma_1.prisma.appointment.update({
        where: { id: appointmentId },
        data: {
            checkedInAt: new Date(),
            status: "DONE",
        },
    });
    res.json({ message: "Check-in effectué", appointment: updated });
}));
//# sourceMappingURL=routes.js.map