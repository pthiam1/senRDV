"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.adminRouter = void 0;
const express_1 = require("express");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const zod_1 = require("zod");
const auth_1 = require("../../middlewares/auth");
const async_handler_1 = require("../../utils/async-handler");
const prisma_1 = require("../../lib/prisma");
const errors_1 = require("../../lib/errors");
exports.adminRouter = (0, express_1.Router)();
const agentSchema = zod_1.z.object({
    fullName: zod_1.z.string().min(2),
    email: zod_1.z.string().email(),
    phone: zod_1.z.string().optional(),
    password: zod_1.z.string().min(6),
    institution: zod_1.z.string().optional(),
});
const siteSchema = zod_1.z.object({
    name: zod_1.z.string().min(2),
    address: zod_1.z.string().optional(),
    active: zod_1.z.boolean().optional(),
});
const serviceSchema = zod_1.z.object({
    name: zod_1.z.string().min(2),
    description: zod_1.z.string().optional(),
    dailyLimit: zod_1.z.coerce.number().int().positive().default(50),
    siteId: zod_1.z.string().optional(),
    active: zod_1.z.boolean().optional(),
});
const slotSchema = zod_1.z.object({
    siteId: zod_1.z.string().min(1),
    serviceId: zod_1.z.string().min(1),
    startAt: zod_1.z.coerce.date(),
    endAt: zod_1.z.coerce.date(),
    capacity: zod_1.z.coerce.number().int().positive().default(20),
    active: zod_1.z.boolean().optional(),
});
exports.adminRouter.use(auth_1.authenticate, (0, auth_1.authorize)("ADMIN", "AGENT"));
exports.adminRouter.get("/users", (0, async_handler_1.asyncHandler)(async (_req, res) => {
    const users = await prisma_1.prisma.user.findMany({
        select: {
            id: true,
            fullName: true,
            email: true,
            role: true,
            institution: true,
            createdAt: true,
        },
        orderBy: { createdAt: "desc" },
    });
    res.json(users);
}));
exports.adminRouter.post("/agents", (0, auth_1.authorize)("ADMIN"), (0, async_handler_1.asyncHandler)(async (req, res) => {
    const payload = agentSchema.parse(req.body);
    const passwordHash = await bcryptjs_1.default.hash(payload.password, 10);
    const existing = await prisma_1.prisma.user.findUnique({ where: { email: payload.email } });
    if (existing) {
        throw new errors_1.ApiError(409, "Email déjà utilisé");
    }
    const agent = await prisma_1.prisma.user.create({
        data: {
            fullName: payload.fullName,
            email: payload.email,
            phone: payload.phone,
            passwordHash,
            role: "AGENT",
            institution: payload.institution,
        },
        select: {
            id: true,
            fullName: true,
            email: true,
            role: true,
            institution: true,
            createdAt: true,
        },
    });
    res.status(201).json({ message: "Agent créé", agent });
}));
exports.adminRouter.get("/agents", (0, async_handler_1.asyncHandler)(async (_req, res) => {
    const agents = await prisma_1.prisma.user.findMany({
        where: { role: "AGENT" },
        select: {
            id: true,
            fullName: true,
            email: true,
            phone: true,
            institution: true,
            createdAt: true,
        },
        orderBy: { createdAt: "desc" },
    });
    res.json(agents);
}));
exports.adminRouter.post("/sites", (0, auth_1.authorize)("ADMIN"), (0, async_handler_1.asyncHandler)(async (req, res) => {
    const payload = siteSchema.parse(req.body);
    const site = await prisma_1.prisma.site.create({
        data: {
            name: payload.name,
            address: payload.address,
            active: payload.active ?? true,
        },
    });
    res.status(201).json({ message: "Site créé", site });
}));
exports.adminRouter.get("/sites", (0, async_handler_1.asyncHandler)(async (_req, res) => {
    const sites = await prisma_1.prisma.site.findMany({
        orderBy: { name: "asc" },
    });
    res.json(sites);
}));
exports.adminRouter.post("/services", (0, auth_1.authorize)("ADMIN"), (0, async_handler_1.asyncHandler)(async (req, res) => {
    const payload = serviceSchema.parse(req.body);
    const service = await prisma_1.prisma.service.create({
        data: {
            name: payload.name,
            description: payload.description,
            dailyLimit: payload.dailyLimit,
            siteId: payload.siteId,
            active: payload.active ?? true,
        },
    });
    res.status(201).json({ message: "Service créé", service });
}));
exports.adminRouter.patch("/services/:id/daily-limit", (0, auth_1.authorize)("ADMIN"), (0, async_handler_1.asyncHandler)(async (req, res) => {
    const dailyLimit = zod_1.z.coerce.number().int().positive().parse(req.body.dailyLimit);
    const serviceId = String(req.params.id);
    const service = await prisma_1.prisma.service.update({
        where: { id: serviceId },
        data: { dailyLimit },
    });
    res.json({ message: "Limite quotidienne mise à jour", service });
}));
exports.adminRouter.get("/services", (0, async_handler_1.asyncHandler)(async (_req, res) => {
    const services = await prisma_1.prisma.service.findMany({
        include: {
            site: { select: { id: true, name: true } },
        },
        orderBy: { name: "asc" },
    });
    res.json(services);
}));
exports.adminRouter.post("/slots", (0, auth_1.authorize)("ADMIN"), (0, async_handler_1.asyncHandler)(async (req, res) => {
    const payload = slotSchema.parse(req.body);
    if (payload.endAt <= payload.startAt) {
        throw new errors_1.ApiError(400, "Le créneau doit avoir une fin après le début");
    }
    const slot = await prisma_1.prisma.timeSlot.create({
        data: {
            siteId: payload.siteId,
            serviceId: payload.serviceId,
            startAt: payload.startAt,
            endAt: payload.endAt,
            capacity: payload.capacity,
            active: payload.active ?? true,
        },
        include: {
            site: { select: { id: true, name: true } },
            service: { select: { id: true, name: true } },
        },
    });
    res.status(201).json({ message: "Créneau configuré", slot });
}));
exports.adminRouter.get("/slots", (0, async_handler_1.asyncHandler)(async (_req, res) => {
    const slots = await prisma_1.prisma.timeSlot.findMany({
        include: {
            site: { select: { id: true, name: true } },
            service: { select: { id: true, name: true, dailyLimit: true } },
        },
        orderBy: { startAt: "asc" },
    });
    res.json(slots);
}));
exports.adminRouter.get("/appointments/summary", (0, async_handler_1.asyncHandler)(async (_req, res) => {
    const [total, pending, confirmed, cancelled, done] = await Promise.all([
        prisma_1.prisma.appointment.count(),
        prisma_1.prisma.appointment.count({ where: { status: "PENDING" } }),
        prisma_1.prisma.appointment.count({ where: { status: "CONFIRMED" } }),
        prisma_1.prisma.appointment.count({ where: { status: "CANCELLED" } }),
        prisma_1.prisma.appointment.count({ where: { status: "DONE" } }),
    ]);
    const byPriority = await prisma_1.prisma.appointment.groupBy({
        by: ["priority"],
        _count: { _all: true },
    });
    const bySite = await prisma_1.prisma.appointment.groupBy({
        by: ["siteId"],
        _count: { _all: true },
    });
    res.json({ total, pending, confirmed, cancelled, done, byPriority, bySite });
}));
exports.adminRouter.get("/appointments/export.csv", (0, async_handler_1.asyncHandler)(async (_req, res) => {
    const appointments = await prisma_1.prisma.appointment.findMany({
        include: {
            user: { select: { fullName: true, email: true } },
            site: { select: { name: true } },
        },
        orderBy: { appointmentAt: "asc" },
    });
    const header = "referenceCode,serviceName,priority,status,appointmentAt,site,citizenName,citizenEmail,guestFullName,guestPhone";
    const rows = appointments.map((appointment) => {
        const values = [
            appointment.referenceCode,
            appointment.serviceName,
            appointment.priority,
            appointment.status,
            appointment.appointmentAt.toISOString(),
            appointment.site?.name ?? "",
            appointment.user?.fullName ?? "",
            appointment.user?.email ?? "",
            appointment.guestFullName ?? "",
            appointment.guestPhone ?? "",
        ].map((value) => `"${String(value).split('"').join('""')}"`);
        return values.join(",");
    });
    const csv = [header, ...rows].join("\n");
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", "attachment; filename=appointments-export.csv");
    res.status(200).send(csv);
}));
//# sourceMappingURL=routes.js.map