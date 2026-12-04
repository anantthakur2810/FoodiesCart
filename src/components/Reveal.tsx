import { motion } from "motion/react";
import type { ReactNode } from "react";

export function Reveal({
  children,
  delay = 0,
  y = 20,
  className = "",
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-70px" }}
      transition={{ duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export const accentClass: Record<string, string> = {
  spice: "accent-spice",
  bbq: "accent-bbq",
  ocean: "accent-ocean",
  herb: "accent-herb",
  sun: "accent-sun",
};

export function accentFor(name: string | undefined) {
  return accentClass[name ?? ""] ?? "accent-spice";
}
