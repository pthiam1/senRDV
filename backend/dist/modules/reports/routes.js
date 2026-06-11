"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.reportsRouter = void 0;
const express_1 = require("express");
const auth_1 = require("../../middlewares/auth");
const async_handler_1 = require("../../utils/async-handler");
const prisma_1 = require("../../lib/prisma");
exports.reportsRouter = (0, express_1.Router)();
exports.reportsRouter.use(auth_1.authenticate, (0, auth_1.authorize)("ADMIN", "AGENT"));
exports.reportsRouter.get("/overview", (0, async_handler_1.asyncHandler)(async (_req, res) => {
    const [users, appointments, notifications] = await Promise.all([
        prisma_1.prisma.user.count(),
        prisma_1.prisma.appointment.count(),
        prisma_1.prisma.notificationLog.count(),
    ]);
    const upcomingAppointments = await prisma_1.prisma.appointment.count({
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
}));
//# sourceMappingURL=routes.js.map