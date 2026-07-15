import "server-only";
import { PaymentStatus, type Payment } from "@mollie/api-client";
import { prisma } from "@/lib/prisma";
import type { OrderStatus } from "@/generated/prisma";

function mapMollieStatus(payment: Payment): OrderStatus | null {
  switch (payment.status) {
    case PaymentStatus.paid:
      return "PAID";
    case PaymentStatus.canceled:
      return "CANCELED";
    case PaymentStatus.expired:
      return "EXPIRED";
    case PaymentStatus.failed:
      return "FAILED";
    default:
      return null; // still open/pending/authorized — no change
  }
}

/**
 * Updates the local Order status from a Mollie payment object.
 * Returns true if the status actually changed.
 */
export async function applyMolliePaymentStatus(orderId: string, payment: Payment): Promise<boolean> {
  const newStatus = mapMollieStatus(payment);
  if (!newStatus) return false;

  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order || order.status === newStatus || order.status !== "PENDING") return false;

  await prisma.order.update({ where: { id: orderId }, data: { status: newStatus } });
  return true;
}
