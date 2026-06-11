"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.router = void 0;
const express_1 = require("express");
const routes_1 = require("../modules/auth/routes");
const routes_2 = require("../modules/appointments/routes");
const routes_3 = require("../modules/admin/routes");
const routes_4 = require("../modules/notifications/routes");
const routes_5 = require("../modules/reports/routes");
const routes_6 = require("../modules/catalog/routes");
const routes_7 = require("../modules/public/routes");
exports.router = (0, express_1.Router)();
exports.router.get("/health", (_req, res) => {
    res.json({ status: "ok", service: "senrdv-backend", timestamp: new Date().toISOString() });
});
exports.router.use("/auth", routes_1.authRouter);
exports.router.use("/appointments", routes_2.appointmentsRouter);
exports.router.use("/admin", routes_3.adminRouter);
exports.router.use("/notifications", routes_4.notificationsRouter);
exports.router.use("/reports", routes_5.reportsRouter);
exports.router.use("/catalog", routes_6.catalogRouter);
exports.router.use("/public", routes_7.publicRouter);
//# sourceMappingURL=index.js.map