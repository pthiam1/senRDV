import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { authenticate, authorize } from "../../middlewares/auth";
import { asyncHandler } from "../../utils/async-handler";
import { prisma } from "../../lib/prisma";
import { ApiError } from "../../lib/errors";

export const adminRouter = Router();

const agentSchema = z.object({
  fullName: z.string().min(2),
  email: z.string().email(),
  phone: z.string().optional(),
  password: z.string().min(6),
  institution: z.string().optional(),
});

const siteSchema = z.object({
  name: z.string().min(2),
  address: z.string().optional(),
  active: z.boolean().optional(),
});

const serviceSchema = z.object({
  name: z.string().min(2),
  description: z.string().optional(),
  dailyLimit: z.coerce.number().int().positive().default(50),
  siteId: z.string().optional(),
  active: z.boolean().optional(),
});

const slotSchema = z.object({
  siteId: z.string().min(1),
  serviceId: z.string().min(1),
  startAt: z.coerce.date(),
  endAt: z.coerce.date(),
  capacity: z.coerce.number().int().positive().default(20),
  active: z.boolean().optional(),
});

adminRouter.use(authenticate, authorize("ADMIN", "AGENT"));

adminRouter.get(
  "/users",
  asyncHandler(async (_req, res) => {
    const users = await prisma.user.findMany({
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
  })
);

adminRouter.post(
  "/agents",
  authorize("ADMIN"),
  asyncHandler(async (req, res) => {
    const payload = agentSchema.parse(req.body);
    const passwordHash = await bcrypt.hash(payload.password, 10);

    const existing = await prisma.user.findUnique({ where: { email: payload.email } });
    if (existing) {
      throw new ApiError(409, "Email déjà utilisé");
    }

    const agent = await prisma.user.create({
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
  })
);

adminRouter.get(
  "/agents",
  asyncHandler(async (_req, res) => {
    const agents = await prisma.user.findMany({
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
  })
);

adminRouter.post(
  "/sites",
  authorize("ADMIN"),
  asyncHandler(async (req, res) => {
    const payload = siteSchema.parse(req.body);
    const site = await prisma.site.create({
      data: {
        name: payload.name,
        address: payload.address,
        active: payload.active ?? true,
      },
    });

    res.status(201).json({ message: "Site créé", site });
  })
);

adminRouter.get(
  "/sites",
  asyncHandler(async (_req, res) => {
    const sites = await prisma.site.findMany({
      orderBy: { name: "asc" },
    });

    res.json(sites);
  })
);

adminRouter.post(
  "/services",
  authorize("ADMIN"),
  asyncHandler(async (req, res) => {
    const payload = serviceSchema.parse(req.body);
    const service = await prisma.service.create({
      data: {
        name: payload.name,
        description: payload.description,
        dailyLimit: payload.dailyLimit,
        siteId: payload.siteId,
        active: payload.active ?? true,
      },
    });

    res.status(201).json({ message: "Service créé", service });
  })
);

adminRouter.patch(
  "/services/:id/daily-limit",
  authorize("ADMIN"),
  asyncHandler(async (req, res) => {
    const dailyLimit = z.coerce.number().int().positive().parse(req.body.dailyLimit);
    const serviceId = String(req.params.id);

    const service = await prisma.service.update({
      where: { id: serviceId },
      data: { dailyLimit },
    });

    res.json({ message: "Limite quotidienne mise à jour", service });
  })
);

adminRouter.get(
  "/services",
  asyncHandler(async (_req, res) => {
    const services = await prisma.service.findMany({
      include: {
        site: { select: { id: true, name: true } },
      },
      orderBy: { name: "asc" },
    });

    res.json(services);
  })
);

adminRouter.post(
  "/slots",
  authorize("ADMIN"),
  asyncHandler(async (req, res) => {
    const payload = slotSchema.parse(req.body);
    if (payload.endAt <= payload.startAt) {
      throw new ApiError(400, "Le créneau doit avoir une fin après le début");
    }

    const slot = await prisma.timeSlot.create({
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
  })
);

adminRouter.get(
  "/slots",
  asyncHandler(async (_req, res) => {
    const slots = await prisma.timeSlot.findMany({
      include: {
        site: { select: { id: true, name: true } },
        service: { select: { id: true, name: true, dailyLimit: true } },
      },
      orderBy: { startAt: "asc" },
    });

    res.json(slots);
  })
);

adminRouter.get(
  "/appointments/summary",
  asyncHandler(async (_req, res) => {
    const [total, pending, confirmed, cancelled, done] = await Promise.all([
      prisma.appointment.count(),
      prisma.appointment.count({ where: { status: "PENDING" } }),
      prisma.appointment.count({ where: { status: "CONFIRMED" } }),
      prisma.appointment.count({ where: { status: "CANCELLED" } }),
      prisma.appointment.count({ where: { status: "DONE" } }),
    ]);

    const byPriority = await prisma.appointment.groupBy({
      by: ["priority"],
      _count: { _all: true },
    });

    const bySite = await prisma.appointment.groupBy({
      by: ["siteId"],
      _count: { _all: true },
    });

    res.json({ total, pending, confirmed, cancelled, done, byPriority, bySite });
  })
);

adminRouter.get(
  "/appointments/export.csv",
  asyncHandler(async (_req, res) => {
    const appointments = await prisma.appointment.findMany({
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
  })
);
