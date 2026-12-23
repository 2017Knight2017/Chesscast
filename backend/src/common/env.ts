/** Returns a required environment variable or fails fast at startup. */
export function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value || value.trim() === "") {
    throw new Error(`Environment variable ${name} is required but not set`);
  }
  return value;
}

/** Comma-separated CORS_ORIGINS -> list of allowed browser origins. */
export function allowedOrigins(): string[] {
  return (process.env.CORS_ORIGINS ?? "http://localhost,http://localhost:3001")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}
