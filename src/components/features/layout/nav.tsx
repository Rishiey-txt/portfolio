"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ThemeToggle } from "./theme-toggle";
import { cn } from "@/lib/cn";

const links = [
  { label: "Work", href: "/#work" },
  { label: "About", href: "/#about" },
  { label: "Contact", href: "/#contact" },
];

export function Nav() {
  const sentinel = useRef<HTMLDivElement>(null);
  const [scrolled, setScrolled] = useState(false);

  // IntersectionObserver on a top sentinel rather than a scroll listener —
  // see docs/10 §2 (no scroll listeners; observers only).
  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) =>
      setScrolled(!entry?.isIntersecting),
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <>
      <div ref={sentinel} aria-hidden="true" className="absolute top-0 h-2 w-px" />
      <header
        className={cn(
          "sticky top-0 z-50 transition-[background-color,border-color,backdrop-filter] duration-200 ease-out",
          scrolled
            ? "border-b border-[var(--color-border)] bg-[var(--color-bg)]/72 backdrop-blur-xl backdrop-saturate-150"
            : "border-b border-transparent",
        )}
      >
        <div className="mx-auto max-w-[70rem] px-6 h-[60px] flex items-center justify-between">
          <Link
            href="/"
            className="font-semibold text-[var(--color-fg)] hover:text-[var(--color-accent)] transition-colors outline-none focus-visible:shadow-[var(--focus-ring)] rounded-sm"
          >
            MM
          </Link>

          <nav
            aria-label="Primary"
            className="hidden sm:flex items-center gap-1 rounded-full border border-[var(--color-border)] bg-[var(--color-surface)]/70 backdrop-blur px-1.5 py-1.5"
          >
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="font-mono text-xs uppercase tracking-[0.045em] text-[var(--color-fg-muted)] hover:text-[var(--color-fg)] px-3 py-1.5 rounded-full hover:bg-[var(--color-surface-raised)] transition-colors outline-none focus-visible:shadow-[var(--focus-ring)]"
              >
                {l.label}
              </Link>
            ))}
          </nav>

          <ThemeToggle />
        </div>
      </header>
    </>
  );
}
