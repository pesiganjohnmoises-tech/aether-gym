import type { MemberView } from "./types";

export const EXPIRED_CLEANUP_DAYS = 30;

/** Active-status members whose membership expiry is more than `days` days before today. */
export function cleanupExpiredCandidates(views: MemberView[], days = EXPIRED_CLEANUP_DAYS): MemberView[] {
  if (!Number.isInteger(days) || days < 1) return [];
  return views.filter((v) => v.status === "EXPIRED" && v.days != null && v.days < -days);
}
