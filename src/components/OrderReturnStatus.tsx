"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, XCircle, Loader2 } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { LinkButton } from "@/components/ui/Button";

type OrderStatusResponse = {
  status: "PENDING" | "PAID" | "FAILED" | "CANCELED" | "EXPIRED";
  hostname: string;
  server: { id: string; status: string } | null;
};

export function OrderReturnStatus({ orderId }: { orderId: string }) {
  const [data, setData] = useState<OrderStatusResponse | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let attempts = 0;

    async function poll() {
      attempts += 1;
      try {
        const res = await fetch(`/api/orders/${orderId}`);
        if (!res.ok) throw new Error();
        const json: OrderStatusResponse = await res.json();
        if (cancelled) return;
        setData(json);

        const stillWaiting = json.status === "PENDING" || (json.status === "PAID" && !json.server);
        if (stillWaiting && attempts < 40) {
          setTimeout(poll, 3000);
        }
      } catch {
        if (!cancelled) setError(true);
      }
    }

    poll();
    return () => {
      cancelled = true;
    };
  }, [orderId]);

  if (error) {
    return (
      <Card className="p-10 text-center">
        <XCircle className="mx-auto size-10 text-danger" />
        <h1 className="mt-4 text-lg font-semibold">Status konnte nicht geladen werden</h1>
        <p className="mt-2 text-sm text-muted">Bitte lade die Seite neu oder prüfe dein Dashboard.</p>
        <LinkButton href="/dashboard" variant="secondary" className="mt-6">
          Zum Dashboard
        </LinkButton>
      </Card>
    );
  }

  if (!data || data.status === "PENDING") {
    return (
      <Card className="p-10 text-center">
        <Loader2 className="mx-auto size-10 animate-spin text-brand" />
        <h1 className="mt-4 text-lg font-semibold">Zahlung wird bestätigt…</h1>
        <p className="mt-2 text-sm text-muted">Dies dauert normalerweise nur wenige Sekunden.</p>
      </Card>
    );
  }

  if (data.status !== "PAID") {
    return (
      <Card className="p-10 text-center">
        <XCircle className="mx-auto size-10 text-danger" />
        <h1 className="mt-4 text-lg font-semibold">Zahlung nicht erfolgreich</h1>
        <p className="mt-2 text-sm text-muted">
          Status: {data.status === "CANCELED" ? "Abgebrochen" : data.status === "EXPIRED" ? "Abgelaufen" : "Fehlgeschlagen"}
        </p>
        <LinkButton href="/dashboard/order" className="mt-6">
          Erneut versuchen
        </LinkButton>
      </Card>
    );
  }

  if (!data.server || data.server.status === "PROVISIONING") {
    return (
      <Card className="p-10 text-center">
        <Loader2 className="mx-auto size-10 animate-spin text-brand" />
        <h1 className="mt-4 text-lg font-semibold">Zahlung erfolgreich — Server wird eingerichtet…</h1>
        <p className="mt-2 text-sm text-muted">
          Dein Server <span className="font-mono text-foreground">{data.hostname}</span> wird gerade auf unserer
          Infrastruktur erstellt.
        </p>
      </Card>
    );
  }

  return (
    <Card className="p-10 text-center">
      <CheckCircle2 className="mx-auto size-10 text-success" />
      <h1 className="mt-4 text-lg font-semibold">Dein Server ist bereit!</h1>
      <p className="mt-2 text-sm text-muted">
        <span className="font-mono text-foreground">{data.hostname}</span> läuft jetzt. Zugangsdaten findest du im
        Dashboard.
      </p>
      <LinkButton href="/dashboard" className="mt-6">
        Zum Dashboard
      </LinkButton>
    </Card>
  );
}
