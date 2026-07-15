import "server-only";
import { prisma } from "@/lib/prisma";
import {
  cloneTemplate,
  generateRootPassword,
  getNextVmId,
  getVmIpAddress,
  startVm,
  updateVmConfig,
  waitForTask,
} from "@/lib/proxmox";

/**
 * Provisions a Proxmox VM for a paid order: clones the plan's template,
 * applies plan resources + a fresh root password via cloud-init, boots it,
 * and records the resulting Server row. Called from the Mollie webhook once
 * a payment is confirmed.
 */
export async function provisionServerForOrder(orderId: string): Promise<void> {
  const order = await prisma.order.findUniqueOrThrow({
    where: { id: orderId },
    include: { plan: true, server: true },
  });

  if (order.server) return; // already provisioned

  const rootPassword = generateRootPassword();

  try {
    const newVmId = await getNextVmId();
    const upid = await cloneTemplate({
      node: order.plan.proxmoxNodeId,
      templateVmId: order.plan.templateVmId,
      newVmId,
      name: order.hostname,
    });
    await waitForTask(order.plan.proxmoxNodeId, upid);

    await updateVmConfig(order.plan.proxmoxNodeId, newVmId, {
      cores: order.plan.cpuCores,
      memory: order.plan.ramMb,
      ciuser: "root",
      cipassword: rootPassword,
    });

    await startVm(order.plan.proxmoxNodeId, newVmId);

    const ipAddress = await getVmIpAddress(order.plan.proxmoxNodeId, newVmId);

    await prisma.server.create({
      data: {
        orderId: order.id,
        userId: order.userId,
        hostname: order.hostname,
        proxmoxNode: order.plan.proxmoxNodeId,
        proxmoxVmId: newVmId,
        ipAddress,
        status: "RUNNING",
        rootPassword,
      },
    });
  } catch (error) {
    await prisma.server.upsert({
      where: { orderId: order.id },
      update: { status: "ERROR" },
      create: {
        orderId: order.id,
        userId: order.userId,
        hostname: order.hostname,
        proxmoxNode: order.plan.proxmoxNodeId,
        proxmoxVmId: 0,
        status: "ERROR",
      },
    });
    console.error(`Provisioning für Order ${orderId} fehlgeschlagen:`, error);
  }
}
