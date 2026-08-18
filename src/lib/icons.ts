import * as simpleIcons from "simple-icons";
import { GENERIC as GENERIC_MAP } from "./glyphs";

type Brand = { slug: string; title: string; hex: string; path: string };

const all: Brand[] = Object.values(simpleIcons).filter(
  (i): i is simpleIcons.SimpleIcon => typeof i === "object" && i !== null && "slug" in i,
);

/** LinkedIn was removed from simple-icons over trademark; hand-authored here. */
const LINKEDIN =
  "M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.13 1.45-2.13 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.45v6.29zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.72v20.56C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.72V1.72C24 .77 23.2 0 22.22 0z";

export { GENERIC } from "./glyphs";

export interface ResolvedIcon {
  kind: "brand" | "generic";
  id: string;
  markup: string;
  hex?: string;
}

/** Brand hexes too light for a white chip surface, darkened along their own hue to clear 3:1. */
const LIGHT_FIX: Record<string, string> = {
  javascript: "A39314",
  react: "469DB5",
  googlecolab: "C28500",
  postman: "F56835",
};

export function resolveIcon(icon: string | null): ResolvedIcon | null {
  if (!icon) return null;
  if (icon.startsWith("g:")) {
    const id = icon.slice(2);
    const markup = GENERIC_MAP[id];
    return markup ? { kind: "generic", id, markup } : null;
  }
  if (icon === "linkedin") {
    return { kind: "brand", id: "linkedin", markup: `<path d="${LINKEDIN}"/>`, hex: "0A66C2" };
  }
  const found = all.find((i) => i.slug === icon);
  if (!found) return null;
  return {
    kind: "brand",
    id: found.slug,
    markup: `<path d="${found.path}"/>`,
    hex: LIGHT_FIX[found.slug] ?? found.hex,
  };
}
