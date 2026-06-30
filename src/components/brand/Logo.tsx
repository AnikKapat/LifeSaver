import { Link } from "@tanstack/react-router";

export function Logo({ size = 28, withText = true }: { size?: number; withText?: boolean }) {
  return (
    <Link to="/" className="flex items-center gap-2">
      <span
        className="brutal-border inline-flex items-center justify-center bg-lime"
        style={{ width: size, height: size }}
        aria-hidden
      >
        <svg width={size * 0.55} height={size * 0.55} viewBox="0 0 24 24" fill="none">
          <path d="M13 2L4 14h7l-1 8 10-13h-7l0-7z" fill="currentColor" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      </span>
      {withText && (
        <span className="flex items-baseline gap-2">
          <span className="text-lg font-extrabold tracking-tight">LIFESAVER</span>
          <span className="mono hidden sm:inline text-[10px] uppercase tracking-widest text-muted-foreground">
            / Last-minute ops
          </span>
        </span>
      )}
    </Link>
  );
}
