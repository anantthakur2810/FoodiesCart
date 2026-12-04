import { AnimatePresence, motion } from "motion/react";
import { Loader2, X } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { STATUS_META } from "../lib/format";
import type { OrderStatus } from "../lib/types";

type ButtonProps = ComponentProps<"button"> & {
  variant?: "primary" | "dark" | "ghost" | "soft";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
};

export function Button({
  variant = "primary",
  size = "md",
  loading,
  className = "",
  children,
  disabled,
  ...props
}: ButtonProps) {
  const sizes = {
    sm: "px-4 py-2 text-[13px]",
    md: "px-5 py-3 text-sm",
    lg: "px-7 py-3.5 text-[15px]",
  } as const;
  const variants = {
    primary: "btn-primary",
    dark: "btn-dark",
    ghost: "btn-ghost",
    soft: "bg-ember-soft text-ember-600 hover:bg-ember/20",
  } as const;

  return (
    <button
      className={`btn ${variants[variant]} ${sizes[size]} ${className}`}
      disabled={disabled || loading}
      {...props}
    >
      {loading && <Loader2 className="size-4 animate-spin" />}
      {children}
    </button>
  );
}

export function Spinner({ className = "" }: { className?: string }) {
  return <Loader2 className={`size-5 animate-spin text-ember ${className}`} />;
}

export function PageLoader({ label = "Loading" }: { label?: string }) {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-sm text-ink-soft">
      <Spinner className="size-7" />
      {label}…
    </div>
  );
}

export function Field({
  label,
  hint,
  ...props
}: ComponentProps<"input"> & { label: string; hint?: string }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      <input {...props} className={`field ${props.className ?? ""}`} />
      {hint && <span className="mt-1 block text-xs text-ink-soft">{hint}</span>}
    </label>
  );
}

export function TextArea({
  label,
  hint,
  ...props
}: ComponentProps<"textarea"> & { label: string; hint?: string }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      <textarea {...props} className={`field min-h-24 resize-y ${props.className ?? ""}`} />
      {hint && <span className="mt-1 block text-xs text-ink-soft">{hint}</span>}
    </label>
  );
}

export function StatusBadge({
  status,
  className = "",
}: {
  status: OrderStatus;
  className?: string;
}) {
  const meta = STATUS_META[status] ?? STATUS_META.placed;
  const live = status === "placed" || status === "preparing" || status === "out_for_delivery";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide ${meta.tone} ${className}`}
    >
      <span className={`size-1.5 rounded-full ${meta.dot} ${live ? "animate-pulse" : ""}`} />
      {meta.short}
    </span>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  align = "left",
  action,
}: {
  eyebrow?: string;
  title: ReactNode;
  subtitle?: string;
  align?: "left" | "center";
  action?: ReactNode;
}) {
  return (
    <div
      className={`flex flex-col gap-4 sm:flex-row sm:items-end ${
        align === "center" ? "items-center text-center sm:flex-col sm:text-center" : "justify-between"
      }`}
    >
      <div className={align === "center" ? "max-w-2xl" : ""}>
        {eyebrow && (
          <span className="mb-3 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-ember">
            <span className="h-px w-6 bg-ember" />
            {eyebrow}
          </span>
        )}
        <h2 className="font-display text-3xl leading-tight tracking-tight sm:text-4xl md:text-[2.75rem]">
          {title}
        </h2>
        {subtitle && <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink-soft">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({
  emoji = "🍽️",
  title,
  body,
  action,
}: {
  emoji?: string;
  title: string;
  body?: string;
  action?: ReactNode;
}) {
  return (
    <div className="card flex flex-col items-center justify-center gap-3 px-8 py-14 text-center">
      <div className="grid size-16 place-items-center rounded-2xl bg-cream-2 text-3xl">{emoji}</div>
      <h3 className="font-display text-2xl">{title}</h3>
      {body && <p className="max-w-sm text-sm text-ink-soft">{body}</p>}
      {action}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
  width = "max-w-lg",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  width?: string;
}) {
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[70] flex items-end justify-center p-4 sm:items-center">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-ink/55 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, y: 28, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 340, damping: 30 }}
            className={`relative z-10 w-full ${width} overflow-hidden rounded-3xl border border-line bg-cream shadow-lift`}
          >
            <div className="flex items-center justify-between border-b border-line px-6 py-4">
              <h3 className="font-display text-xl">{title}</h3>
              <button
                onClick={onClose}
                className="rounded-full p-2 text-ink-soft transition hover:bg-cream-2 hover:text-ink"
                aria-label="Close"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="max-h-[75vh] overflow-y-auto px-6 py-5">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
