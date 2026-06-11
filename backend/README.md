# SenRDV Backend

Backend API pour la plateforme de gestion de rendez-vous SenRDV.

## Stack
- Node.js + Express + TypeScript
- Prisma + PostgreSQL
- JWT (authentification)

## Modules API
- `auth` : inscription, connexion, profil
- `appointments` : CRUD rendez-vous
- `admin` : gestion utilisateurs + synthèse
- `notifications` : journalisation d'envoi SMS/WhatsApp/Email (mock)
- `reports` : indicateurs globaux

## Mode hybride REST + GraphQL
- REST reste disponible sur `/api/v1/*`
- GraphQL est disponible sur `/graphql`
- Interface GraphiQL activée en développement

## Installation
```bash
npm install
cp .env.example .env
```

## Base de données
1. Vérifier `DATABASE_URL` dans `.env`
2. Générer et migrer :
```bash
npm run prisma:generate
npm run prisma:migrate
```

## Seed (données de démo)
```bash
npm run seed
```

Comptes créés par le seed :
- `admin@senrdv.sn` / `Passer123!`
- `agent@senrdv.sn` / `Passer123!`
- `citoyen@senrdv.sn` / `Passer123!`

## Lancer en développement
```bash
npm run dev
```

## Lancer en production
```bash
npm run build
npm start
```

## Routes principales
- `GET /api/v1/health`
- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `GET /api/v1/auth/me` (JWT)
- `POST /api/v1/appointments` (JWT)
- `GET /api/v1/appointments` (JWT)
- `PATCH /api/v1/appointments/:id/status` (JWT)
- `DELETE /api/v1/appointments/:id` (JWT)
- `GET /api/v1/admin/users` (ADMIN)
- `GET /api/v1/admin/appointments/summary` (ADMIN)
- `POST /api/v1/notifications/send` (ADMIN/AGENT)
- `GET /api/v1/reports/overview` (ADMIN/AGENT)

## Opérations GraphQL principales
### Queries
- `health`
- `me` (JWT)
- `appointments` (JWT)
- `reportOverview` (ADMIN/AGENT)

### Mutations
- `register`
- `login`
- `createAppointment` (JWT)
- `updateAppointmentStatus` (JWT)
- `sendNotification` (ADMIN/AGENT)

## Header d'auth
```text
Authorization: Bearer <token>
```
