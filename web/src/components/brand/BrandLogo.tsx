import Link from "next/link";

type BrandLogoProps = {
  href?: string;
  light?: boolean;
  compact?: boolean;
  className?: string;
};

export default function BrandLogo({
  href = "/",
  light = false,
  compact = false,
  className = "",
}: BrandLogoProps) {
  const foreground = light ? "#FFFFFF" : "#171717";
  const muted = light ? "rgba(255,255,255,.55)" : "#A3A3A3";

  return (
    <Link
      href={href}
      aria-label="ELYVANTRE home"
      className={`group/logo inline-flex w-fit items-center gap-2.5 ${className}`}
    >
      <span className="logo-glint inline-flex shrink-0">
        <svg
          width={compact ? 34 : 40}
          height={compact ? 34 : 40}
          viewBox="0 0 40 40"
          role="img"
          aria-label="ELYVANTRE monogram"
          className="shrink-0 transition-transform duration-300 group-hover/logo:scale-105"
        >
          <rect x="1" y="1" width="38" height="38" rx="12" fill={foreground} />
          <path
            d="M26.5 10.5H13.5V29.5H26.5M13.5 20H24"
            fill="none"
            stroke={light ? "#171717" : "#FFFFFF"}
            strokeWidth="2.6"
            strokeLinecap="square"
            strokeLinejoin="miter"
          />
          <path d="M27 10.5H30" stroke="#C6A77A" strokeWidth="2.6" />
        </svg>
      </span>

      <span className="flex flex-col leading-none">
        <span
          className={`font-extrabold tracking-[-0.075em] ${
            compact ? "text-[19px]" : "text-[22px] sm:text-[24px]"
          }`}
          style={{ color: foreground }}
        >
          ELYVANTRE
          <span className={light ? "text-gold-shimmer-dark" : "text-gold-shimmer"}>
            .
          </span>
        </span>
        {!compact && (
          <span
            className="mt-1 text-[8px] font-semibold tracking-[0.28em]"
            style={{ color: muted }}
          >
            STYLE, YOUR WAY
          </span>
        )}
      </span>
    </Link>
  );
}
