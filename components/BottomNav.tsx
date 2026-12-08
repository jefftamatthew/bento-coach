"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** Dark bar pinned to the bottom: Today, Scan (raised orange button), Goals. */
export function BottomNav() {
  const pathname = usePathname();
  if (pathname === "/scan" || pathname === "/welcome" || pathname === "/profile") return null;

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-md px-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
    >
      <div className="flex items-center justify-around rounded-[2rem] bg-nav px-4 py-3 shadow-lg">
        <NavLink href="/" label="Today" active={pathname === "/" || pathname.startsWith("/meal")}>
          <HomeIcon />
        </NavLink>
        <Link
          href="/scan"
          aria-label="Scan a meal"
          className="btn-primary flex h-14 w-14 items-center justify-center rounded-2xl"
        >
          <ScanIcon />
        </Link>
        <NavLink href="/settings" label="Goals" active={pathname === "/settings"}>
          <GearIcon />
        </NavLink>
      </div>
    </nav>
  );
}

function NavLink({
  href,
  label,
  active,
  children,
}: {
  href: string;
  label: string;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`flex min-h-11 min-w-16 flex-col items-center justify-center gap-0.5 rounded-xl text-xs font-medium transition-colors ${
        active ? "text-accent" : "text-nav-muted hover:text-on-nav"
      }`}
    >
      {children}
      {label}
    </Link>
  );
}

const iconProps = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

function HomeIcon() {
  return (
    <svg {...iconProps} className="h-6 w-6">
      <path d="M4 10.5 12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5H15v-5.5H9v5.5H5.5A1.5 1.5 0 0 1 4 19z" />
    </svg>
  );
}

function ScanIcon() {
  return (
    <svg {...iconProps} className="h-6 w-6">
      <path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2" />
      <rect x="8.5" y="8.5" width="7" height="7" rx="2" />
    </svg>
  );
}

function GearIcon() {
  return (
    <svg {...iconProps} className="h-6 w-6">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
    </svg>
  );
}
