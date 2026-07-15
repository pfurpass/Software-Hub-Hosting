import "server-only";
import { createMollieClient, type MollieClient } from "@mollie/api-client";

let client: MollieClient | undefined;

export function getMollieClient(): MollieClient {
  if (client) return client;

  const apiKey = process.env.MOLLIE_API_KEY;
  if (!apiKey) {
    throw new Error("MOLLIE_API_KEY ist nicht gesetzt.");
  }

  client = createMollieClient({ apiKey });
  return client;
}

export function getAppUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
}
