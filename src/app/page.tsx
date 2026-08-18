import { Nav } from "@/components/features/layout/nav";
import { Hero } from "@/components/features/hero/hero";
import { profile } from "@/content/profile";

export default function HomePage() {
  return (
    <>
      <Nav />
      <main id="main">
        <Hero />

        <section id="work" className="mx-auto max-w-[70rem] px-6 py-20 border-t border-[var(--color-border)]">
          <p className="font-mono text-xs uppercase tracking-[0.09em] text-[var(--color-fg-muted)] mb-6">
            02 / SELECTED WORK
          </p>
          <p className="text-[var(--color-fg-secondary)]">
            Case studies are being written — check back soon, or view the{" "}
            <a
              href={profile.socials.find((s) => s.platform === "github")?.url}
              className="text-[var(--color-accent)] hover:underline"
            >
              GitHub profile
            </a>{" "}
            in the meantime.
          </p>
        </section>

        <section id="about" className="mx-auto max-w-[70rem] px-6 py-20 border-t border-[var(--color-border)]">
          <p className="font-mono text-xs uppercase tracking-[0.09em] text-[var(--color-fg-muted)] mb-6">
            03 / ABOUT
          </p>
          <p className="max-w-[42rem] text-[var(--color-fg-secondary)] leading-relaxed">
            {profile.summary}
          </p>
        </section>

        <section id="contact" className="mx-auto max-w-[70rem] px-6 py-20 border-t border-[var(--color-border)]">
          <p className="font-mono text-xs uppercase tracking-[0.09em] text-[var(--color-fg-muted)] mb-6">
            04 / CONTACT
          </p>
          <p className="text-[var(--color-fg-secondary)]">
            Reach me at{" "}
            <a href={`mailto:${profile.email}`} className="text-[var(--color-accent)] hover:underline">
              {profile.email}
            </a>
          </p>
        </section>
      </main>

      <footer className="mx-auto max-w-[70rem] px-6 py-10 border-t border-[var(--color-border)] flex items-center justify-between">
        <p className="font-mono text-xs text-[var(--color-fg-subtle)]">
          © {new Date().getFullYear()} {profile.name}
        </p>
        <div className="flex gap-4">
          {profile.socials.map((s) => (
            <a
              key={s.platform}
              href={s.url}
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono text-xs text-[var(--color-fg-muted)] hover:text-[var(--color-fg)]"
            >
              {s.platform}
            </a>
          ))}
        </div>
      </footer>
    </>
  );
}
