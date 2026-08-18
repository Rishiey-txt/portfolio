import fs from "node:fs";
import path from "node:path";
import Image from "next/image";
import { timeline } from "@/content/experience";

/** Server-side existence check: the org logo is optional until the file is supplied. */
const hasAsset = (p?: string) => Boolean(p && fs.existsSync(path.join(process.cwd(), "public", p)));

export function Timeline() {
  return (
    <div className="tl">
      {timeline.map((entry) => (
        <div className={entry.current ? "tl-item now rv" : "tl-item rv"} key={entry.role}>
          <p className="tl-when mono">{entry.when}</p>
          <h3>{entry.role}</h3>
          <p className="tl-org">
            {hasAsset(entry.orgLogo) ? (
              <span className="org-logo">
                <Image src={entry.orgLogo!} alt="" width={30} height={30} />
              </span>
            ) : null}
            {entry.org}
          </p>
          {entry.points ? (
            <ul>
              {entry.points.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          ) : null}
        </div>
      ))}
    </div>
  );
}
