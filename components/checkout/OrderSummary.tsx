import { formatNaira } from "@/lib/money";

export type SummaryLine = { label: string; amount: number | null; note?: string };

/** Dark summary card: what is being booked, the price lines and the total. */
export function OrderSummary({
  roomNumber,
  bed,
  roomType,
  period,
  lines,
  totalLabel,
  total,
  footnote,
}: {
  roomNumber: string;
  bed: number;
  roomType: string;
  period: string;
  lines: SummaryLine[];
  totalLabel: string;
  total: number | null;
  footnote?: string;
}) {
  return (
    <aside aria-label="Your booking" className="rounded-[28px] bg-night p-7 text-white min-[901px]:sticky min-[901px]:top-[104px]">
      <p className="m-0 text-sm text-[#AFC0EE]">{roomType}</p>
      <h2 className="m-0 mt-1 font-display text-[34px] font-bold leading-none tracking-[-0.02em]">
        Bed {bed}, Room {roomNumber}
      </h2>
      <p className="m-0 mt-3 inline-block rounded-full bg-sky/14 px-3.5 py-[7px] text-sm text-[#D7E8FF]">{period}</p>

      <dl className="m-0 mt-6 flex flex-col gap-3 border-t border-white/15 pt-5 text-[15px]">
        {lines.map((l) => (
          <div key={l.label} className="flex items-baseline justify-between gap-4">
            <dt className="text-[#C3D0F5]">{l.label}</dt>
            <dd className="m-0 text-right font-semibold tabular-nums">
              {l.amount != null ? formatNaira(l.amount) : <span className="font-normal text-[#AFC0EE]">{l.note}</span>}
            </dd>
          </div>
        ))}
        <div className="mt-2 flex items-baseline justify-between gap-4 border-t border-white/15 pt-4">
          <dt className="font-semibold">{totalLabel}</dt>
          <dd className="m-0 font-display text-[28px] font-bold tabular-nums leading-none">
            {total != null ? formatNaira(total) : "—"}
          </dd>
        </div>
      </dl>
      {footnote && <p className="m-0 mt-4 text-sm text-[#AFC0EE]">{footnote}</p>}
    </aside>
  );
}
