"use client";

import { useEffect } from "react";

/**
 * Reading progress + TOC scroll-spy. Derives the active section from scroll
 * position rather than a narrow IntersectionObserver band, which goes stale
 * whenever a section is taller than the band.
 */
export function CaseNav({ sections }: { sections: string[] }) {
  useEffect(() => {
    const bar = document.getElementById("progress");
    const links = Array.from(document.querySelectorAll<HTMLAnchorElement>(".toc a"));
    const nodes = sections
      .map((id) => document.getElementById(id))
      .filter((n): n is HTMLElement => Boolean(n));

    const spy = () => {
      let active = nodes[0];
      for (const node of nodes) if (node.getBoundingClientRect().top <= 140) active = node;
      if (innerHeight + scrollY >= document.body.scrollHeight - 2) active = nodes[nodes.length - 1];
      links.forEach((a) => a.setAttribute("aria-current", String(a.dataset.t === active?.id)));

      const h = document.body.scrollHeight - innerHeight;
      if (bar) bar.style.width = `${h > 0 ? Math.min(100, (scrollY / h) * 100) : 0}%`;
    };

    spy();
    addEventListener("scroll", spy, { passive: true });
    addEventListener("resize", spy, { passive: true });
    return () => {
      removeEventListener("scroll", spy);
      removeEventListener("resize", spy);
    };
  }, [sections]);

  return <div className="progress" id="progress" />;
}
