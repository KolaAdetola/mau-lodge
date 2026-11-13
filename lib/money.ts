// Money is always an integer number of kobo internally (₦1 = 100 kobo).

const whole = new Intl.NumberFormat("en-NG", { maximumFractionDigits: 0 });
const cents = new Intl.NumberFormat("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** 25000000 -> "₦250,000". Shows kobo only when there are any. */
export function formatNaira(kobo: number | null | undefined) {
  if (kobo == null || !Number.isFinite(kobo)) return "—";
  const fmt = kobo % 100 === 0 ? whole : cents;
  return `₦${fmt.format(kobo / 100)}`;
}

/** "250,000" or "250000.50" -> 25000000 / 25000050. Returns null when it isn't a valid amount. */
export function nairaToKobo(input: string) {
  const cleaned = input.replace(/[₦,\s]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const [naira, frac = ""] = cleaned.split(".");
  return Number(naira) * 100 + Number(frac.padEnd(2, "0"));
}
