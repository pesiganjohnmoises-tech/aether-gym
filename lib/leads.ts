import { db } from "@/lib/db";

export type Lead = {
  id: number;
  name: string;
  phone: string;
  email: string | null;
  interest: string;
  message: string | null;
  created_at: Date;
};

/** Newest inquiries first, capped so the admin table stays light. */
export async function getLeads(limit = 100): Promise<Lead[]> {
  return db()`
    SELECT id, name, phone, email, interest, message, created_at
    FROM leads
    ORDER BY created_at DESC
    LIMIT ${limit}
  `;
}
