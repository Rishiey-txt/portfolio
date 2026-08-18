"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { site } from "@/content/site";

const MoonIcon = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
    <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />
  </svg>
);
const MenuIcon = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true">
    <path d="M3 6h18M3 12h18M3 18h18" />
  </svg>
);

export function Header() {
  const [open, setOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const transitioning = useRef(false);
  const menuRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onScroll = () => {
      document.querySelector("header")?.setAttribute("data-scrolled", String(window.scrollY > 8));
    };
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    return () => removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.classList.toggle("locked", open);
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        menuRef.current?.focus();
      }
    };
    addEventListener("keydown", onKey);
    const mq = matchMedia("(min-width: 901px)");
    const onWide = (e: MediaQueryListEvent) => e.matches && setOpen(false);
    mq.addEventListener("change", onWide);
    return () => {
      removeEventListener("keydown", onKey);
      mq.removeEventListener("change", onWide);
    };
  }, [open]);

  function toggleTheme() {
    if (transitioning.current) return;
    const root = document.documentElement;
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    const apply = () => {
      root.dataset.theme = next;
      try {
        localStorage.setItem("theme", next);
      } catch {}
    };
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduce || !document.startViewTransition) {
      root.classList.add("theming");
      apply();
      setTimeout(() => root.classList.remove("theming"), 320);
      return;
    }
    const btn = toggleRef.current;
    const r = btn?.getBoundingClientRect();
    const x = r ? r.left + r.width / 2 : innerWidth / 2;
    const y = r ? r.top + r.height / 2 : 0;
    const end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    transitioning.current = true;
    const vt = document.startViewTransition(apply);
    vt.finished.finally(() => (transitioning.current = false));
    vt.ready.then(() => {
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`] },
        { duration: 560, easing: "cubic-bezier(0.16, 1, 0.30, 1)", pseudoElement: "::view-transition-new(root)" },
      );
    });
  }

  return (
    <>
      <header>
        <div className="wrap navbar">
          <Link className="brand" href="/#top">
            Maharishi
          </Link>
          <nav aria-label="Primary">
            <ul className="navlinks">
              {site.nav.map((n, i) => (
                <li key={n.label}>
                  <Link href={`/${n.href}`}>
                    {n.label}
                    <sup>0{i + 1}</sup>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="actions">
            <button
              ref={menuRef}
              className="icon-btn menu-btn"
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              aria-controls="sheet"
              onClick={() => setOpen((v) => !v)}
            >
              <MenuIcon />
            </button>
            <button ref={toggleRef} className="icon-btn" aria-label="Toggle theme" onClick={toggleTheme}>
              <MoonIcon />
            </button>
            <Link className="pill pill-primary" href="/#contact">
              Connect <span aria-hidden="true">↗</span>
            </Link>
          </div>
        </div>
      </header>

      <div className="sheet" id="sheet" hidden={!open}>
        <nav aria-label="Mobile">
          <ul>
            {site.nav.map((n, i) => (
              <li key={n.label}>
                <Link href={`/${n.href}`} onClick={() => setOpen(false)}>
                  <span className="mono ix">0{i + 1}</span>
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <Link className="pill pill-primary sheet-cta" href="/#contact" onClick={() => setOpen(false)}>
          Connect <span aria-hidden="true">↗</span>
        </Link>
      </div>
    </>
  );
}
