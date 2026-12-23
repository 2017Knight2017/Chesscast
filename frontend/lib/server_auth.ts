import { cookies } from "next/headers";

export const AUTH_COOKIE = "token";

/**
 * Authorization header built from the httpOnly cookie.
 * Deliberately NOT in a "use server" file: server actions are callable from the
 * browser, and this would hand the JWT back to client JS.
 */
export async function authHeader(): Promise<Record<string, string>> {
  const token = (await cookies()).get(AUTH_COOKIE)?.value;
  return token ? { Authorization: `Bearer ${token}` } : {};
}
