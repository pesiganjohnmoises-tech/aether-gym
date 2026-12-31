import { db } from "@/lib/db";

export type Db = ReturnType<typeof db>;

export function opsDb(): Db {
  return db();
}
