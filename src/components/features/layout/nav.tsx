import Link from "next/link";
import { ThemeToggle } from "./theme-toggle";

const links = [
  { label: "Work", href: "/#work" },
  { label: "About", href: "/#about" },
  { label: "Résumé", href: "/resume/Maharishi_M_SDE1_Resume.pdf" },
  { label: "Contact", href: "/#contact" },
];

export function Nav() {
  return (
    <header className="sticky top-0 z-50 border-b border-transparent">
      <div className="mx-auto max-w-[70rem] px-6 h-[60px] flex items-center justify-between">
        <Link
          href="/"
          className="font-semibold text-[var(--color-fg)] hover:text-[var(--color-accent)] transition-colors outline-none focus-visible:shadow-[var(--focus-ring)] rounded-sm"
        >
          MM
        </Link>
        <nav aria-label="Primary" className="hidden sm:flex items-center gap-1 rounded-full border border-[var(--color-border)] bg-[var(--color-surface)]/70 backdrop-blur px-1.5 py-1.5">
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
  );
}
