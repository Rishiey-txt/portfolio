import Image from "next/image";
import { profile } from "@/content/profile";
import { projects } from "@/content/projects";
import { HeroCanvas } from "@/components/motion/hero-canvas";
import { ProjectCard } from "@/components/features/project-card";
import { Stack } from "@/components/features/stack";
import { Timeline } from "@/components/features/timeline";
import { Contact } from "@/components/features/contact";

export default function Home() {
  const featured = projects.filter((p) => p.featured);
  const rest = projects.filter((p) => !p.featured);

  return (
    <main>
      <div className="wrap">
        <section className="hero" id="top">
          <HeroCanvas />
          <p className="eyebrow">01 / {profile.name}</p>
          <h1>
            <span className="word">
              <span>{profile.firstName}</span>
            </span>{" "}
            <span className="word">
              <span>
                M<span style={{ color: "var(--accent-text)" }}>.</span>
              </span>
            </span>
            <span className="avatar">
              <Image src={profile.avatarUrl} alt={profile.name} width={320} height={320} priority />
            </span>
          </h1>
          <p className="role">{profile.title}</p>
          <p className="specs mono">{profile.specialties.join(" · ")}</p>
          <p className="tagline">{profile.tagline}</p>
          <div className="ctas">
            <a className="pill pill-primary" href="#work">
              View Work <span aria-hidden="true">→</span>
            </a>
            <a className="pill pill-ghost" href={profile.resumeUrl} target="_blank" rel="noopener">
              Résumé <span aria-hidden="true">↓</span>
            </a>
            <a className="pill pill-ghost" href={profile.socials[0]!.url} target="_blank" rel="noopener noreferrer">
              GitHub <span aria-hidden="true">↗</span>
            </a>
          </div>
        </section>

        <section id="about">
          <div className="sec-head rv">
            <span className="sec-idx">02 /</span>
            <h2>About</h2>
          </div>
          <div className="about">
            <div className="about-prose rv">
              <p className="lead">{profile.about.lead}</p>
              {profile.about.body.map((p) => (
                <p key={p.slice(0, 24)}>{p}</p>
              ))}
            </div>
            <dl className="facts rv">
              {profile.about.facts.map((f) => (
                <div key={f.label}>
                  <dt className="mono">{f.label}</dt>
                  <dd>{f.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section id="work">
          <div className="sec-head rv">
            <span className="sec-idx">03 /</span>
            <h2>Projects</h2>
          </div>
          <div className="grid">
            {featured.map((p) => (
              <ProjectCard key={p.slug} project={p} />
            ))}
            {rest.map((p) => (
              <ProjectCard key={p.slug} project={p} />
            ))}
          </div>
        </section>

        <section id="stack">
          <div className="sec-head rv">
            <span className="sec-idx">04 /</span>
            <h2>Stack</h2>
          </div>
          <Stack />
        </section>

        <section id="experience">
          <div className="sec-head rv">
            <span className="sec-idx">05 /</span>
            <h2>Experience</h2>
          </div>
          <Timeline />
        </section>

        <section id="contact">
          <div className="sec-head rv">
            <span className="sec-idx">06 /</span>
            <h2>Contact</h2>
          </div>
          <Contact />
        </section>

        <footer>
          <span>© {new Date().getFullYear()} {profile.name}</span>
          <span>Built with Next.js · Deployed on Vercel</span>
          <span>maharishi.is-a.dev</span>
        </footer>
      </div>
    </main>
  );
}
