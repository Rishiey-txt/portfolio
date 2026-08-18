import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost";
  size?: "sm" | "md" | "lg";
  iconRight?: ReactNode;
}

const base =
  "inline-flex items-center justify-center gap-2 rounded-full font-medium " +
  "transition-[background-color,border-color,color,transform] duration-150 ease-out " +
  "outline-none focus-visible:shadow-[var(--focus-ring)] active:scale-[0.985] " +
  "disabled:opacity-45 disabled:cursor-not-allowed " +
  "motion-reduce:transition-none motion-reduce:active:scale-100";

const variants = {
  primary:
    "bg-[var(--color-accent)] text-[var(--color-accent-fg)] hover:bg-[var(--color-accent-hover)] hover:-translate-y-px",
  secondary:
    "border border-[var(--color-border-strong)] text-[var(--color-fg)] hover:bg-[var(--color-surface-raised)] hover:border-[var(--color-border-accent)]",
  ghost:
    "text-[var(--color-fg-secondary)] hover:bg-[var(--color-surface)] hover:text-[var(--color-fg)]",
};

const sizes = {
  sm: "h-8 px-4 text-xs",
  md: "h-10 px-5 text-sm",
  lg: "h-12 px-6 text-base",
};

export function Button({
  variant = "secondary",
  size = "md",
  iconRight,
  className,
  children,
  ...rest
}: ButtonProps) {
  return (
    <button className={cn(base, variants[variant], sizes[size], className)} {...rest}>
      {children}
      {iconRight}
    </button>
  );
}
