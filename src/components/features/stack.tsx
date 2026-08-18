import { skills } from "@/content/skills";
import { resolveIcon } from "@/lib/icons";
import { Icon } from "@/components/ui/icon";

function initials(name: string) {
  return name.replace(/[^A-Za-z+]/g, "").slice(0, 2).toUpperCase();
}

export function Stack() {
  return (
    <>
      {skills.map((cat) => (
        <div className="cat rv" key={cat.label}>
          <p className="cat-label">{cat.label}</p>
          <ul className="chips">
            {cat.items.map((item) => {
              const resolved = resolveIcon(item.icon);
              const used = item.usedIn?.length ?? 0;
              return (
                <li
                  key={item.name}
                  tabIndex={0}
                  className={
                    "chip" +
                    (resolved?.kind === "generic" ? " is-generic" : "") +
                    (!resolved ? " is-textual" : "")
                  }
                  style={
                    resolved?.kind === "brand"
                      ? ({ ["--brand" as string]: `#${resolved.hex}` } as React.CSSProperties)
                      : undefined
                  }
                >
                  {resolved ? (
                    <Icon icon={item.icon} />
                  ) : (
                    <span className="glyph fallback" aria-hidden="true">
                      {initials(item.name)}
                    </span>
                  )}
                  <span className="tip mono">
                    {item.name}
                    {used > 0 ? ` · used in ${used}` : ""}
                  </span>
                  <span className="sr">{item.name}</span>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </>
  );
}
