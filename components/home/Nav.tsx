"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CloseIcon, Logo, MenuIcon } from "@/components/ui/icons";
import { MagnetButton } from "@/components/ui/MagnetButton";

const LINKS = [
  { href: "/#rooms", label: "Rooms" },
  { href: "/#included", label: "What’s included" },
  { href: "/#gallery", label: "Gallery" },
  { href: "/#location", label: "Location" },
];

/**
 * Fixed top navigation. Transparent over the dark hero, solid once scrolled.
 * Pass `solid` on pages without a dark hero.
 */
export function Nav({ solid = false }: { solid?: boolean }) {
  const [scrolled, setScrolled] = useState(solid);
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const menuBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (solid) return;
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [solid]);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    const menuBtn = menuBtnRef.current;
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
      menuBtn?.focus();
    };
  }, [open]);

  const on = scrolled;
  // On the home page the hero load sequence fades these in; elsewhere they are simply visible.
  const intro = solid ? "" : "intro";

  return (
    <>
      <nav
        aria-label="Main"
        className={`fixed inset-x-0 top-[env(safe-area-inset-top,0px)] z-50 border-b transition-[background,border-color] duration-400 ${
          on ? "border-line bg-white/92 backdrop-blur-[14px]" : "border-transparent"
        }`}
      >
        <div className="wrap flex h-[76px] items-center gap-7">
          <Link
            href="/"
            aria-label="Mau Lodge home"
            data-nav-item
            className={`${intro} flex min-h-11 items-center gap-3 no-underline transition-colors duration-350 ${on ? "text-ink" : "text-white"}`}
          >
            <Logo />
            <b className="font-display text-[19px] font-bold tracking-[0.14em]">MAU LODGE</b>
          </Link>

          <ul data-nav-item className={`${intro} m-0 ml-auto hidden list-none gap-7 p-0 min-[901px]:flex`}>
            {LINKS.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  className={`inline-flex min-h-11 items-center text-[15px] no-underline transition-colors duration-200 ${
                    on ? "text-muted hover:text-ink" : "text-[#C9D6FF] hover:text-white"
                  }`}
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>

          <div data-nav-item className={`${intro} hidden min-[901px]:block`}>
            <MagnetButton>
              <Link href="/#rooms" className={`btn btn-sm ${on ? "btn-ink" : "btn-light"}`}>
                Book a bed
              </Link>
            </MagnetButton>
          </div>

          <button
            ref={menuBtnRef}
            type="button"
            data-nav-item
            aria-label="Open menu"
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen(true)}
            className={`${intro} ml-auto flex size-11 cursor-pointer items-center justify-center rounded-xl border bg-transparent transition-colors duration-350 min-[901px]:hidden ${
              on ? "border-line text-ink" : "border-white/25 text-white"
            }`}
          >
            <MenuIcon size={20} />
          </button>
        </div>
      </nav>

      {open && (
        <div
          id="mobile-menu"
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
          className="fixed inset-0 z-[70] flex flex-col gap-2 bg-night px-6 pb-6 pt-[calc(24px+env(safe-area-inset-top,0px))] text-white"
        >
          <button
            ref={closeRef}
            type="button"
            aria-label="Close menu"
            onClick={() => setOpen(false)}
            className="flex size-11 cursor-pointer items-center justify-center self-end rounded-xl border border-white/25 bg-transparent text-white"
          >
            <CloseIcon size={20} />
          </button>
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              className="py-1.5 font-display text-[40px] font-semibold tracking-[-0.02em] no-underline"
            >
              {l.label}
            </Link>
          ))}
          <Link href="/#rooms" onClick={() => setOpen(false)} className="btn btn-sky mt-6">
            Book a bed
          </Link>
        </div>
      )}
    </>
  );
}
