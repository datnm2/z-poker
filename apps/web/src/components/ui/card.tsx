import type { ComponentPropsWithoutRef } from "react";

/** Figma card: flat green surface, 16px radius, no border. */
export function Card({ className = "", ...props }: ComponentPropsWithoutRef<"div">) {
  return <div className={`rounded-2xl bg-card ${className}`} {...props} />;
}
