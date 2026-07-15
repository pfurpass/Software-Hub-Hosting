import { NextRequest, NextResponse } from "next/server";
import { getAdminAuth } from "@/lib/firebase/admin";
import { SESSION_COOKIE_NAME, SESSION_MAX_AGE_MS } from "@/lib/session-constants";

export async function POST(req: NextRequest) {
  const { idToken } = await req.json().catch(() => ({ idToken: undefined }));

  if (!idToken || typeof idToken !== "string") {
    return NextResponse.json({ error: "idToken fehlt" }, { status: 400 });
  }

  try {
    // Ensures the token is recent enough to mint a long-lived session cookie.
    await getAdminAuth().verifyIdToken(idToken);
    const sessionCookie = await getAdminAuth().createSessionCookie(idToken, {
      expiresIn: SESSION_MAX_AGE_MS,
    });

    const res = NextResponse.json({ ok: true });
    res.cookies.set(SESSION_COOKIE_NAME, sessionCookie, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_MAX_AGE_MS / 1000,
    });
    return res;
  } catch (error) {
    console.error("Session-Erstellung fehlgeschlagen:", error);
    return NextResponse.json({ error: "Ungültiges Token" }, { status: 401 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(SESSION_COOKIE_NAME);
  return res;
}
