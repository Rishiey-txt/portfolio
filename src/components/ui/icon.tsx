import { resolveIcon } from "@/lib/icons";

/** Renders a brand or generic glyph inline. Server component — zero client JS. */
export function Icon({
  icon,
  className = "glyph",
  brandColor = false,
}: {
  icon: string | null;
  className?: string;
  brandColor?: boolean;
}) {
  const resolved = resolveIcon(icon);
  if (!resolved) return null;
  const isGeneric = resolved.kind === "generic";
  return (
    <svg
      className={isGeneric ? `${className} stroke` : className}
      viewBox="0 0 24 24"
      aria-hidden="true"
      style={brandColor && resolved.hex ? ({ color: `#${resolved.hex}` } as React.CSSProperties) : undefined}
      dangerouslySetInnerHTML={{ __html: resolved.markup }}
    />
  );
}
