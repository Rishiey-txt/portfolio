import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { caseStudies, getProject } from "@/content/projects";
import { Icon } from "@/components/ui/icon";
import { CaseNav } from "./case-nav";
import "./case-study.css";

export function generateStaticParams() {
  return caseStudies.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) return {};
  return { title: project.title, description: project.tagline };
}

export default async function CaseStudy({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project?.sections) notFound();

  return (
    <main>
      <CaseNav sections={project.sections.map((s) => s.id)} />
      <div className="wrap">
        <div className="mast">
          <p className="crumb mono">
            <Link href="/#work">Projects</Link> / {project.title}
          </p>
          <h1 className="case-title">{project.title}</h1>
          <p className="sub">{project.tagline}.</p>
          <dl className="meta">
            {project.role ? (
              <div>
                <dt className="mono">Role</dt>
                <dd>{project.role}</dd>
              </div>
            ) : null}
            {project.period ? (
              <div>
                <dt className="mono">Period</dt>
                <dd>{project.period}</dd>
              </div>
            ) : null}
            {project.domain ? (
              <div>
                <dt className="mono">Domain</dt>
                <dd>{project.domain}</dd>
              </div>
            ) : null}
          </dl>
        </div>

        <div className="cols">
          <article>
            {project.sections.map((section) => (
              <section id={section.id} key={section.id}>
                <div className="sh">
                  <span className="mono">{section.index} /</span>
                  <h2>{section.title}</h2>
                </div>

                {section.body?.map((p) => <p key={p.slice(0, 20)}>{p}</p>)}

                {section.bullets ? (
                  <ul className="con">
                    {section.bullets.map((b) => (
                      <li key={b.text}>
                        {b.term ? <b>{b.term}</b> : null} — {b.text}
                      </li>
                    ))}
                  </ul>
                ) : null}

                {section.id === "outcome" && project.metrics ? (
                  <>
                    <div className="stats">
                      {project.metrics.map((m) => (
                        <div key={m.label}>
                          <b className="num" data-count={m.value}>
                            {m.value}
                            <i>{m.unit}</i>
                          </b>
                          <span>{m.label}</span>
                          <em>{m.context}</em>
                        </div>
                      ))}
                    </div>
                    <div className="budget">
                      <h3>Frame time against budget</h3>
                      <p className="cap">A 20 Hz loop allows 50 ms per frame. Mean processing took 7.9 ms.</p>
                      <div className="track">
                        <div className="fill" />
                        <div className="tick" />
                      </div>
                      <div className="axis mono">
                        <span>0 ms</span>
                        <span>50 ms — budget</span>
                      </div>
                      <div className="legend mono">
                        <span><i className="swatch" />mean <b>7.9 ms</b></span>
                        <span>headroom <b>42.1 ms</b></span>
                        <span>utilisation <b>15.8%</b></span>
                      </div>
                    </div>
                  </>
                ) : null}

                {section.todo ? <p className="need">{section.todo}</p> : null}
              </section>
            ))}
          </article>

          <aside className="rail">
            <h4 className="mono">On this page</h4>
            <ul className="toc">
              {project.sections.map((s) => (
                <li key={s.id}>
                  <a href={`#${s.id}`} data-t={s.id}>
                    <span className="ix mono">{s.index}</span>
                    {s.title}
                  </a>
                </li>
              ))}
            </ul>
            <h4 className="mono">Stack</h4>
            <ul className="rstack">
              {project.stack.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
            <a className="repo" href={project.repo} target="_blank" rel="noopener noreferrer">
              <Icon icon="github" className="sglyph" />
              View repository <span aria-hidden="true">↗</span>
            </a>
          </aside>
        </div>

        <footer>
          <span>© {new Date().getFullYear()} Maharishi M</span>
          <span>
            <Link href="/#work">← Back to projects</Link>
          </span>
        </footer>
      </div>
    </main>
  );
}
