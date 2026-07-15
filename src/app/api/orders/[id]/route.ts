import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { getMollieClient } from "@/lib/mollie";
import { provisionServerForOrder } from "@/lib/provisioning";
import { applyMolliePaymentStatus } from "@/lib/order-status";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Nicht angemeldet" }, { status: 401 });

  const { id } = await params;
  let order = await prisma.order.findUnique({ where: { id }, include: { server: true } });
  if (!order || order.userId !== user.id) {
    return NextResponse.json({ error: "Nicht gefunden" }, { status: 404 });
  }

  // Fall back to polling Mollie directly in case the webhook hasn't arrived yet
  // (e.g. local development without a public webhook URL).
  if (order.status === "PENDING" && order.mollePaymentId) {
    try {
      const payment = await getMollieClient().payments.get(order.mollePaymentId);
      const changed = await applyMolliePaymentStatus(order.id, payment);
      if (changed) {
        order = await prisma.order.findUniqueOrThrow({ where: { id }, include: { server: true } });
        if (order.status === "PAID" && !order.server) {
          await provisionServerForOrder(order.id);
          order = await prisma.order.findUniqueOrThrow({ where: { id }, include: { server: true } });
        }
      }
    } catch (error) {
      console.error("Mollie-Statusabfrage fehlgeschlagen:", error);
    }
  }

  return NextResponse.json({
    id: order.id,
    status: order.status,
    hostname: order.hostname,
    server: order.server ? { id: order.server.id, status: order.server.status } : null,
  });
}
