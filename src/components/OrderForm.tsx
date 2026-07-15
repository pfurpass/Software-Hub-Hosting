"use client";

import { useState } from "react";
import { Cpu, HardDrive, MemoryStick, Check } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Label } from "@/components/ui/Input";
import { cn, formatMoney } from "@/lib/utils";

type Plan = {
  id: string;
  slug: string;
  name: string;
  description: string;
  cpuCores: number;
  ramMb: number;
  diskGb: number;
  priceCents: number;
  currency: string;
};

export function OrderForm({ plans, initialSlug }: { plans: Plan[]; initialSlug?: string }) {
  const [planId, setPlanId] = useState(
    plans.find((p) => p.slug === initialSlug)?.id ?? plans[0]?.id ?? ""
  );
  const [hostname, setHostname] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const selectedPlan = plans.find((p) => p.id === planId);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!/^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/i.test(hostname)) {
      setError("Bitte gib einen gültigen Hostnamen an (nur Buchstaben, Zahlen und Bindestriche).");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId, hostname }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? "Bestellung fehlgeschlagen");
      window.location.href = body.checkoutUrl;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Bestellung fehlgeschlagen");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {plans.map((plan) => {
          const active = plan.id === planId;
          return (
            <Card
              key={plan.id}
              onClick={() => setPlanId(plan.id)}
              className={cn(
                "cursor-pointer p-5 transition-all",
                active ? "border-brand shadow-[0_0_0_1px_rgba(99,102,241,0.5)]" : "hover:border-white/20"
              )}
            >
              <div className="flex items-center justify-between">
                <h3 className="font-semibold">{plan.name}</h3>
                <span
                  className={cn(
                    "flex size-5 items-center justify-center rounded-full border",
                    active ? "border-brand bg-brand text-white" : "border-border"
                  )}
                >
                  {active && <Check className="size-3" />}
                </span>
              </div>
              <p className="mt-1 text-xs text-muted">{plan.description}</p>
              <div className="mt-3 text-xl font-bold">
                {formatMoney(plan.priceCents, plan.currency)}
                <span className="text-xs font-normal text-muted"> / Monat</span>
              </div>
              <div className="mt-3 flex gap-3 text-xs text-muted">
                <span className="flex items-center gap-1">
                  <Cpu className="size-3.5" /> {plan.cpuCores} vCPU
                </span>
                <span className="flex items-center gap-1">
                  <MemoryStick className="size-3.5" /> {plan.ramMb >= 1024 ? `${plan.ramMb / 1024} GB` : `${plan.ramMb} MB`}
                </span>
                <span className="flex items-center gap-1">
                  <HardDrive className="size-3.5" /> {plan.diskGb} GB
                </span>
              </div>
            </Card>
          );
        })}
      </div>

      <Card className="p-6">
        <Label htmlFor="hostname">Hostname deines Servers</Label>
        <Input
          id="hostname"
          required
          pattern="^[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?$"
          value={hostname}
          onChange={(e) => setHostname(e.target.value)}
          placeholder="mein-server"
          className="max-w-sm"
        />
        <p className="mt-2 text-xs text-muted">
          Wird als Name deiner virtuellen Maschine verwendet. Nur Buchstaben, Zahlen und Bindestriche.
        </p>

        {error && <p className="mt-3 text-sm text-danger">{error}</p>}

        <div className="mt-6 flex items-center justify-between border-t border-border pt-6">
          <div className="text-sm text-muted">
            Gesamt:{" "}
            <span className="text-lg font-bold text-foreground">
              {selectedPlan ? formatMoney(selectedPlan.priceCents, selectedPlan.currency) : "–"}
            </span>{" "}
            / Monat
          </div>
          <Button type="submit" size="lg" loading={loading} disabled={!planId}>
            Sicher mit Mollie bezahlen
          </Button>
        </div>
      </Card>
    </form>
  );
}
