import { profile } from "@/content/profile";
import { GENERIC } from "@/lib/glyphs";
import { Icon } from "@/components/ui/icon";
import { CopyEmail } from "./copy-email";

export function Contact() {
  return (
    <>
      <div className="mailrow">
        <a className="mailto" href={`mailto:${profile.email}`}>
          <svg className="mi" viewBox="0 0 24 24" aria-hidden="true"
            dangerouslySetInnerHTML={{ __html: GENERIC.mail! }} />
          <span>{profile.email}</span>
        </a>
        <CopyEmail email={profile.email} />
      </div>

      <ul className="socials">
        {profile.socials.map((s) => (
          <li key={s.platform}>
            <a href={s.url} target="_blank" rel="noopener noreferrer">
              <Icon icon={s.platform} className="sglyph" />
              <span className="sname">{s.label}</span>
            </a>
          </li>
        ))}
      </ul>
      <p className="loc">{profile.location}</p>
    </>
  );
}
