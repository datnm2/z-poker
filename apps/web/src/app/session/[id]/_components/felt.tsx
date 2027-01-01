import type { ReactNode } from "react";

/** The green table surface from the Figma session screens. */
export function Felt({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`relative rounded-[64px] border-8 border-felt-rim bg-felt py-8 shadow-[0_10px_15px_rgba(0,0,0,0.4)] ${className}`}>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-[56px] shadow-[inset_0_0_40px_rgba(0,0,0,0.5)]"
      />
      {children}
    </div>
  );
}
