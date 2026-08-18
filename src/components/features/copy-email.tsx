"use client";

import { useState } from "react";
import { GENERIC } from "@/lib/glyphs";

export function CopyEmail({ email }: { email: string }) {
  const [done, setDone] = useState(false);

  return (
    <button
      type="button"
      className={done ? "copy done" : "copy"}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(email);
          setDone(true);
          setTimeout(() => setDone(false), 1800);
        } catch {
          location.href = `mailto:${email}`;
        }
      }}
    >
      <svg className="mi" viewBox="0 0 24 24" aria-hidden="true"
        dangerouslySetInnerHTML={{ __html: done ? GENERIC.check! : GENERIC.copy! }} />
      <span>{done ? "Copied" : "Copy"}</span>
    </button>
  );
}
