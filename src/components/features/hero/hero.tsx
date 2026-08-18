import { profile, stats } from "@/content/profile";

const btnBase =
  "inline-flex items-center justify-center gap-2 rounded-full font-medium h-12 px-6 text-base " +
  "transition-[background-color,border-color,color,transform] duration-150 ease-out " +
  "outline-none focus-visible:shadow-[var(--focus-ring)] active:scale-[0.985]";
const btnPrimary =
  btnBase + " bg-[var(--color-accent)] text-[var(--color-accent-fg)] hover:bg-[var(--color-accent-hover)] hover:-translate-y-px";
const btnSecondary =
  btnBase + " border border-[var(--color-border-strong)] text-[var(--color-fg)] hover:bg-[var(--color-surface-raised)] hover:border-[var(--color-border-accent)]";
const btnGhost =
  btnBase + " text-[var(--color-fg-secondary)] hover:bg-[var(--color-surface)] hover:text-[var(--color-fg)]";

export function Hero() {
  return (
    <section className="mx-auto max-w-[70rem] px-6 pt-24 pb-20 sm:pt-32 sm:pb-28">
      <p className="font-mono text-xs uppercase tracking-[0.09em] text-[var(--color-accent)] mb-4">
        01 / {profile.name.toUpperCase()}
      </p>

      <h1 className="font-sans font-bold text-[clamp(2.75rem,1.98rem+3.83vw,4.5rem)] leading-[1.04] tracking-[-0.032em] text-[var(--color-fg)]">
        {profile.name}
      </h1>

      <p className="mt-3 text-[var(--color-fg-secondary)] text-xl sm:text-2xl font-medium">
        {profile.title}
      </p>

      <p className="mt-1 font-mono text-sm text-[var(--color-fg-muted)] tracking-[0.02em]">
        {profile.specialties.join(" · ")}
      </p>

      <p className="mt-6 max-w-[42rem] text-[var(--color-fg-secondary)] text-base sm:text-lg leading-relaxed">
        {profile.tagline}
      </p>

      <div className="mt-8 flex flex-wrap gap-3">
        <a href="#work" className={btnPrimary}>
          View Work →
        </a>
        {/* Résumé button removed: public/ is not committed, so the PDF is not
            deployed. Restore once the résumé is hosted (see profile.resumeUrl). */}
        <a
          href={profile.socials.find((s) => s.platform === "github")?.url}
          target="_blank"
          rel="noopener noreferrer"
          className={btnSecondary}
        >
          GitHub ↗
        </a>
      </div>

      <div className="mt-16 grid grid-cols-2 sm:grid-cols-4 gap-6 sm:gap-8 border-t border-[var(--color-border)] pt-8">
        {stats.map((s) => (
          <div key={s.label}>
            <p className="font-tabular font-bold text-[clamp(2rem,1.57rem+2.14vw,3.25rem)] leading-none text-[var(--color-accent)]">
              {s.value}
              <span className="font-mono text-lg align-top ml-0.5 text-[var(--color-fg-muted)]">
                {s.unit}
              </span>
            </p>
            <p className="mt-2 font-mono text-xs uppercase tracking-[0.045em] text-[var(--color-fg-muted)]">
              {s.label}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
