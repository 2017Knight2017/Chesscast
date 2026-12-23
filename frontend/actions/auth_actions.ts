"use server";

import { cookies, headers } from "next/headers";
import { AUTH_COOKIE as COOKIE, authHeader } from "@/lib/server_auth";

const API = process.env.NEST_API_URL;

export interface AuthUser {
  id: number;
  username: string;
  email: string;
}

export interface AuthResult {
  success: boolean;
  message?: string;
  user?: AuthUser;
}

/** Log in or register. The JWT is stored in an httpOnly cookie, not returned to the browser. */
export async function authenticateAction(
  mode: "login" | "register",
  body: { username: string; password: string; email?: string },
): Promise<AuthResult> {
  try {
    // The backend sees only this container as the caller; pass on the real client
    // address (set by nginx) so the auth rate limit is per user, not global.
    const clientIp = (await headers()).get("x-real-ip");
    const res = await fetch(`${API}/auth/${mode}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(clientIp ? { "X-Forwarded-For": clientIp } : {}),
      },
      body: JSON.stringify(body),
      cache: "no-store",
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.access_token) {
      return {
        success: false,
        message: String(data.message ?? "Authentication failed"),
      };
    }
    (await cookies()).set(COOKIE, data.access_token, {
      httpOnly: true,
      // set COOKIE_SECURE=true when the site is served over HTTPS
      secure: process.env.COOKIE_SECURE === "true",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24,
    });
    return { success: true, user: data.user };
  } catch {
    return { success: false, message: "Couldn't connect to server" };
  }
}

export async function logoutAction(): Promise<void> {
  (await cookies()).delete(COOKIE);
}

/** Current user or null. Clears a stale cookie when the backend rejects the token. */
export async function getProfileAction(): Promise<AuthUser | null> {
  const headers = await authHeader();
  if (!headers.Authorization) return null;
  try {
    const res = await fetch(`${API}/auth/profile`, {
      headers,
      cache: "no-store",
    });
    if (res.status === 401) {
      (await cookies()).delete(COOKIE);
      return null;
    }
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

export async function followStatusAction(matchId: string): Promise<boolean> {
  const res = await fetch(`${API}/matches/${matchId}/follow/status`, {
    headers: await authHeader(),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Failed to fetch follow status: ${res.status}`);
  return (await res.json()).isFollowing;
}

export async function toggleFollowAction(
  matchId: string,
  currentlyFollowing: boolean,
): Promise<void> {
  const res = await fetch(`${API}/matches/${matchId}/follow`, {
    method: currentlyFollowing ? "DELETE" : "POST",
    headers: { ...(await authHeader()), "Content-Type": "application/json" },
  });
  if (!res.ok) throw new Error("Failed to toggle follow");
}

export async function deleteMatchAction(matchId: string): Promise<void> {
  const res = await fetch(`${API}/matches/${matchId}`, {
    method: "DELETE",
    headers: await authHeader(),
  });
  if (!res.ok) throw new Error(`Failed to delete match ${res.status}`);
}
