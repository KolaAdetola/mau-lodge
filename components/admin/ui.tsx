import type { ReactNode } from "react";

export function PageHeader({ title, sub, action }: { title: string; sub?: string; action?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="a-h1">{title}</h1>
        {sub && <p className="a-muted m-0 mt-1">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

/** Shown when a list has nothing in it yet. */
export function Empty({ children }: { children: ReactNode }) {
  return <p className="a-card a-muted m-0 text-center">{children}</p>;
}

/** Shown when the database couldn't be read. */
export function LoadError({ what }: { what: string }) {
  return (
    <p role="alert" className="m-0 rounded-2xl bg-danger-bg p-4 text-[15px] text-danger">
      Couldn’t load {what}. Check your connection and refresh the page. If it keeps happening, sign out and in again.
    </p>
  );
}

export function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="a-card">
      <p className="a-muted m-0">{label}</p>
      <p className="m-0 mt-1 text-[26px] font-bold leading-tight tabular-nums">{value}</p>
      {sub && <p className="a-muted m-0 mt-0.5">{sub}</p>}
    </div>
  );
}

export function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-line py-2.5 last:border-0">
      <dt className="a-muted flex-none">{label}</dt>
      <dd className="m-0 text-right font-semibold [overflow-wrap:anywhere]">{children}</dd>
    </div>
  );
}
