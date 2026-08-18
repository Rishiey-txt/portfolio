import { cn } from "@/lib/cn";

export function Tag({ children, className }: { children: string; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center h-[22px] px-2 rounded-[2px] border",
        "font-mono text-[11px] font-medium uppercase tracking-[0.045em]",
        "bg-[var(--color-surface-raised)] border-[var(--color-border)] text-[var(--color-fg-muted)]",
        className,
      )}
    >
      {children}
    </span>
  );
}
