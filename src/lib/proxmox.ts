import "server-only";

type PveResponse<T> = { data: T };

function getConfig() {
  const apiUrl = process.env.PROXMOX_API_URL;
  const tokenId = process.env.PROXMOX_TOKEN_ID;
  const tokenSecret = process.env.PROXMOX_TOKEN_SECRET;

  if (!apiUrl || !tokenId || !tokenSecret) {
    throw new Error(
      "Proxmox ist nicht konfiguriert. Bitte PROXMOX_API_URL, PROXMOX_TOKEN_ID und " +
        "PROXMOX_TOKEN_SECRET in .env setzen."
    );
  }

  return {
    apiUrl: apiUrl.replace(/\/+$/, ""),
    tokenId,
    tokenSecret,
    tlsVerify: process.env.PROXMOX_TLS_VERIFY !== "false",
  };
}

/**
 * Proxmox is commonly deployed with a self-signed certificate on the internal
 * management network. Node's fetch has no per-request TLS override, so when
 * PROXMOX_TLS_VERIFY=false we toggle the process-wide flag for the duration
 * of the request. Prefer installing a real/internal CA certificate instead of
 * relying on this in production.
 */
async function withTlsSetting<T>(tlsVerify: boolean, fn: () => Promise<T>): Promise<T> {
  if (tlsVerify) return fn();

  const previous = process.env.NODE_TLS_REJECT_UNAUTHORIZED;
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";
  try {
    return await fn();
  } finally {
    if (previous === undefined) delete process.env.NODE_TLS_REJECT_UNAUTHORIZED;
    else process.env.NODE_TLS_REJECT_UNAUTHORIZED = previous;
  }
}

async function pveRequest<T>(
  path: string,
  init: { method?: string; body?: Record<string, unknown> } = {}
): Promise<T> {
  const { apiUrl, tokenId, tokenSecret, tlsVerify } = getConfig();
  const method = init.method ?? "GET";

  const headers: Record<string, string> = {
    Authorization: `PVEAPIToken=${tokenId}=${tokenSecret}`,
  };

  let body: string | undefined;
  if (init.body) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(init.body)) {
      if (value === undefined || value === null) continue;
      params.set(key, String(value));
    }
    body = params.toString();
    headers["Content-Type"] = "application/x-www-form-urlencoded";
  }

  const res = await withTlsSetting(tlsVerify, () =>
    fetch(`${apiUrl}/api2/json${path}`, { method, headers, body, cache: "no-store" })
  );

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Proxmox API Fehler ${res.status} bei ${method} ${path}: ${text}`);
  }

  const json = (await res.json()) as PveResponse<T>;
  return json.data;
}

export async function getNextVmId(): Promise<number> {
  const id = await pveRequest<string>("/cluster/nextid");
  return Number(id);
}

export type CloneOptions = {
  node: string;
  templateVmId: number;
  newVmId: number;
  name: string;
};

/** Clones a template VM and returns the Proxmox task ID (UPID). */
export async function cloneTemplate(opts: CloneOptions): Promise<string> {
  const upid = await pveRequest<string>(`/nodes/${opts.node}/qemu/${opts.templateVmId}/clone`, {
    method: "POST",
    body: { newid: opts.newVmId, name: opts.name, full: 1 },
  });
  return upid;
}

type TaskStatus = { status: "running" | "stopped"; exitstatus?: string };

export async function waitForTask(node: string, upid: string, timeoutMs = 5 * 60_000): Promise<void> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const status = await pveRequest<TaskStatus>(
      `/nodes/${node}/tasks/${encodeURIComponent(upid)}/status`
    );
    if (status.status === "stopped") {
      if (status.exitstatus && status.exitstatus !== "OK") {
        throw new Error(`Proxmox-Task fehlgeschlagen: ${status.exitstatus}`);
      }
      return;
    }
    await new Promise((r) => setTimeout(r, 2000));
  }
  throw new Error("Timeout beim Warten auf den Proxmox-Task.");
}

export type VmConfigUpdate = {
  cores?: number;
  memory?: number;
  ciuser?: string;
  cipassword?: string;
  ipconfig0?: string;
  sshkeys?: string;
};

export async function updateVmConfig(node: string, vmid: number, config: VmConfigUpdate): Promise<void> {
  const body: Record<string, unknown> = { ...config };
  if (body.sshkeys) body.sshkeys = encodeURIComponent(String(body.sshkeys));
  await pveRequest<unknown>(`/nodes/${node}/qemu/${vmid}/config`, { method: "PUT", body });
}

export async function startVm(node: string, vmid: number): Promise<void> {
  const upid = await pveRequest<string>(`/nodes/${node}/qemu/${vmid}/status/start`, { method: "POST" });
  await waitForTask(node, upid);
}

export async function stopVm(node: string, vmid: number): Promise<void> {
  const upid = await pveRequest<string>(`/nodes/${node}/qemu/${vmid}/status/stop`, { method: "POST" });
  await waitForTask(node, upid);
}

export async function shutdownVm(node: string, vmid: number): Promise<void> {
  const upid = await pveRequest<string>(`/nodes/${node}/qemu/${vmid}/status/shutdown`, {
    method: "POST",
  });
  await waitForTask(node, upid);
}

export async function rebootVm(node: string, vmid: number): Promise<void> {
  const upid = await pveRequest<string>(`/nodes/${node}/qemu/${vmid}/status/reboot`, { method: "POST" });
  await waitForTask(node, upid);
}

export async function deleteVm(node: string, vmid: number): Promise<void> {
  const upid = await pveRequest<string>(`/nodes/${node}/qemu/${vmid}`, { method: "DELETE" });
  await waitForTask(node, upid);
}

export type VmStatus = {
  status: "running" | "stopped" | "paused";
  cpu?: number;
  mem?: number;
  maxmem?: number;
  uptime?: number;
};

export async function getVmStatus(node: string, vmid: number): Promise<VmStatus> {
  return pveRequest<VmStatus>(`/nodes/${node}/qemu/${vmid}/status/current`);
}

type NetworkInterfaces = {
  result: Array<{
    name: string;
    "ip-addresses"?: Array<{ "ip-address": string; "ip-address-type": "ipv4" | "ipv6" }>;
  }>;
};

/** Best-effort IP lookup via the QEMU guest agent. Returns null if unavailable. */
export async function getVmIpAddress(node: string, vmid: number): Promise<string | null> {
  try {
    const data = await pveRequest<NetworkInterfaces>(
      `/nodes/${node}/qemu/${vmid}/agent/network-get-interfaces`
    );
    for (const iface of data.result ?? []) {
      if (iface.name === "lo") continue;
      const ipv4 = iface["ip-addresses"]?.find((ip) => ip["ip-address-type"] === "ipv4");
      if (ipv4) return ipv4["ip-address"];
    }
    return null;
  } catch {
    return null;
  }
}

export function generateRootPassword(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#%";
  let pw = "";
  for (let i = 0; i < 20; i++) {
    pw += chars[Math.floor(Math.random() * chars.length)];
  }
  return pw;
}
