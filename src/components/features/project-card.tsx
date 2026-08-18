import Link from "next/link";
import type { Project } from "@/content/projects";
import { Icon } from "@/components/ui/icon";

function RepoLink({ href }: { href: string }) {
  return (
    <a className="repo-link" href={href} target="_blank" rel="noopener noreferrer" aria-label="Repository">
      <Icon icon="github" className="glyph" />
    </a>
  );
}

export function ProjectCard({ project }: { project: Project }) {
  const hasCase = Boolean(project.sections?.length);
  const title = hasCase ? (
    <Link className="tlink" href={`/projects/${project.slug}`}>
      {project.title}
    </Link>
  ) : (
    project.title
  );

  if (project.featured) {
    return (
      <article className="card featured rv">
        <div>
          <span className="badge">Featured</span>
          <h3>{title}</h3>
          <p>{project.summary}</p>
          <ul className="tags">
            {project.stack.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </div>
        <div className="metrics">
          {project.metrics?.map((m) => (
            <div className="metric" key={m.label}>
              <b className="num" data-count={m.value}>
                {m.value}
                <i>{m.unit}</i>
              </b>
              <span>{m.label}</span>
              <em>{m.context}</em>
            </div>
          ))}
        </div>
        <RepoLink href={project.repo} />
      </article>
    );
  }

  return (
    <article className="card rv">
      <h3>{title}</h3>
      <p>{project.summary}</p>
      <ul className="tags">
        {project.stack.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>
      <RepoLink href={project.repo} />
    </article>
  );
}
