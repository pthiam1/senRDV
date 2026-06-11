import { Router } from "express";
import { asyncHandler } from "../../utils/async-handler";
import { prisma } from "../../lib/prisma";

export const catalogRouter = Router();

catalogRouter.get(
  "/sites",
  asyncHandler(async (_req, res) => {
    const sites = await prisma.site.findMany({
      where: { active: true },
      orderBy: { name: "asc" },
    });

    res.json(sites);
  })
);

catalogRouter.get(
  "/services",
  asyncHandler(async (req, res) => {
    const siteId = typeof req.query.siteId === "string" ? req.query.siteId : undefined;

    const services = await prisma.service.findMany({
      where: {
        active: true,
        ...(siteId ? { siteId } : {}),
      },
      orderBy: { name: "asc" },
    });

    res.json(services);
  })
);

catalogRouter.get(
  "/slots",
  asyncHandler(async (req, res) => {
    const siteId = typeof req.query.siteId === "string" ? req.query.siteId : undefined;
    const serviceId = typeof req.query.serviceId === "string" ? req.query.serviceId : undefined;

    const slots = await prisma.timeSlot.findMany({
      where: {
        active: true,
        ...(siteId ? { siteId } : {}),
        ...(serviceId ? { serviceId } : {}),
      },
      include: {
        site: { select: { id: true, name: true } },
        service: { select: { id: true, name: true, dailyLimit: true } },
      },
      orderBy: { startAt: "asc" },
    });

    res.json(slots);
  })
);
