import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { getAppUrl, getMollieClient } from "@/lib/mollie";

const HOSTNAME_RE = /^[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?$/;

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Nicht angemeldet" }, { status: 401 });

  const { planId, hostname } = await req.json().catch(() => ({}));

  if (typeof planId !== "string" || typeof hostname !== "string" || !HOSTNAME_RE.test(hostname)) {
    return NextResponse.json({ error: "Ungültige Eingabe" }, { status: 400 });
  }

  const plan = await prisma.plan.findUnique({ where: { id: planId } });
  if (!plan || !plan.active) {
    return NextResponse.json({ error: "Plan nicht gefunden" }, { status: 404 });
  }

  const order = await prisma.order.create({
    data: {
      userId: user.id,
      planId: plan.id,
      amountCents: plan.priceCents,
      currency: plan.currency,
      hostname,
    },
  });

  try {
    const appUrl = getAppUrl();
    const payment = await getMollieClient().payments.create({
      amount: { currency: plan.currency, value: (plan.priceCents / 100).toFixed(2) },
      description: `NovaHost: ${plan.name} (${hostname})`,
      redirectUrl: `${appUrl}/dashboard/order/${order.id}/return`,
      webhookUrl: `${appUrl}/api/webhooks/mollie`,
      metadata: { orderId: order.id },
    });

    await prisma.order.update({
      where: { id: order.id },
      data: { mollePaymentId: payment.id, checkoutUrl: payment.getCheckoutUrl() },
    });

    return NextResponse.json({ orderId: order.id, checkoutUrl: payment.getCheckoutUrl() });
  } catch (error) {
    console.error("Mollie-Zahlung konnte nicht erstellt werden:", error);
    await prisma.order.update({ where: { id: order.id }, data: { status: "FAILED" } });
    return NextResponse.json({ error: "Zahlung konnte nicht gestartet werden" }, { status: 502 });
  }
}
