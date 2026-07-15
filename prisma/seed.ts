import { PrismaClient } from "../src/generated/prisma";

const prisma = new PrismaClient();

const plans = [
  {
    slug: "starter",
    name: "Starter",
    description: "Perfekt für kleine Projekte und Tests.",
    cpuCores: 1,
    ramMb: 1024,
    diskGb: 20,
    priceCents: 500,
    currency: "EUR",
    proxmoxNodeId: "pve",
    templateVmId: 9001,
    sortOrder: 0,
  },
  {
    slug: "pro",
    name: "Pro",
    description: "Mehr Leistung für Webseiten und Anwendungen.",
    cpuCores: 2,
    ramMb: 4096,
    diskGb: 50,
    priceCents: 1500,
    currency: "EUR",
    proxmoxNodeId: "pve",
    templateVmId: 9002,
    sortOrder: 1,
  },
  {
    slug: "business",
    name: "Business",
    description: "Für anspruchsvolle Workloads mit viel Ressourcenbedarf.",
    cpuCores: 4,
    ramMb: 8192,
    diskGb: 100,
    priceCents: 3500,
    currency: "EUR",
    proxmoxNodeId: "pve",
    templateVmId: 9003,
    sortOrder: 2,
  },
];

async function main() {
  for (const plan of plans) {
    await prisma.plan.upsert({
      where: { slug: plan.slug },
      update: plan,
      create: plan,
    });
  }
  console.log(`Seeded ${plans.length} plans.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
