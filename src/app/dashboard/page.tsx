import Link from "next/link";
import { ServerOff, PlusCircle } from "lucide-react";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { ServerCard } from "@/components/ServerCard";
import { LinkButton } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { formatDate } from "@/lib/utils";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) return null;

  const [servers, pendingOrders] = await Promise.all([
    prisma.server.findMany({
      where: { userId: user.id, status: { not: "DELETED" } },
      include: { order: { include: { plan: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.order.findMany({
      where: { userId: user.id, status: "PENDING" },
      include: { plan: true },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return (
    <div className="space-y-10">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Deine Server</h1>
          <p className="mt-1 text-sm text-muted">Verwalte deine bestellten Server an einem Ort.</p>
        </div>
        <LinkButton href="/dashboard/order" size="md">
          <PlusCircle className="size-4" /> Server bestellen
        </LinkButton>
      </div>

      {pendingOrders.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-muted">Offene Bestellungen</h2>
          {pendingOrders.map((order) => (
            <Card key={order.id} className="flex items-center justify-between p-4">
              <div>
                <p className="font-medium">
                  {order.plan.name} — {order.hostname}
                </p>
                <p className="text-xs text-muted">Bestellt am {formatDate(order.createdAt)}</p>
              </div>
              <div className="flex items-center gap-3">
                <Badge tone="warning">Zahlung ausstehend</Badge>
                {order.checkoutUrl && (
                  <a href={order.checkoutUrl} className="text-sm font-medium text-brand-2 hover:underline">
                    Bezahlen
                  </a>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      {servers.length === 0 ? (
        <Card className="flex flex-col items-center gap-3 p-16 text-center">
          <ServerOff className="size-10 text-muted" />
          <h2 className="text-lg font-semibold">Noch keine Server</h2>
          <p className="max-w-sm text-sm text-muted">
            Du hast noch keinen Server bestellt. Wähle einen Plan aus und leg direkt los.
          </p>
          <LinkButton href="/dashboard/order" className="mt-2">
            Ersten Server bestellen
          </LinkButton>
        </Card>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {servers.map((server) => (
            <ServerCard
              key={server.id}
              server={{
                id: server.id,
                hostname: server.hostname,
                status: server.status,
                ipAddress: server.ipAddress,
                rootPassword: server.rootPassword,
                plan: {
                  name: server.order.plan.name,
                  cpuCores: server.order.plan.cpuCores,
                  ramMb: server.order.plan.ramMb,
                  diskGb: server.order.plan.diskGb,
                },
              }}
            />
          ))}
        </div>
      )}

      <div className="text-xs text-muted">
        Fragen zur Rechnung?{" "}
        <Link href="/dashboard/order" className="text-brand-2 hover:underline">
          Übersicht deiner Pläne
        </Link>
      </div>
    </div>
  );
}
