import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const defaultPassword = "Passer123!";
  const passwordHash = await bcrypt.hash(defaultPassword, 10);

  const admin = await prisma.user.upsert({
    where: { email: "thiam-admin@senrdv.sn" },
    update: {
      fullName: "Admin SenRDV",
      phone: "+221770000001",
      role: "ADMIN",
      institution: "SenRDV HQ",
      passwordHash,
    },
    create: {
      fullName: "Admin SenRDV",
      email: "thiam-admin@senrdv.sn",
      phone: "+221770000001",
      role: "ADMIN",
      institution: "SenRDV HQ",
      passwordHash,
    },
  });

  const agent = await prisma.user.upsert({
    where: { email: "thiam-agent@senrdv.sn" },
    update: {
      fullName: "Agent Guichet",
      phone: "+221770000002",
      role: "AGENT",
      institution: "Mairie de Dakar",
      passwordHash,
    },
    create: {
      fullName: "Agent Guichet",
      email: "thiam-agent@senrdv.sn",
      phone: "+221770000002",
      role: "AGENT",
      institution: "Mairie de Dakar",
      passwordHash,
    },
  });

  const citizen = await prisma.user.upsert({
    where: { email: "thiam-citoyen@senrdv.sn" },
    update: {
      fullName: "Citoyen Test",
      phone: "+221770000003",
      role: "CITIZEN",
      institution: "",
      passwordHash,
    },
    create: {
      fullName: "Citoyen Test",
      email: "thiam-citoyen@senrdv.sn",
      phone: "+221770000003",
      role: "CITIZEN",
      institution: "",
      passwordHash,
    },
  });

  const site = await prisma.site.upsert({
    where: { id: "site-dakar" },
    update: {
      name: "Mairie de Dakar",
      address: "Plateau, Dakar",
      active: true,
    },
    create: {
      id: "site-dakar",
      name: "Mairie de Dakar",
      address: "Plateau, Dakar",
      active: true,
    },
  });

  const serviceLegal = await prisma.service.upsert({
    where: { name_siteId: { name: "Légalisation de document", siteId: site.id } },
    update: {
      description: "Traitement des demandes de légalisation",
      dailyLimit: 80,
      active: true,
    },
    create: {
      name: "Légalisation de document",
      description: "Traitement des demandes de légalisation",
      dailyLimit: 80,
      active: true,
      siteId: site.id,
    },
  });

  const serviceBirth = await prisma.service.upsert({
    where: { name_siteId: { name: "Demande d'extrait de naissance", siteId: site.id } },
    update: {
      description: "Demandes d'extraits et copies",
      dailyLimit: 120,
      active: true,
    },
    create: {
      name: "Demande d'extrait de naissance",
      description: "Demandes d'extraits et copies",
      dailyLimit: 120,
      active: true,
      siteId: site.id,
    },
  });

  const now = new Date();

  const slotOne = await prisma.timeSlot.upsert({
    where: { id: "slot-dakar-1" },
    update: {
      startAt: new Date(now.getTime() + 24 * 60 * 60 * 1000),
      endAt: new Date(now.getTime() + 25 * 60 * 60 * 1000),
      capacity: 25,
      active: true,
      siteId: site.id,
      serviceId: serviceLegal.id,
    },
    create: {
      id: "slot-dakar-1",
      startAt: new Date(now.getTime() + 24 * 60 * 60 * 1000),
      endAt: new Date(now.getTime() + 25 * 60 * 60 * 1000),
      capacity: 25,
      active: true,
      siteId: site.id,
      serviceId: serviceLegal.id,
    },
  });

  const slotTwo = await prisma.timeSlot.upsert({
    where: { id: "slot-dakar-2" },
    update: {
      startAt: new Date(now.getTime() + 48 * 60 * 60 * 1000),
      endAt: new Date(now.getTime() + 49 * 60 * 60 * 1000),
      capacity: 30,
      active: true,
      siteId: site.id,
      serviceId: serviceBirth.id,
    },
    create: {
      id: "slot-dakar-2",
      startAt: new Date(now.getTime() + 48 * 60 * 60 * 1000),
      endAt: new Date(now.getTime() + 49 * 60 * 60 * 1000),
      capacity: 30,
      active: true,
      siteId: site.id,
      serviceId: serviceBirth.id,
    },
  });

  await prisma.appointment.upsert({
    where: { referenceCode: "RDV-DEMO-001" },
    update: {
      serviceName: serviceLegal.name,
      appointmentAt: new Date(now.getTime() + 24 * 60 * 60 * 1000),
      status: "CONFIRMED",
      priority: "VIP",
      serviceId: serviceLegal.id,
      siteId: site.id,
      slotId: slotOne.id,
      checkInCode: "CHK-DEMO-001",
      notes: "Dossier complet",
      userId: citizen.id,
    },
    create: {
      serviceName: serviceLegal.name,
      referenceCode: "RDV-DEMO-001",
      appointmentAt: new Date(now.getTime() + 24 * 60 * 60 * 1000),
      status: "CONFIRMED",
      priority: "VIP",
      serviceId: serviceLegal.id,
      siteId: site.id,
      slotId: slotOne.id,
      checkInCode: "CHK-DEMO-001",
      notes: "Dossier complet",
      userId: citizen.id,
    },
  });

  await prisma.appointment.upsert({
    where: { referenceCode: "RDV-DEMO-002" },
    update: {
      serviceName: serviceBirth.name,
      appointmentAt: new Date(now.getTime() + 48 * 60 * 60 * 1000),
      status: "PENDING",
      priority: "NORMAL",
      serviceId: serviceBirth.id,
      siteId: site.id,
      slotId: slotTwo.id,
      checkInCode: "CHK-DEMO-002",
      notes: "Apporter pièce d'identité",
      userId: citizen.id,
    },
    create: {
      serviceName: serviceBirth.name,
      referenceCode: "RDV-DEMO-002",
      appointmentAt: new Date(now.getTime() + 48 * 60 * 60 * 1000),
      status: "PENDING",
      priority: "NORMAL",
      serviceId: serviceBirth.id,
      siteId: site.id,
      slotId: slotTwo.id,
      checkInCode: "CHK-DEMO-002",
      notes: "Apporter pièce d'identité",
      userId: citizen.id,
    },
  });

  await prisma.notificationLog.deleteMany({
    where: {
      recipient: {
        in: ["+221770000003", "thiam-citoyen@senrdv.sn"],
      },
    },
  });

  await prisma.notificationLog.createMany({
    data: [
      {
        channel: "SMS",
        recipient: "+221770000003",
        message: "Votre rendez-vous RDV-DEMO-001 est confirmé.",
        status: "SENT",
        sentAt: new Date(),
        userId: citizen.id,
      },
      {
        channel: "EMAIL",
        recipient: "thiam-citoyen@senrdv.sn",
        message: "Rappel: RDV-DEMO-002 demain à la mairie.",
        status: "SENT",
        sentAt: new Date(),
        userId: citizen.id,
      },
    ],
  });

  console.log("✅ Seed terminé");
  console.log("Comptes de test:");
  console.log("- ADMIN   : thiam-admin@senrdv.sn / Passer123!");
  console.log("- AGENT   : thiam-agent@senrdv.sn / Passer123!");
  console.log("- CITIZEN : thiam-citoyen@senrdv.sn / Passer123!");
  console.log(`Users: ${[admin.email, agent.email, citizen.email].join(", ")}`);
}

main()
  .catch((error) => {
    console.error("❌ Erreur seed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
