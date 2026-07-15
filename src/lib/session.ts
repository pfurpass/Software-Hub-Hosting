import "server-only";
import { cookies } from "next/headers";
import { getAdminAuth } from "@/lib/firebase/admin";
import { prisma } from "@/lib/prisma";
import { SESSION_COOKIE_NAME } from "@/lib/session-constants";

export { SESSION_COOKIE_NAME } from "@/lib/session-constants";

export type SessionUser = {
  id: string;
  firebaseUid: string;
  email: string;
  name: string | null;
};

/**
 * Verifies the session cookie and returns (creating if needed) the local
 * Prisma user record that mirrors the Firebase account. Returns null when
 * there is no valid session.
 */
export async function getCurrentUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!sessionCookie) return null;

  try {
    const decoded = await getAdminAuth().verifySessionCookie(sessionCookie, true);
    const email = decoded.email;
    if (!email) return null;

    const user = await prisma.user.upsert({
      where: { firebaseUid: decoded.uid },
      update: { email, name: decoded.name ?? undefined },
      create: {
        firebaseUid: decoded.uid,
        email,
        name: decoded.name ?? null,
      },
    });

    return {
      id: user.id,
      firebaseUid: user.firebaseUid,
      email: user.email,
      name: user.name,
    };
  } catch {
    return null;
  }
}

export async function requireCurrentUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) throw new SessionError("Nicht angemeldet");
  return user;
}

export class SessionError extends Error {}
