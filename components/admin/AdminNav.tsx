"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/rooms", label: "Rooms" },
  { href: "/admin/pricing", label: "Pricing" },
  { href: "/admin/sessions", label: "Sessions" },
  { href: "/admin/inspections", label: "Inspections" },
  { href: "/admin/content", label: "Content" },
  { href: "/admin/audit", label: "Audit log" },
];

/** Section links. A swipeable row on a phone, the same row on desktop. */
export function AdminNav({ newInspections }: { newInspections: number }) {
  const path = usePathname();
  const isActive = (href: string) => (href === "/admin" ? path === "/admin" : path.startsWith(href));

  return (
    <nav aria-label="Admin sections" className="-mx-4 overflow-x-auto px-4">
      <ul className="m-0 flex list-none gap-1.5 p-0 pb-2">
        {LINKS.map((l) => (
          <li key={l.href} className="flex-none">
            <Link
              href={l.href}
              aria-current={isActive(l.href) ? "page" : undefined}
              className={`inline-flex min-h-11 items-center gap-1.5 rounded-[10px] px-3.5 text-[15px] font-semibold no-underline ${
                isActive(l.href) ? "bg-ink text-white" : "text-muted hover:bg-white hover:text-ink"
              }`}
            >
              {l.label}
              {l.href === "/admin/inspections" && newInspections > 0 && (
                <span className="rounded-full bg-warn-bg px-1.5 text-xs font-bold text-warn">{newInspections}</span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
