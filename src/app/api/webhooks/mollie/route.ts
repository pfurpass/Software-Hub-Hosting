import { NextRequest, NextResponse } from "next/server";
import { getMollieClient } from "@/lib/mollie";
import { applyMolliePaymentStatus } from "@/lib/order-status";
import { provisionServerForOrder } from "@/lib/provisioning";
import { prisma } from "@/lib/prisma";

// Mollie posts `id=tr_xxx` as application/x-www-form-urlencoded.
export async function POST(req: NextRequest) {
  const form = await req.formData().catch(() => null);
  const paymentId = form?.get("id");

  if (typeof paymentId !== "string") {
    return NextResponse.json({ error: "id fehlt" }, { status: 400 });
  }

  try {
    const payment = await getMollieClient().payments.get(paymentId);
    const orderId = payment.metadata && typeof payment.metadata === "object"
      ? (payment.metadata as { orderId?: string }).orderId
      : undefined;

    if (!orderId) return NextResponse.json({ ok: true });

    const changed = await applyMolliePaymentStatus(orderId, payment);
    if (changed) {
      const order = await prisma.order.findUnique({ where: { id: orderId } });
      if (order?.status === "PAID") {
        await provisionServerForOrder(orderId);
      }
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Mollie-Webhook fehlgeschlagen:", error);
    // Still return 200 so Mollie doesn't hammer retries for a permanent error;
    // the order can self-heal via the client-side status polling fallback.
    return NextResponse.json({ ok: true });
  }
}
