import { Link } from "@tanstack/react-router";
import { IndianRupee, Info, Search, User, type LucideIcon } from "lucide-react";
import { HomeOutlineIcon } from "@/components/tab-icons";
import { cn } from "@/lib/utils";

/*
 * The phone tab bar: five places, icons only, Search in the middle.
 *
 * Simple line icons (a plain house, an info mark, a rupee, a person), so each reads at a glance. The page
 * you are on is a solid brand-orange circle with a black icon (it grows in when you arrive); every other
 * icon is quiet grey and flashes a soft orange circle while it is pressed. Search is the main action: a raised
 * orange button in a notch above the bar, with a ring and a dot under it when you are on it.
 * Brand colours only. Each icon has a hidden text label for screen readers.
 */

type Props = {
  pathname: string;
  isLoggedIn: boolean;
  /** Slide the bar away (while the side menu is open). */
  hidden: boolean;
  onHome: (e: React.MouseEvent) => void;
  onProfile: () => void;
};

type IconProps = { className?: string; strokeWidth?: number };

// No grey flash from the browser: the orange circle below is the pressed state.
const TAP = "[-webkit-tap-highlight-color:transparent]";
const TAB = `relative flex size-12 items-center justify-center rounded-full transition-[transform,background-color] duration-200 active:scale-90 active:bg-primary/25 ${TAP}`;

function PageTab({
  to,
  label,
  icon: Icon,
  active,
  onClick,
}: {
  to: "/" | "/about" | "/pricing";
  label: string;
  icon: (props: IconProps) => React.ReactNode;
  active: boolean;
  onClick?: (e: React.MouseEvent) => void;
}) {
  return (
    <li className="flex justify-center">
      <Link
        to={to}
        {...(onClick ? { onClick } : {})}
        {...(active ? { "aria-current": "page" as const } : {})}
        className={TAB}
      >
        {active ? (
          <span
            aria-hidden="true"
            className="animate-in zoom-in-75 fade-in absolute inset-0 rounded-full bg-primary duration-300"
          />
        ) : null}
        <Icon
          className={cn("relative size-6 transition-colors", active ? "text-primary-foreground" : "text-muted-foreground")}
          strokeWidth={active ? 2.25 : 2}
        />
        <span className="sr-only">{label}</span>
      </Link>
    </li>
  );
}

const lucide =
  (Icon: LucideIcon) =>
  ({ className, strokeWidth }: IconProps) => (
    <Icon {...(className ? { className } : {})} {...(strokeWidth ? { strokeWidth } : {})} aria-hidden="true" />
  );
const HomeIcon = ({ className, strokeWidth }: IconProps) => (
  <HomeOutlineIcon {...(className ? { className } : {})} {...(strokeWidth ? { strokeWidth } : {})} />
);
const AboutIcon = lucide(Info);
const PricingIcon = lucide(IndianRupee);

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
      <div className="rounded-t-[1.5rem] border-t border-border bg-card px-3 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] shadow-[0_-12px_32px_-16px_rgb(0_0_0/0.3)]">
        <ul className="grid grid-cols-5 items-center">
          <PageTab to="/" label="Home" icon={HomeIcon} active={pathname === "/"} onClick={onHome} />
          <PageTab to="/about" label="About Us" icon={AboutIcon} active={pathname === "/about"} />

          {/* Search: the raised centre button */}
          <li className="relative flex h-12 justify-center">
            <Link
              to="/discover"
              {...(onSearch ? { "aria-current": "page" as const } : {})}
              className={cn(
                "absolute -top-5 flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-[0_10px_20px_-8px_color-mix(in_oklab,var(--saffron)_75%,transparent)] ring-[5px] ring-background transition-[transform,background-color] duration-300 active:scale-95 active:bg-saffronhover",
                TAP,
                onSearch && "scale-105",
              )}
            >
              {onSearch ? (
                <span
                  aria-hidden="true"
                  className="animate-in zoom-in-75 fade-in absolute -inset-1.5 rounded-full border-2 border-primary/40 duration-300"
                />
              ) : null}
              <Search className="size-6" strokeWidth={2.4} aria-hidden="true" />
              <span className="sr-only">Search</span>
            </Link>
            {onSearch ? (
              <span aria-hidden="true" className="absolute bottom-0.5 size-1.5 rounded-full bg-primary" />
            ) : null}
          </li>

          <PageTab to="/pricing" label="Pricing" icon={PricingIcon} active={pathname === "/pricing"} />

          <li className="flex justify-center">
            <button type="button" onClick={onProfile} aria-haspopup="dialog" className={cn(TAB, "cursor-pointer")}>
              <User className="relative size-6 text-muted-foreground" strokeWidth={2} aria-hidden="true" />
              <span className="sr-only">{isLoggedIn ? "Profile" : "Sign in"}</span>
            </button>
          </li>
        </ul>
      </div>
    </nav>
  );
}
