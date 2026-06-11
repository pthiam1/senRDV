import { Router } from "express";
import { authRouter } from "../modules/auth/routes";
import { appointmentsRouter } from "../modules/appointments/routes";
import { adminRouter } from "../modules/admin/routes";
import { notificationsRouter } from "../modules/notifications/routes";
import { reportsRouter } from "../modules/reports/routes";
import { catalogRouter } from "../modules/catalog/routes";
import { publicRouter } from "../modules/public/routes";

export const router = Router();

router.get("/health", (_req, res) => {
  res.json({ status: "ok", service: "senrdv-backend", timestamp: new Date().toISOString() });
});

router.use("/auth", authRouter);
router.use("/appointments", appointmentsRouter);
router.use("/admin", adminRouter);
router.use("/notifications", notificationsRouter);
router.use("/reports", reportsRouter);
router.use("/catalog", catalogRouter);
router.use("/public", publicRouter);
