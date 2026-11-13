// Fixed facts about Mau Lodge. The database `settings.contact` row overrides these when present.
export const SITE = {
  name: "Mau Lodge",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  address: "67 Alhaji Ibrahim Suleiman Street, Ochacho Estate, Idu",
  phones: ["08159823947", "08124739923"],
  whatsapp: "2348159823947",
} as const;

export type Contact = { phones: string[]; whatsapp: string; address: string };

export const DEFAULT_CONTACT: Contact = {
  phones: [...SITE.phones],
  whatsapp: SITE.whatsapp,
  address: SITE.address,
};

/** 08159823947 -> +2348159823947 */
export function telHref(phone: string) {
  const digits = phone.replace(/\D/g, "");
  return `tel:+234${digits.replace(/^0/, "").replace(/^234/, "")}`;
}

/** 08159823947 -> 0815 982 3947 */
export function prettyPhone(phone: string) {
  const d = phone.replace(/\D/g, "");
  return d.length === 11 ? `${d.slice(0, 4)} ${d.slice(4, 7)} ${d.slice(7)}` : phone;
}

export function whatsappHref(number: string, message?: string) {
  return `https://wa.me/${number}${message ? `?text=${encodeURIComponent(message)}` : ""}`;
}

export function mapsHref(address: string) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`Mau Lodge, ${address}, Abuja`)}`;
}
