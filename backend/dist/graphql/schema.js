"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.root = exports.schema = void 0;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const graphql_1 = require("graphql");
const prisma_1 = require("../lib/prisma");
const reference_1 = require("../utils/reference");
const jwt_1 = require("../utils/jwt");
const ensureAuth = (context) => {
    if (!context.user) {
        throw new Error("Non authentifié");
    }
    return context.user;
};
const ensureRole = (context, roles) => {
    const user = ensureAuth(context);
    if (!roles.includes(user.role)) {
        throw new Error("Accès refusé");
    }
    return user;
};
const mapAppointment = (appointment) => ({
    ...appointment,
    appointmentAt: appointment.appointmentAt.toISOString(),
    createdAt: appointment.createdAt.toISOString(),
    updatedAt: appointment.updatedAt.toISOString(),
    notes: appointment.notes ?? "",
    userId: appointment.userId ?? "",
});
exports.schema = (0, graphql_1.buildSchema)(`
  enum Role {
    CITIZEN
    AGENT
    ADMIN
  }

  enum AppointmentStatus {
    PENDING
    CONFIRMED
    CANCELLED
    DONE
  }

  enum NotificationChannel {
    SMS
    WHATSAPP
    EMAIL
  }

  type User {
    id: ID!
    fullName: String!
    email: String!
    phone: String
    role: Role!
    institution: String
    createdAt: String!
  }

  type Appointment {
    id: ID!
    serviceName: String!
    referenceCode: String!
    appointmentAt: String!
    status: AppointmentStatus!
    notes: String
    userId: ID!
    createdAt: String!
    updatedAt: String!
  }

  type NotificationLog {
    id: ID!
    channel: NotificationChannel!
    recipient: String!
    message: String!
    status: String!
    sentAt: String
    createdAt: String!
  }

  type AuthPayload {
    token: String!
    user: User!
  }

  type ReportOverview {
    users: Int!
    appointments: Int!
    notifications: Int!
    upcomingAppointments: Int!
  }

  type Query {
    health: String!
    me: User
    appointments: [Appointment!]!
    reportOverview: ReportOverview!
  }

  type Mutation {
    register(fullName: String!, email: String!, phone: String, password: String!, role: Role, institution: String): AuthPayload!
    login(email: String!, password: String!): AuthPayload!
    createAppointment(serviceName: String!, appointmentAt: String!, notes: String): Appointment!
    updateAppointmentStatus(id: ID!, status: AppointmentStatus!): Appointment!
    sendNotification(channel: NotificationChannel!, recipient: String!, message: String!, userId: ID): NotificationLog!
  }
`);
exports.root = {
    health: () => "ok",
    me: async (_args, context) => {
        const auth = ensureAuth(context);
        const user = await prisma_1.prisma.user.findUnique({
            where: { id: auth.id },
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
            throw new Error("Utilisateur introuvable");
        }
        return {
            ...user,
            createdAt: user.createdAt.toISOString(),
        };
    },
    appointments: async (_args, context) => {
        const auth = ensureAuth(context);
        const isAdminLike = auth.role === "ADMIN" || auth.role === "AGENT";
        const appointments = await prisma_1.prisma.appointment.findMany({
            where: isAdminLike ? {} : { userId: auth.id },
            orderBy: { appointmentAt: "asc" },
        });
        return appointments.map(mapAppointment);
    },
    reportOverview: async (_args, context) => {
        ensureRole(context, ["ADMIN", "AGENT"]);
        const [users, appointments, notifications, upcomingAppointments] = await Promise.all([
            prisma_1.prisma.user.count(),
            prisma_1.prisma.appointment.count(),
            prisma_1.prisma.notificationLog.count(),
            prisma_1.prisma.appointment.count({
                where: {
                    appointmentAt: { gte: new Date() },
                    status: { in: ["PENDING", "CONFIRMED"] },
                },
            }),
        ]);
        return { users, appointments, notifications, upcomingAppointments };
    },
    register: async (args, _context) => {
        const exists = await prisma_1.prisma.user.findUnique({ where: { email: args.email } });
        if (exists) {
            throw new Error("Email déjà utilisé");
        }
        const passwordHash = await bcryptjs_1.default.hash(args.password, 10);
        const user = await prisma_1.prisma.user.create({
            data: {
                fullName: args.fullName,
                email: args.email,
                phone: args.phone,
                passwordHash,
                role: args.role ?? "CITIZEN",
                institution: args.institution,
            },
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
        const token = (0, jwt_1.signAccessToken)({
            sub: user.id,
            role: user.role,
            email: user.email,
        });
        return {
            token,
            user: {
                ...user,
                createdAt: user.createdAt.toISOString(),
            },
        };
    },
    login: async (args, _context) => {
        const user = await prisma_1.prisma.user.findUnique({ where: { email: args.email } });
        if (!user) {
            throw new Error("Email ou mot de passe invalide");
        }
        const isValid = await bcryptjs_1.default.compare(args.password, user.passwordHash);
        if (!isValid) {
            throw new Error("Email ou mot de passe invalide");
        }
        const token = (0, jwt_1.signAccessToken)({
            sub: user.id,
            role: user.role,
            email: user.email,
        });
        return {
            token,
            user: {
                id: user.id,
                fullName: user.fullName,
                email: user.email,
                phone: user.phone,
                role: user.role,
                institution: user.institution,
                createdAt: user.createdAt.toISOString(),
            },
        };
    },
    createAppointment: async (args, context) => {
        const auth = ensureAuth(context);
        const appointmentDate = new Date(args.appointmentAt);
        if (Number.isNaN(appointmentDate.getTime())) {
            throw new Error("Date de rendez-vous invalide");
        }
        const appointment = await prisma_1.prisma.appointment.create({
            data: {
                serviceName: args.serviceName,
                appointmentAt: appointmentDate,
                notes: args.notes,
                userId: auth.id,
                referenceCode: (0, reference_1.generateReferenceCode)(),
            },
        });
        return mapAppointment(appointment);
    },
    updateAppointmentStatus: async (args, context) => {
        const auth = ensureAuth(context);
        const existing = await prisma_1.prisma.appointment.findUnique({ where: { id: args.id } });
        if (!existing) {
            throw new Error("Rendez-vous introuvable");
        }
        const isOwner = existing.userId === auth.id;
        const isAdminLike = auth.role === "ADMIN" || auth.role === "AGENT";
        if (!isOwner && !isAdminLike) {
            throw new Error("Accès refusé");
        }
        const updated = await prisma_1.prisma.appointment.update({
            where: { id: args.id },
            data: { status: args.status },
        });
        return mapAppointment(updated);
    },
    sendNotification: async (args, context) => {
        ensureRole(context, ["ADMIN", "AGENT"]);
        const notification = await prisma_1.prisma.notificationLog.create({
            data: {
                channel: args.channel,
                recipient: args.recipient,
                message: args.message,
                status: "SENT",
                sentAt: new Date(),
                userId: args.userId,
            },
        });
        return {
            ...notification,
            sentAt: notification.sentAt?.toISOString() ?? null,
            createdAt: notification.createdAt.toISOString(),
        };
    },
};
//# sourceMappingURL=schema.js.map