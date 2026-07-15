"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Cpu, HardDrive, MemoryStick, Play, RotateCw, Square, Copy, Check } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";

export type ServerCardData = {
  id: string;
  hostname: string;
  status: "PROVISIONING" | "RUNNING" | "STOPPED" | "ERROR" | "DELETED";
  ipAddress: string | null;
  rootPassword: string | null;
  plan: { name: string; cpuCores: number; ramMb: number; diskGb: number };
};

const STATUS_LABEL: Record<ServerCardData["status"], { label: string; tone: "brand" | "success" | "warning" | "danger" | "muted" }> = {
  PROVISIONING: { label: "Wird eingerichtet…", tone: "warning" },
  RUNNING: { label: "Läuft", tone: "success" },
  STOPPED: { label: "Gestoppt", tone: "muted" },
  ERROR: { label: "Fehler", tone: "danger" },
  DELETED: { label: "Gelöscht", tone: "muted" },
};

function CopyableField({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div>
      <div className="text-xs text-muted">{label}</div>
      <button
        type="button"
        onClick={async () => {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        }}
        className="group flex items-center gap-1.5 font-mono text-sm text-foreground"
      >
        {value}
        {copied ? <Check className="size-3.5 text-success" /> : <Copy className="size-3.5 text-muted group-hover:text-foreground" />}
      </button>
    </div>
  );
}

export function ServerCard({ server }: { server: ServerCardData }) {
  const router = useRouter();
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const status = STATUS_LABEL[server.status];

  async function runAction(action: "start" | "stop" | "reboot") {
    setPending(action);
    setError(null);
    try {
      const res = await fetch(`/api/servers/${server.id}/action`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? "Aktion fehlgeschlagen");
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Aktion fehlgeschlagen");
    } finally {
      setPending(null);
    }
  }

  return (
    <Card className="p-6">
      <div className="flex items-start justify-between">
        <div>
          <h3 className="font-semibold">{server.hostname}</h3>
          <p className="text-sm text-muted">{server.plan.name}</p>
        </div>
        <Badge tone={status.tone}>{status.label}</Badge>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
        <div className="rounded-lg border border-border bg-white/[0.02] py-2">
          <Cpu className="mx-auto mb-1 size-3.5 text-brand-2" />
          {server.plan.cpuCores} vCPU
        </div>
        <div className="rounded-lg border border-border bg-white/[0.02] py-2">
          <MemoryStick className="mx-auto mb-1 size-3.5 text-brand-2" />
          {server.plan.ramMb >= 1024 ? `${server.plan.ramMb / 1024} GB` : `${server.plan.ramMb} MB`}
        </div>
        <div className="rounded-lg border border-border bg-white/[0.02] py-2">
          <HardDrive className="mx-auto mb-1 size-3.5 text-brand-2" />
          {server.plan.diskGb} GB
        </div>
      </div>

      {(server.ipAddress || server.rootPassword) && (
        <div className="mt-4 space-y-2 rounded-xl border border-border bg-white/[0.02] p-3">
          {server.ipAddress && <CopyableField label="IP-Adresse" value={server.ipAddress} />}
          {server.rootPassword && <CopyableField label="Root-Passwort" value={server.rootPassword} />}
        </div>
      )}

      {server.status === "PROVISIONING" && (
        <p className="mt-4 text-xs text-warning">
          Dein Server wird gerade eingerichtet. Diese Seite aktualisiert sich automatisch nicht — lade sie in
          Kürze neu.
        </p>
      )}

      {error && <p className="mt-3 text-xs text-danger">{error}</p>}

      <div className="mt-5 flex gap-2">
        <Button
          variant="secondary"
          size="sm"
          loading={pending === "start"}
          disabled={server.status !== "STOPPED" || pending !== null}
          onClick={() => runAction("start")}
        >
          <Play className="size-3.5" /> Starten
        </Button>
        <Button
          variant="secondary"
          size="sm"
          loading={pending === "reboot"}
          disabled={server.status !== "RUNNING" || pending !== null}
          onClick={() => runAction("reboot")}
        >
          <RotateCw className="size-3.5" /> Neustart
        </Button>
        <Button
          variant="danger"
          size="sm"
          loading={pending === "stop"}
          disabled={server.status !== "RUNNING" || pending !== null}
          onClick={() => runAction("stop")}
        >
          <Square className="size-3.5" /> Stoppen
        </Button>
      </div>
    </Card>
  );
}
