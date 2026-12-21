import { Link } from "@tanstack/react-router";
import { Gift, House, Info, Search, User, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/*
 * The phone tab bar: five places, Search in the middle.
 *
 * You always know where you are. The tab for the current page is a saffron-tinted pill with a darker icon and
 * label (and the pill grows in when you arrive); every other tab is quiet. Search is the main action, so it is
 * a raised saffron button sitting in a notch above the bar, with a ring around it when you are on it.
 * Brand colours only: cream, white, saffron and its deep and tint shades.
 */

type Props = {
  pathname: string;
  isLoggedIn: boolean;
  /** Slide the bar away (while the side menu is open). */
  hidden: boolean;
  onHome: (e: React.MouseEvent) => void;
  onProfile: () => void;
};

const TAB = "relative flex h-14 w-full flex-col items-center justify-center gap-0.5 text-xs transition-transform active:scale-90";

function Pill() {
  // Keyed by the page in the parent, so it plays its little grow-in each time a tab becomes the current one.
  return (
    <span
      aria-hidden="true"
      className="animate-in zoom-in-90 fade-in absolute inset-y-0 inset-x-1 rounded-2xl bg-saffrontint duration-300"
    />
  );
}

function PageTab({
  to,
  label,
  icon: Icon,
  active,
  onClick,
}: {
  to: "/" | "/about" | "/pricing";
  label: string;
  icon: LucideIcon;
  active: boolean;
  onClick?: (e: React.MouseEvent) => void;
}) {
  return (
    <li>
      <Link
        to={to}
        {...(onClick ? { onClick } : {})}
        {...(active ? { "aria-current": "page" as const } : {})}
        className={TAB}
      >
        {active ? <Pill /> : null}
        <Icon
          className={cn("relative size-6 transition-colors", active ? "text-saffrondeep" : "text-muted-foreground")}
          strokeWidth={active ? 2.4 : 2}
          aria-hidden="true"
        />
        <span
          className={cn("relative transition-colors", active ? "font-semibold text-saffrondeep" : "font-medium text-muted-foreground")}
        >
          {label}
        </span>
      </Link>
    </li>
  );
}

export function MobileTabBar({ pathname, isLoggedIn, hidden, onHome, onProfile }: Props) {
  const onSearch = pathname === "/discover";
  return (
    <nav
      aria-label="Quick navigation"
      className={cn(
        "fixed inset-x-0 bottom-0 z-30 transition-transform duration-300 ease-[cubic-bezier(0.2,0.7,0.2,1)] sm:hidden",
        hidden ? "translate-y-full" : "translate-y-0",
      )}
    >
      <div className="rounded-t-[1.75rem] border-t border-border bg-card px-2 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] shadow-[0_-12px_32px_-16px_rgb(0_0_0/0.3)]">
        <ul className="grid grid-cols-5 items-center">
          <PageTab to="/" label="Home" icon={House} active={pathname === "/"} onClick={onHome} />
          <PageTab to="/about" label="About Us" icon={Info} active={pathname === "/about"} />

          {/* Search: the raised centre button */}
          <li className="relative h-14">
            <Link
              to="/discover"
              {...(onSearch ? { "aria-current": "page" as const } : {})}
              className="group absolute inset-x-0 bottom-0 flex h-14 flex-col items-center justify-end transition-transform active:scale-95"
            >
              <span
                className={cn(
                  "absolute -top-9 flex size-16 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-[0_12px_24px_-8px_color-mix(in_oklab,var(--saffron)_75%,transparent)] ring-[6px] ring-background transition-transform duration-300",
                  onSearch && "scale-105",
                )}
              >
                {onSearch ? (
                  <span
                    key={pathname}
                    aria-hidden="true"
                    className="animate-in zoom-in-75 fade-in absolute -inset-1.5 rounded-full border-2 border-primary/40 duration-300"
                  />
                ) : null}
                <Search className="size-7" strokeWidth={2.4} aria-hidden="true" />
              </span>
              <span
                className={cn(
                  "mb-[7px] text-xs transition-colors",
                  onSearch ? "font-semibold text-saffrondeep" : "font-medium text-muted-foreground",
                )}
              >
                Search
              </span>
            </Link>
          </li>

          <PageTab to="/pricing" label="Pricing" icon={Gift} active={pathname === "/pricing"} />

          <li>
            <button
              type="button"
              onClick={onProfile}
              aria-haspopup="dialog"
              className={cn(TAB, "cursor-pointer")}
            >
              <User className="relative size-6 text-muted-foreground" strokeWidth={2} aria-hidden="true" />
              <span className="relative font-medium text-muted-foreground">{isLoggedIn ? "Profile" : "Sign in"}</span>
            </button>
          </li>
        </ul>
      </div>
    </nav>
  );
}
