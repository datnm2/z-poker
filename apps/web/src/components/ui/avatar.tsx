interface Props {
  name: string;
  src?: string | null;
  /** Diameter in px. */
  size?: number;
  className?: string;
}

/** Player photo, falling back to the first letter of the name. */
export function Avatar({ name, src, size = 40, className = "" }: Props) {
  return (
    <span
      className={`flex flex-shrink-0 items-center justify-center overflow-hidden rounded-full bg-track font-bold text-foreground ${className}`}
      style={{ width: size, height: size, fontSize: Math.round(size / 2.4) }}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="h-full w-full object-cover" />
      ) : (
        name.trim().charAt(0).toUpperCase()
      )}
    </span>
  );
}
