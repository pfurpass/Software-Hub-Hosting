import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { rebootVm, startVm, stopVm } from "@/lib/proxmox";

const ACTIONS = ["start", "stop", "reboot"] as const;
type Action = (typeof ACTIONS)[number];

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Nicht angemeldet" }, { status: 401 });

  const { id } = await params;
  const { action } = await req.json().catch(() => ({}));

  if (!ACTIONS.includes(action)) {
    return NextResponse.json({ error: "Ungültige Aktion" }, { status: 400 });
  }

  const server = await prisma.server.findUnique({ where: { id } });
  if (!server || server.userId !== user.id) {
    return NextResponse.json({ error: "Nicht gefunden" }, { status: 404 });
  }

  try {
    await runAction(action as Action, server.proxmoxNode, server.proxmoxVmId);
    await prisma.server.update({
      where: { id },
      data: { status: action === "stop" ? "STOPPED" : "RUNNING" },
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error(`Proxmox-Aktion "${action}" fehlgeschlagen:`, error);
    return NextResponse.json({ error: "Aktion konnte nicht ausgeführt werden" }, { status: 502 });
  }
}

function runAction(action: Action, node: string, vmid: number) {
  if (action === "start") return startVm(node, vmid);
  if (action === "stop") return stopVm(node, vmid);
  return rebootVm(node, vmid);
}
