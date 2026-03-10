import { cn } from "@/lib/utils";

interface LogoProps {
  className?: string;
  variant?: "light" | "dark";
  showText?: boolean;
}

export function Logo({ className, variant = "dark", showText = true }: LogoProps) {
  const fill = variant === "dark" ? "#1a2744" : "#e8e6e0";
  const stroke = variant === "dark" ? "#e8e6e0" : "#1a2744";

  return (
    <div className={cn("inline-flex items-center gap-2.5", className)}>
      <svg
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="size-8"
      >
        <rect width="40" height="40" rx="8" fill={fill} />
        <g stroke={stroke} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 14l8-3 8 3" />
          <path d="M20 11v3" />
          <path d="M12 28V17l5 6.5L22 17v11" />
          <path d="M26 28V18" />
          <path d="M23 22l3-3.5L29 22" />
          <path d="M23 27l3-3.5L29 27" />
        </g>
      </svg>
      {showText && (
        <span className="text-lg font-semibold tracking-tight">NotaSync</span>
      )}
    </div>
  );
}
