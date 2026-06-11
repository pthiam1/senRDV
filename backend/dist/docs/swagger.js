"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.swaggerSpec = void 0;
const swagger_jsdoc_1 = __importDefault(require("swagger-jsdoc"));
exports.swaggerSpec = (0, swagger_jsdoc_1.default)({
    definition: {
        openapi: "3.0.3",
        info: {
            title: "SenRDV API",
            version: "1.0.0",
            description: "Documentation REST de l'API SenRDV",
        },
        servers: [
            {
                url: "http://localhost:4000",
                description: "Serveur local",
            },
        ],
        tags: [
            { name: "Health", description: "Santé du service" },
            { name: "Auth", description: "Authentification et profil" },
            { name: "Appointments", description: "Gestion des rendez-vous" },
            { name: "Admin", description: "Administration" },
            { name: "Notifications", description: "Notifications" },
            { name: "Reports", description: "Reporting" },
        ],
        components: {
            securitySchemes: {
                bearerAuth: {
                    type: "http",
                    scheme: "bearer",
                    bearerFormat: "JWT",
                },
            },
            schemas: {
                User: {
                    type: "object",
                    properties: {
                        id: { type: "string" },
                        fullName: { type: "string" },
                        email: { type: "string", format: "email" },
                        phone: { type: "string", nullable: true },
                        role: { type: "string", enum: ["CITIZEN", "AGENT", "ADMIN"] },
                        institution: { type: "string", nullable: true },
                        createdAt: { type: "string", format: "date-time" },
                    },
                },
                Appointment: {
                    type: "object",
                    properties: {
                        id: { type: "string" },
                        serviceName: { type: "string" },
                        referenceCode: { type: "string" },
                        appointmentAt: { type: "string", format: "date-time" },
                        status: { type: "string", enum: ["PENDING", "CONFIRMED", "CANCELLED", "DONE"] },
                        notes: { type: "string", nullable: true },
                        userId: { type: "string" },
                        createdAt: { type: "string", format: "date-time" },
                        updatedAt: { type: "string", format: "date-time" },
                    },
                },
            },
        },
        paths: {
            "/health": {
                get: {
                    tags: ["Health"],
                    summary: "Vérifier l'état du backend",
                    responses: {
                        "200": {
                            description: "Service opérationnel",
                        },
                    },
                },
            },
            "/api/v1/health": {
                get: {
                    tags: ["Health"],
                    summary: "Vérifier l'état de l'API REST",
                    responses: {
                        "200": {
                            description: "API opérationnelle",
                        },
                    },
                },
            },
            "/api/v1/auth/register": {
                post: {
                    tags: ["Auth"],
                    summary: "Inscription d'un utilisateur",
                    requestBody: {
                        required: true,
                        content: {
                            "application/json": {
                                schema: {
                                    type: "object",
                                    required: ["fullName", "email", "password"],
                                    properties: {
                                        fullName: { type: "string" },
                                        email: { type: "string", format: "email" },
                                        phone: { type: "string" },
                                        password: { type: "string", minLength: 6 },
                                        role: { type: "string", enum: ["CITIZEN", "AGENT", "ADMIN"] },
                                        institution: { type: "string" },
                                    },
                                },
                            },
                        },
                    },
                    responses: {
                        "201": { description: "Compte créé" },
                        "409": { description: "Email déjà utilisé" },
                    },
                },
            },
            "/api/v1/auth/login": {
                post: {
                    tags: ["Auth"],
                    summary: "Connexion utilisateur",
                    requestBody: {
                        required: true,
                        content: {
                            "application/json": {
                                schema: {
                                    type: "object",
                                    required: ["email", "password"],
                                    properties: {
                                        email: { type: "string", format: "email" },
                                        password: { type: "string", minLength: 6 },
                                    },
                                },
                            },
                        },
                    },
                    responses: {
                        "200": { description: "Connexion réussie" },
                        "401": { description: "Identifiants invalides" },
                    },
                },
            },
            "/api/v1/auth/me": {
                get: {
                    tags: ["Auth"],
                    summary: "Récupérer le profil courant",
                    security: [{ bearerAuth: [] }],
                    responses: {
                        "200": { description: "Profil utilisateur", content: { "application/json": { schema: { $ref: "#/components/schemas/User" } } } },
                        "401": { description: "Non authentifié" },
                    },
                },
            },
            "/api/v1/appointments": {
                get: {
                    tags: ["Appointments"],
                    summary: "Lister les rendez-vous",
                    security: [{ bearerAuth: [] }],
                    responses: {
                        "200": {
                            description: "Liste des rendez-vous",
                            content: { "application/json": { schema: { type: "array", items: { $ref: "#/components/schemas/Appointment" } } } },
                        },
                    },
                },
                post: {
                    tags: ["Appointments"],
                    summary: "Créer un rendez-vous",
                    security: [{ bearerAuth: [] }],
                    requestBody: {
                        required: true,
                        content: {
                            "application/json": {
                                schema: {
                                    type: "object",
                                    required: ["serviceName", "appointmentAt"],
                                    properties: {
                                        serviceName: { type: "string" },
                                        appointmentAt: { type: "string", format: "date-time" },
                                        notes: { type: "string" },
                                    },
                                },
                            },
                        },
                    },
                    responses: {
                        "201": { description: "Rendez-vous créé" },
                    },
                },
            },
            "/api/v1/appointments/{id}/status": {
                patch: {
                    tags: ["Appointments"],
                    summary: "Mettre à jour le statut d'un rendez-vous",
                    security: [{ bearerAuth: [] }],
                    parameters: [
                        {
                            name: "id",
                            in: "path",
                            required: true,
                            schema: { type: "string" },
                        },
                    ],
                    requestBody: {
                        required: true,
                        content: {
                            "application/json": {
                                schema: {
                                    type: "object",
                                    required: ["status"],
                                    properties: {
                                        status: { type: "string", enum: ["PENDING", "CONFIRMED", "CANCELLED", "DONE"] },
                                    },
                                },
                            },
                        },
                    },
                    responses: {
                        "200": { description: "Statut mis à jour" },
                    },
                },
            },
            "/api/v1/appointments/{id}": {
                delete: {
                    tags: ["Appointments"],
                    summary: "Supprimer un rendez-vous",
                    security: [{ bearerAuth: [] }],
                    parameters: [
                        {
                            name: "id",
                            in: "path",
                            required: true,
                            schema: { type: "string" },
                        },
                    ],
                    responses: {
                        "204": { description: "Supprimé" },
                    },
                },
            },
            "/api/v1/admin/users": {
                get: {
                    tags: ["Admin"],
                    summary: "Lister les utilisateurs (ADMIN)",
                    security: [{ bearerAuth: [] }],
                    responses: {
                        "200": { description: "Liste des utilisateurs" },
                        "403": { description: "Accès refusé" },
                    },
                },
            },
            "/api/v1/admin/appointments/summary": {
                get: {
                    tags: ["Admin"],
                    summary: "Résumé des rendez-vous (ADMIN)",
                    security: [{ bearerAuth: [] }],
                    responses: {
                        "200": { description: "Résumé global" },
                        "403": { description: "Accès refusé" },
                    },
                },
            },
            "/api/v1/notifications/send": {
                post: {
                    tags: ["Notifications"],
                    summary: "Envoyer/enregistrer une notification (ADMIN/AGENT)",
                    security: [{ bearerAuth: [] }],
                    requestBody: {
                        required: true,
                        content: {
                            "application/json": {
                                schema: {
                                    type: "object",
                                    required: ["channel", "recipient", "message"],
                                    properties: {
                                        channel: { type: "string", enum: ["SMS", "WHATSAPP", "EMAIL"] },
                                        recipient: { type: "string" },
                                        message: { type: "string" },
                                        userId: { type: "string" },
                                    },
                                },
                            },
                        },
                    },
                    responses: {
                        "201": { description: "Notification enregistrée" },
                    },
                },
            },
            "/api/v1/reports/overview": {
                get: {
                    tags: ["Reports"],
                    summary: "Vue d'ensemble des indicateurs (ADMIN/AGENT)",
                    security: [{ bearerAuth: [] }],
                    responses: {
                        "200": { description: "Indicateurs" },
                    },
                },
            },
        },
    },
    apis: [],
});
//# sourceMappingURL=swagger.js.map