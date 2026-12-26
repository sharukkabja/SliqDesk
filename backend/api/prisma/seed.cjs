const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient();

const DEMO_PASSWORD = "SliqDesk@123";

const organizations = [
  {
    name: "Acme Support",
    slug: "acme-support",
    users: [
      { name: "Acme Admin", email: "admin@acme.sliqdesk.local", role: "ADMIN" },
      { name: "Acme Agent", email: "agent@acme.sliqdesk.local", role: "AGENT" },
      { name: "Acme Viewer", email: "viewer@acme.sliqdesk.local", role: "VIEWER" },
    ],
    tickets: [
      {
        title: "Unable to access customer dashboard",
        description: "Customer cannot log in to the dashboard.",
        priority: "HIGH",
        status: "OPEN",
      },
      {
        title: "Payment confirmation delayed",
        description: "Payment confirmation email is not arriving.",
        priority: "URGENT",
        status: "IN_PROGRESS",
      },
      {
        title: "Update billing information",
        description: "Customer requested an update to billing details.",
        priority: "MEDIUM",
        status: "RESOLVED",
      },
    ],
  },
  {
    name: "Globex Support",
    slug: "globex-support",
    users: [
      { name: "Globex Admin", email: "admin@globex.sliqdesk.local", role: "ADMIN" },
      { name: "Globex Agent", email: "agent@globex.sliqdesk.local", role: "AGENT" },
      { name: "Globex Viewer", email: "viewer@globex.sliqdesk.local", role: "VIEWER" },
    ],
    tickets: [
      {
        title: "Website loading slowly",
        description: "Users are experiencing slow page loading.",
        priority: "HIGH",
        status: "OPEN",
      },
      {
        title: "Password reset issue",
        description: "Password reset link is not working.",
        priority: "URGENT",
        status: "IN_PROGRESS",
      },
      {
        title: "Request for account update",
        description: "Customer requested an account information update.",
        priority: "LOW",
        status: "RESOLVED",
      },
    ],
  },
];

async function main() {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);

  for (const organizationData of organizations) {
    const { users: userData, tickets: ticketData, ...orgData } = organizationData;

    // Create organization or reuse existing organization.
    const organization = await prisma.organization.upsert({
      where: { slug: orgData.slug },
      update: { name: orgData.name },
      create: orgData,
    });

    console.log(`Organization ready: ${organization.name}`);

    const createdUsers = {};

    // Create or reuse users.
    for (const userDataItem of userData) {
      const existingUser = await prisma.user.findUnique({
        where: { email: userDataItem.email },
      });

      if (existingUser && existingUser.organizationId !== organization.id) {
        throw new Error(`User ${userDataItem.email} already belongs to another organization.`);
      }

      const user = await prisma.user.upsert({
        where: { email: userDataItem.email },
        update: {
          name: userDataItem.name,
          role: userDataItem.role,
          isActive: true,
        },
        create: {
          ...userDataItem,
          organizationId: organization.id,
          passwordHash,
        },
      });

      createdUsers[user.role] = user;

      console.log(`User ready: ${user.email} (${user.role})`);
    }

    // Create or update SLA settings.
    await prisma.slaSetting.upsert({
      where: { organizationId: organization.id },
      update: {},
      create: { organizationId: organization.id },
    });

    // Create or reuse sample tickets.
    for (const ticketDataItem of ticketData) {
      const existingTicket = await prisma.ticket.findFirst({
        where: {
          organizationId: organization.id,
          title: ticketDataItem.title,
        },
      });

      const ticketFields = {
        ...ticketDataItem,
        organizationId: organization.id,
        createdById: createdUsers.ADMIN.id,
        assigneeId: createdUsers.AGENT.id,
      };

      if (existingTicket) {
        await prisma.ticket.update({
          where: { id: existingTicket.id },
          data: ticketFields,
        });
      } else {
        await prisma.ticket.create({
          data: ticketFields,
        });
      }

      console.log(`Ticket ready: ${ticketDataItem.title}`);
    }
  }

  console.log("\nSeed completed successfully!");
  console.log("Organizations: 2");
  console.log("Users: 6");
  console.log("Sample tickets: 6");
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
