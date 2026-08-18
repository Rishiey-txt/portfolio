"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { DUR, EASE_CSS } from "@/lib/motion";

/**
 * All page-level motion in one client island: scroll reveals, metric count-up,
 * magnetic CTAs and the card spotlight. Adds `.js` to <html> so the hidden
 * reveal state only applies when JS can remove it again.
 *
 * This lives in the root layout, so it does NOT remount on client-side
 * navigation. Without re-running on `pathname`, the observers stay bound to the
 * previous route's DOM and every `.rv` element on the new page is left stuck at
 * opacity 0 — which is exactly what happened returning from a case study.
 */
export function Effects() {
  const pathname = usePathname();

  useEffect(() => {
    const root = document.documentElement;
    root.classList.add("js");
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const cleanups: Array<() => void> = [];

    // Scroll reveals — fire once, never re-animate on scroll-up.
    const reveals = Array.from(document.querySelectorAll<HTMLElement>(".rv"));
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry, i) => {
          if (!entry.isIntersecting) return;
          const el = entry.target as HTMLElement;
          el.style.transitionDelay = `${Math.min(i, 5) * 55}ms`;
          el.classList.add("in");
          revealObserver.unobserve(el);
        });
      },
      { rootMargin: "0px 0px -12% 0px" },
    );
    reveals.forEach((el) => revealObserver.observe(el));
    cleanups.push(() => revealObserver.disconnect());

    // Count-up. Unit is rendered from frame one so the box never resizes.
    if (!reduce) {
      document.querySelectorAll<HTMLElement>("[data-count]").forEach((el) => {
        const target = parseFloat(el.dataset.count ?? "0");
        const decimals = (el.dataset.count ?? "").split(".")[1]?.length ?? 0;
        const unit = el.querySelector("i")?.outerHTML ?? "";
        const io = new IntersectionObserver(
          (entries) => {
            entries.forEach((e) => {
              if (!e.isIntersecting) return;
              io.unobserve(el);
              const t0 = performance.now();
              const step = (now: number) => {
                const p = Math.min(1, (now - t0) / DUR.counter);
                const eased = 1 - Math.pow(1 - p, 3);
                el.innerHTML = (target * eased).toFixed(decimals) + unit;
                if (p < 1) requestAnimationFrame(step);
                else el.innerHTML = target.toFixed(decimals) + unit;
              };
              requestAnimationFrame(step);
            });
          },
          { threshold: 0.6 },
        );
        io.observe(el);
        cleanups.push(() => io.disconnect());
      });
    }

    // Magnetic primary CTAs.
    if (!reduce) {
      document.querySelectorAll<HTMLElement>(".pill-primary").forEach((btn) => {
        const move = (e: PointerEvent) => {
          const r = btn.getBoundingClientRect();
          btn.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.18}px, ${
            (e.clientY - r.top - r.height / 2) * 0.28
          }px)`;
        };
        const leave = () => (btn.style.transform = "");
        btn.addEventListener("pointermove", move);
        btn.addEventListener("pointerleave", leave);
        cleanups.push(() => {
          btn.removeEventListener("pointermove", move);
          btn.removeEventListener("pointerleave", leave);
        });
      });
    }

    // Cursor spotlight on cards.
    document.querySelectorAll<HTMLElement>(".card").forEach((card) => {
      const move = (e: PointerEvent) => {
        const r = card.getBoundingClientRect();
        card.style.setProperty("--mx", `${e.clientX - r.left}px`);
        card.style.setProperty("--my", `${e.clientY - r.top}px`);
      };
      card.addEventListener("pointermove", move);
      cleanups.push(() => card.removeEventListener("pointermove", move));
    });

    void EASE_CSS;
    return () => cleanups.forEach((fn) => fn());
  }, [pathname]);

  return null;
}
