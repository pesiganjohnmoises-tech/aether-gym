import postgres from "postgres";

let client: ReturnType<typeof postgres> | null = null;

/**
 * Lazy singleton postgres.js client.
 * Uses DATABASE_URL (Neon, local Postgres, etc.). SSL is enabled when the
 * connection string points at a remote host that requires it.
 */
export function db() {
  if (!client) {
    const url = process.env.DATABASE_URL;
    if (!url) {
      throw new Error("DATABASE_URL is not set");
    }
    client = postgres(url, {
      ssl: url.includes("localhost") || url.includes("127.0.0.1") ? false : "require",
      max: 5,
      idle_timeout: 20,
      connect_timeout: 10,
    });
  }
  return client;
}
