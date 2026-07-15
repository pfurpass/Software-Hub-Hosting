import { Cpu, HardDrive, MemoryStick, Check } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { LinkButton } from "@/components/ui/Button";
import { formatMoney } from "@/lib/utils";
import type { Plan } from "@/generated/prisma";

const FEATURES = ["Volle Root-Zugriff (KVM)", "1 Klick Neustart & Stop", "DDoS-geschützte Anbindung", "99,9% Uptime SLA"];

export function PlanCard({ plan, highlighted = false }: { plan: Plan; highlighted?: boolean }) {
  return (
    <Card
      className={
        highlighted
          ? "relative border-brand/50 bg-gradient-to-b from-brand/10 to-elevated/60 shadow-[0_0_0_1px_rgba(99,102,241,0.3),0_20px_60px_-20px_rgba(99,102,241,0.5)]"
          : "relative"
      }
    >
      {highlighted && (
        <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-gradient-to-r from-brand to-brand-2 px-3 py-1 text-xs font-semibold text-white">
          Beliebt
        </div>
      )}
      <div className="p-6">
        <h3 className="text-lg font-semibold">{plan.name}</h3>
        <p className="mt-1 text-sm text-muted">{plan.description}</p>

        <div className="mt-5 flex items-baseline gap-1">
          <span className="text-3xl font-bold tracking-tight">{formatMoney(plan.priceCents, plan.currency)}</span>
          <span className="text-sm text-muted">/ Monat</span>
        </div>

        <div className="mt-6 grid grid-cols-3 gap-2 text-center text-xs">
          <div className="rounded-lg border border-border bg-white/[0.02] py-2.5">
            <Cpu className="mx-auto mb-1 size-4 text-brand-2" />
            {plan.cpuCores} vCPU
          </div>
          <div className="rounded-lg border border-border bg-white/[0.02] py-2.5">
            <MemoryStick className="mx-auto mb-1 size-4 text-brand-2" />
            {plan.ramMb >= 1024 ? `${plan.ramMb / 1024} GB` : `${plan.ramMb} MB`}
          </div>
          <div className="rounded-lg border border-border bg-white/[0.02] py-2.5">
            <HardDrive className="mx-auto mb-1 size-4 text-brand-2" />
            {plan.diskGb} GB
          </div>
        </div>

        <ul className="mt-6 space-y-2.5 text-sm text-muted">
          {FEATURES.map((f) => (
            <li key={f} className="flex items-center gap-2">
              <Check className="size-4 shrink-0 text-success" />
              {f}
            </li>
          ))}
        </ul>

        <LinkButton
          href={`/dashboard/order?plan=${plan.slug}`}
          variant={highlighted ? "primary" : "secondary"}
          className="mt-6 w-full"
        >
          Jetzt bestellen
        </LinkButton>
      </div>
    </Card>
  );
}
