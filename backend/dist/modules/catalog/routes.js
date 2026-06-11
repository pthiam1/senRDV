"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.catalogRouter = void 0;
const express_1 = require("express");
const async_handler_1 = require("../../utils/async-handler");
const prisma_1 = require("../../lib/prisma");
exports.catalogRouter = (0, express_1.Router)();
exports.catalogRouter.get("/sites", (0, async_handler_1.asyncHandler)(async (_req, res) => {
    const sites = await prisma_1.prisma.site.findMany({
        where: { active: true },
        orderBy: { name: "asc" },
    });
    res.json(sites);
}));
exports.catalogRouter.get("/services", (0, async_handler_1.asyncHandler)(async (req, res) => {
    const siteId = typeof req.query.siteId === "string" ? req.query.siteId : undefined;
    const services = await prisma_1.prisma.service.findMany({
        where: {
            active: true,
            ...(siteId ? { siteId } : {}),
        },
        orderBy: { name: "asc" },
    });
    res.json(services);
}));
exports.catalogRouter.get("/slots", (0, async_handler_1.asyncHandler)(async (req, res) => {
    const siteId = typeof req.query.siteId === "string" ? req.query.siteId : undefined;
    const serviceId = typeof req.query.serviceId === "string" ? req.query.serviceId : undefined;
    const slots = await prisma_1.prisma.timeSlot.findMany({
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
}));
//# sourceMappingURL=routes.js.map