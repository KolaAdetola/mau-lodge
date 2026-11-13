import { formatNaira } from "@/lib/money";
import type { PlanPrices } from "@/lib/types";

/**
 * "₦250,000 per semester" with "or ₦450,000 for the full year" underneath
 * when a year price is set and the year plan is on offer (semester 1 only).
 */
export function PlanPrice({
  prices,
  yearAvailable,
  unit = "per semester",
  mutedClass,
}: {
  prices: PlanPrices | undefined;
  yearAvailable: boolean;
  unit?: string;
  mutedClass: string;
}) {
  const small = `font-sans text-[15px] font-normal ${mutedClass}`;
  if (!prices?.semester) return <small className={small}>Price to be announced</small>;

  return (
    <>
      {formatNaira(prices.semester)} <small className={small}>{unit}</small>
      {yearAvailable && prices.year ? (
        <small className={`block ${small}`}>or {formatNaira(prices.year)} for the full year</small>
      ) : null}
    </>
  );
}
