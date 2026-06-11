"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authRouter = void 0;
const express_1 = require("express");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const zod_1 = require("zod");
const prisma_1 = require("../../lib/prisma");
const errors_1 = require("../../lib/errors");
const async_handler_1 = require("../../utils/async-handler");
const jwt_1 = require("../../utils/jwt");
const auth_1 = require("../../middlewares/auth");
const registerSchema = zod_1.z.object({
    fullName: zod_1.z.string().min(2),
    email: zod_1.z.string().email(),
    phone: zod_1.z.string().optional(),
    password: zod_1.z.string().min(6),
    role: zod_1.z.enum(["CITIZEN", "AGENT", "ADMIN"]).default("CITIZEN"),
    institution: zod_1.z.string().optional(),
});
const loginSchema = zod_1.z.object({
    email: zod_1.z.string().email(),
    password: zod_1.z.string().min(6),
});
exports.authRouter = (0, express_1.Router)();
exports.authRouter.post("/register", (0, async_handler_1.asyncHandler)(async (req, res) => {
    const payload = registerSchema.parse(req.body);
    const existing = await prisma_1.prisma.user.findUnique({ where: { email: payload.email } });
    if (existing) {
        throw new errors_1.ApiError(409, "Email déjà utilisé");
    }
    const passwordHash = await bcryptjs_1.default.hash(payload.password, 10);
    const user = await prisma_1.prisma.user.create({
        data: {
            fullName: payload.fullName,
            email: payload.email,
            phone: payload.phone,
            passwordHash,
            role: payload.role,
            institution: payload.institution,
        },
    });
    const token = (0, jwt_1.signAccessToken)({
        sub: user.id,
        role: user.role,
        email: user.email,
    });
    res.status(201).json({
        message: "Compte créé",
        token,
        user: {
            id: user.id,
            fullName: user.fullName,
            email: user.email,
            role: user.role,
        },
    });
}));
exports.authRouter.post("/login", (0, async_handler_1.asyncHandler)(async (req, res) => {
    const payload = loginSchema.parse(req.body);
    const user = await prisma_1.prisma.user.findUnique({ where: { email: payload.email } });
    if (!user) {
        throw new errors_1.ApiError(401, "Email ou mot de passe invalide");
    }
    const valid = await bcryptjs_1.default.compare(payload.password, user.passwordHash);
    if (!valid) {
        throw new errors_1.ApiError(401, "Email ou mot de passe invalide");
    }
    const token = (0, jwt_1.signAccessToken)({
        sub: user.id,
        role: user.role,
        email: user.email,
    });
    res.json({
        message: "Connexion réussie",
        token,
        user: {
            id: user.id,
            fullName: user.fullName,
            email: user.email,
            role: user.role,
        },
    });
}));
exports.authRouter.get("/me", auth_1.authenticate, (0, async_handler_1.asyncHandler)(async (req, res) => {
    const user = await prisma_1.prisma.user.findUnique({
        where: { id: req.user.id },
        select: {
            id: true,
            fullName: true,
            email: true,
            phone: true,
            role: true,
            institution: true,
            createdAt: true,
        },
    });
    if (!user) {
        throw new errors_1.ApiError(404, "Utilisateur introuvable");
    }
    res.json(user);
}));
//# sourceMappingURL=routes.js.map