"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.notificationsRouter = void 0;
const express_1 = require("express");
const zod_1 = require("zod");
const auth_1 = require("../../middlewares/auth");
const async_handler_1 = require("../../utils/async-handler");
const prisma_1 = require("../../lib/prisma");
const notificationSchema = zod_1.z.object({
    channel: zod_1.z.enum(["SMS", "WHATSAPP", "EMAIL"]),
    recipient: zod_1.z.string().min(3),
    message: zod_1.z.string().min(3),
    userId: zod_1.z.string().optional(),
});
exports.notificationsRouter = (0, express_1.Router)();
exports.notificationsRouter.use(auth_1.authenticate, (0, auth_1.authorize)("ADMIN", "AGENT"));
exports.notificationsRouter.post("/send", (0, async_handler_1.asyncHandler)(async (req, res) => {
    const payload = notificationSchema.parse(req.body);
    const log = await prisma_1.prisma.notificationLog.create({
        data: {
            channel: payload.channel,
            recipient: payload.recipient,
            message: payload.message,
            status: "SENT",
            sentAt: new Date(),
            userId: payload.userId,
        },
    });
    res.status(201).json({
        message: "Notification enregistrée (mock envoi)",
        notification: log,
    });
}));
//# sourceMappingURL=routes.js.map