import bcrypt from "bcryptjs";
import { buildSchema } from "graphql";
import { prisma } from "../lib/prisma";
import { generateReferenceCode } from "../utils/reference";
import { signAccessToken } from "../utils/jwt";
import { GraphQLContext } from "./context";

const ensureAuth = (context: GraphQLContext) => {
  if (!context.user) {
    throw new Error("Non authentifié");
  }
  return context.user;
};

const ensureRole = (context: GraphQLContext, roles: Array<"ADMIN" | "AGENT" | "CITIZEN">) => {
  const user = ensureAuth(context);
  if (!roles.includes(user.role)) {
    throw new Error("Accès refusé");
  }
  return user;
};

const mapAppointment = (appointment: {
  id: string;
  serviceName: string;
  referenceCode: string;
  appointmentAt: Date;
  status: "PENDING" | "CONFIRMED" | "CANCELLED" | "DONE";
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
  userId: string | null;
}) => ({
  ...appointment,
  appointmentAt: appointment.appointmentAt.toISOString(),
  createdAt: appointment.createdAt.toISOString(),
  updatedAt: appointment.updatedAt.toISOString(),
  notes: appointment.notes ?? "",
  userId: appointment.userId ?? "",
});

export const schema = buildSchema(`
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

export const root = {
  health: () => "ok",

  me: async (_args: unknown, context: GraphQLContext) => {
    const auth = ensureAuth(context);

    const user = await prisma.user.findUnique({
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

  appointments: async (_args: unknown, context: GraphQLContext) => {
    const auth = ensureAuth(context);
    const isAdminLike = auth.role === "ADMIN" || auth.role === "AGENT";

    const appointments = await prisma.appointment.findMany({
      where: isAdminLike ? {} : { userId: auth.id },
      orderBy: { appointmentAt: "asc" },
    });

    return appointments.map(mapAppointment);
  },

  reportOverview: async (_args: unknown, context: GraphQLContext) => {
    ensureRole(context, ["ADMIN", "AGENT"]);

    const [users, appointments, notifications, upcomingAppointments] = await Promise.all([
      prisma.user.count(),
      prisma.appointment.count(),
      prisma.notificationLog.count(),
      prisma.appointment.count({
        where: {
          appointmentAt: { gte: new Date() },
          status: { in: ["PENDING", "CONFIRMED"] },
        },
      }),
    ]);

    return { users, appointments, notifications, upcomingAppointments };
  },

  register: async (
    args: {
      fullName: string;
      email: string;
      phone?: string;
      password: string;
      role?: "CITIZEN" | "AGENT" | "ADMIN";
      institution?: string;
    },
    _context: GraphQLContext
  ) => {
    const exists = await prisma.user.findUnique({ where: { email: args.email } });
    if (exists) {
      throw new Error("Email déjà utilisé");
    }

    const passwordHash = await bcrypt.hash(args.password, 10);

    const user = await prisma.user.create({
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

    const token = signAccessToken({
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

  login: async (args: { email: string; password: string }, _context: GraphQLContext) => {
    const user = await prisma.user.findUnique({ where: { email: args.email } });
    if (!user) {
      throw new Error("Email ou mot de passe invalide");
    }

    const isValid = await bcrypt.compare(args.password, user.passwordHash);
    if (!isValid) {
      throw new Error("Email ou mot de passe invalide");
    }

    const token = signAccessToken({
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

  createAppointment: async (
    args: { serviceName: string; appointmentAt: string; notes?: string },
    context: GraphQLContext
  ) => {
    const auth = ensureAuth(context);

    const appointmentDate = new Date(args.appointmentAt);
    if (Number.isNaN(appointmentDate.getTime())) {
      throw new Error("Date de rendez-vous invalide");
    }

    const appointment = await prisma.appointment.create({
      data: {
        serviceName: args.serviceName,
        appointmentAt: appointmentDate,
        notes: args.notes,
        userId: auth.id,
        referenceCode: generateReferenceCode(),
      },
    });

    return mapAppointment(appointment);
  },

  updateAppointmentStatus: async (
    args: { id: string; status: "PENDING" | "CONFIRMED" | "CANCELLED" | "DONE" },
    context: GraphQLContext
  ) => {
    const auth = ensureAuth(context);

    const existing = await prisma.appointment.findUnique({ where: { id: args.id } });
    if (!existing) {
      throw new Error("Rendez-vous introuvable");
    }

    const isOwner = existing.userId === auth.id;
    const isAdminLike = auth.role === "ADMIN" || auth.role === "AGENT";

    if (!isOwner && !isAdminLike) {
      throw new Error("Accès refusé");
    }

    const updated = await prisma.appointment.update({
      where: { id: args.id },
      data: { status: args.status },
    });

    return mapAppointment(updated);
  },

  sendNotification: async (
    args: {
      channel: "SMS" | "WHATSAPP" | "EMAIL";
      recipient: string;
      message: string;
      userId?: string;
    },
    context: GraphQLContext
  ) => {
    ensureRole(context, ["ADMIN", "AGENT"]);

    const notification = await prisma.notificationLog.create({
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
