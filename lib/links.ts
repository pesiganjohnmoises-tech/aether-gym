/** URL helpers for gym contact links built from admin-editable content. */

/** Google Maps search link for the gym address. */
export function mapSearchLink(address: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${address}, Philippines`)}`;
}

/** Google Maps embed URL for the gym address. */
export function mapEmbedLink(address: string): string {
  return `https://www.google.com/maps?q=${encodeURIComponent(`${address}, Philippines`)}&output=embed`;
}

/** tel: link that keeps only digits and "+" from the editable phone field. */
export function telLink(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}
