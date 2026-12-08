import { useState, useEffect, useRef } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useAppState } from "@/lib/app-state";
import {
  Building2,
  User,
  LogOut,
  Compass,
  Menu,
  X,
  Gift,
  Mail,
  ChevronDown,
  House,
} from "lucide-react";
import { CameraSolidIcon, StoreSolidIcon } from "@/components/icons";
import { IndiaFlag } from "@/components/ui-kit";
import { useScrollFrame } from "@/components/motion";
import { openCookieSettings } from "@/lib/consent";

export function SiteHeader() {
  const navigate = useNavigate();
  const { business, signOutBusiness, myCreatorId, creators, signOutCreator } =
    useAppState();
  const myCreator = creators.find((c) => c.id === myCreatorId);
  const isLoggedIn = !!(business || myCreator);

  const handleCreatorSignOut = () => {
    signOutCreator();
    navigate({ to: "/creator/login" });
  };

  const handleBusinessSignOut = () => {
    signOutBusiness();
    navigate({ to: "/business/login" });
  };

  const [menuOpen, setMenuOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const loginRef = useRef<HTMLDivElement>(null);
  const loginTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Mouse: the menu opens on hover and closes a moment after the pointer leaves, so crossing the
  // small gap never makes it flicker. Touch and keyboard still use the button as a toggle.
  const openLoginMenu = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    if (loginTimer.current) clearTimeout(loginTimer.current);
    setLoginOpen(true);
  };
  const closeLoginMenu = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    if (loginTimer.current) clearTimeout(loginTimer.current);
    loginTimer.current = setTimeout(() => setLoginOpen(false), 160);
  };
  const headerRef = useRef<HTMLElement>(null);
  const lastY = useRef(0);
  const routerState = useRouterState();
  const isLandingPage = routerState.location.pathname === "/";

  // Close menu on route change / ESC
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Log in menu: closes on outside click, Esc and when you navigate
  useEffect(() => {
    if (!loginOpen) return;
    const onDown = (e: PointerEvent) => {
      if (loginRef.current && !loginRef.current.contains(e.target as Node)) setLoginOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLoginOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [loginOpen]);

  // Prevent body scroll when menu is open
  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  const closeMenu = () => setMenuOpen(false);

  // Header glides away while reading downward and returns the moment you scroll up.
  useScrollFrame((y) => {
    const el = headerRef.current;
    if (!el) return;
    el.dataset.scrolled = y > 12 ? "true" : "false";
    const dy = y - lastY.current;
    const pinned =
      y < 240 || dy < -4 || document.body.style.overflow === "hidden" || el.contains(document.activeElement);
    if (pinned) el.dataset.hidden = "false";
    else if (dy > 6) el.dataset.hidden = "true";
    if (Math.abs(dy) > 3) lastY.current = y;
  });

  const handleLogoClick = (e: React.MouseEvent) => {
    closeMenu();
    if (isLandingPage || window.location.pathname === "/") {
      e.preventDefault();
      if (window.__lenis) window.__lenis.scrollTo(0);
      else window.scrollTo({ top: 0, behavior: "smooth" });
      if (window.location.hash) {
        window.history.pushState(null, "", "/");
      }
    }
  };

  return (
    <>
      <header
        ref={headerRef}
        data-scrolled="false"
        data-hidden="false"
        className="vt-header group/header sticky top-0 z-30 pt-5 transition-transform duration-500 ease-[cubic-bezier(0.2,0.7,0.2,1)] data-[hidden=true]:-translate-y-[130%]"
      >
        <div className="page-container">
        <div className="flex h-16 items-center justify-between rounded-full bg-card px-4 shadow-card ring-1 ring-border transition-shadow duration-300 group-data-[scrolled=true]/header:shadow-pop sm:px-6">
          <div className="flex items-center gap-3">
            {/* LOGO */}
            <Link to="/" className="flex items-center gap-2" onClick={handleLogoClick}>
              <img
                src="/logo.png"
                alt="Influencer Dhundo logo"
                className="size-9 rounded-full"
              />
              <span className="font-display text-xl font-semibold tracking-tight whitespace-nowrap">
                Influencer <span className="text-saffron">Dhundo</span>
              </span>
            </Link>
          </div>

          {/* RIGHT ACTIONS — desktop */}
          <div className="hidden sm:flex items-center gap-2 sm:gap-3">
            {/* Logged in as Business */}
            {business ? (
              <div className="flex items-center gap-2">
                <Link
                  to="/business/complete-profile"
                  title="View or edit your business details"
                  className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3.5 py-1.5 text-sm font-semibold text-foreground transition-colors hover:bg-secondary/70"
                >
                  <StoreSolidIcon className="size-3.5" />
                  <span className="max-w-[120px] truncate sm:max-w-[160px]">
                    {business.businessName}
                  </span>
                </Link>
                <button
                  onClick={handleBusinessSignOut}
                  title="Sign out of business account"
                  className="inline-flex items-center gap-1.5 rounded-full bg-card px-3 py-1.5 text-sm font-medium text-muted-foreground ring-1 ring-border transition-colors hover:bg-secondary hover:text-foreground"
                >
                  <LogOut className="size-3.5" />
                  <span className="hidden sm:inline">Sign out</span>
                </button>
              </div>
            ) : null}

            {/* Logged in as Creator */}
            {!business && myCreator ? (
              <div className="flex items-center gap-2">
                <Link
                  to="/creator/dashboard"
                  className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3.5 py-1.5 text-sm font-semibold text-foreground transition-colors hover:bg-secondary/70"
                >
                  <CameraSolidIcon className="size-3.5" />
                  <span className="max-w-[120px] truncate sm:max-w-[160px]">
                    {(myCreator.displayName || myCreator.name || "Creator").split(" ")[0]}
                  </span>
                </Link>
                <button
                  onClick={handleCreatorSignOut}
                  title="Sign out of creator profile"
                  className="inline-flex items-center gap-1.5 rounded-full bg-card px-3 py-1.5 text-sm font-medium text-muted-foreground ring-1 ring-border transition-colors hover:bg-secondary hover:text-foreground"
                >
                  <LogOut className="size-3.5" />
                  <span className="hidden sm:inline">Sign out</span>
                </button>
              </div>
            ) : null}

            {/* Not logged in: one plain Log in button, the two logins open under it */}
            {!business && !myCreator ? (
              <div
                ref={loginRef}
                className="relative"
                onPointerEnter={openLoginMenu}
                onPointerLeave={closeLoginMenu}
              >
                <button
                  type="button"
                  aria-haspopup="menu"
                  aria-expanded={loginOpen}
                  onClick={(e) =>
                    // Mouse click while hover already opened it: keep it open. Keyboard / touch: toggle.
                    setLoginOpen((o) => (e.detail > 0 && window.matchMedia("(hover: hover)").matches ? true : !o))
                  }
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-2 text-base font-semibold text-foreground transition-colors hover:text-foreground/70 focus-visible:ring-2 focus-visible:ring-foreground/30 focus-visible:outline-none"
                >
                  Log in
                  <ChevronDown
                    className={`size-4 text-foreground/60 transition-transform duration-300 ${loginOpen ? "rotate-180" : ""}`}
                  />
                </button>

                {/* Always mounted so it can fade and glide both ways. The top padding bridges the gap
                    to the button, so the pointer never leaves the hover area on the way down. */}
                <div
                  role="menu"
                  data-open={loginOpen}
                  className="invisible absolute top-full right-0 z-40 w-64 translate-y-1 pt-3 opacity-0 transition-[opacity,transform,visibility] duration-200 ease-out data-[open=true]:visible data-[open=true]:translate-y-0 data-[open=true]:opacity-100"
                >
                  <div className="rounded-2xl bg-card p-2 shadow-pop ring-1 ring-border">
                    <p className="px-3 pt-2 pb-2 text-base font-medium text-muted-foreground">Log in as</p>
                    <Link
                      to="/business/login"
                      role="menuitem"
                      aria-label="Log in as a business"
                      onClick={() => setLoginOpen(false)}
                      className="flex items-center gap-3.5 rounded-xl px-3 py-3 font-display text-lg font-semibold transition-colors hover:bg-secondary"
                    >
                      <span className="flex size-10 items-center justify-center rounded-full bg-secondary">
                        <StoreSolidIcon className="size-[1.15rem]" />
                      </span>
                      Business
                    </Link>
                    <Link
                      to="/creator/login"
                      role="menuitem"
                      aria-label="Log in as a creator"
                      onClick={() => setLoginOpen(false)}
                      className="flex items-center gap-3.5 rounded-xl px-3 py-3 font-display text-lg font-semibold transition-colors hover:bg-secondary"
                    >
                      <span className="flex size-10 items-center justify-center rounded-full bg-secondary">
                        <CameraSolidIcon className="size-[1.15rem]" />
                      </span>
                      Creator
                    </Link>
                  </div>
                </div>
              </div>
            ) : null}
          </div>

          {/* MOBILE: hamburger / close icon */}
          <button
            className="sm:hidden inline-flex size-11 items-center justify-center rounded-full bg-card ring-1 ring-input transition-colors hover:bg-secondary"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            {menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
        </div>
      </header>

      {/* ── MOBILE SLIDE-OUT DRAWER ── */}
      {/* Backdrop */}
      <div
        className={`fixed inset-0 z-40 bg-black/60 transition-opacity duration-300 sm:hidden ${
          menuOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
        onClick={closeMenu}
        aria-hidden="true"
      />

      {/* Drawer panel */}
      <aside
        className={`fixed top-0 right-0 z-50 h-full w-72 max-w-[85vw] bg-background border-l border-border shadow-pop flex flex-col transition-transform duration-300 ease-in-out sm:hidden ${
          menuOpen ? "translate-x-0" : "translate-x-full"
        }`}
        aria-label="Mobile navigation"
      >
        {/* Drawer header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <Link
            to="/"
            onClick={handleLogoClick}
            className="flex items-center gap-2"
          >
            <img
              src="/logo.png"
              alt="Influencer Dhundo logo"
              className="size-7 rounded-full"
            />
            <span className="font-display text-lg font-semibold tracking-tight">
              Influencer <span className="text-saffron">Dhundo</span>
            </span>
          </Link>
          <button
            onClick={closeMenu}
            className="size-11 inline-flex items-center justify-center rounded-lg hover:bg-secondary transition-colors"
            aria-label="Close menu"
          >
            <X className="size-4 text-muted-foreground" />
          </button>
        </div>

        {/* Drawer body */}
        <nav className="flex flex-col gap-3 p-5 flex-1 overflow-y-auto">
          {/* Find creators link */}
          <Link
            to="/discover"
            onClick={closeMenu}
            className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
          >
            <Compass className="size-4 shrink-0" />
            Find Creators
          </Link>

          <Link
            to="/pricing"
            onClick={closeMenu}
            className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
          >
            <Gift className="size-4 text-saffrondeep shrink-0" />
            Pricing &amp; Free Trial
          </Link>

          <div className="h-px bg-border my-1" />

          {/* ── Logged in as Business ── */}
          {business ? (
            <>
              <Link
                to="/business/complete-profile"
                onClick={closeMenu}
                className="flex items-center gap-2 rounded-xl bg-secondary px-4 py-3 text-foreground transition-colors hover:bg-secondary/70"
              >
                <Building2 className="size-4 shrink-0" />
                <span className="text-sm font-semibold truncate">
                  {business.businessName}
                </span>
                <span className="ml-auto text-xs text-muted-foreground">Edit →</span>
              </Link>
              <button
                onClick={() => {
                  handleBusinessSignOut();
                  closeMenu();
                }}
                className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
              >
                <LogOut className="size-4 shrink-0" />
                Sign Out
              </button>
            </>
          ) : null}

          {/* ── Logged in as Creator ── */}
          {!business && myCreator ? (
            <>
              <Link
                to="/creator/dashboard"
                onClick={closeMenu}
                className="flex items-center gap-2 rounded-xl bg-secondary px-4 py-3"
              >
                <User className="size-4 text-saffrondeep shrink-0" />
                <span className="text-sm font-semibold text-saffrondeep truncate">
                  {(myCreator.displayName || myCreator.name || "Creator").split(" ")[0]}
                </span>
                <span className="ml-auto text-xs text-muted-foreground">Dashboard →</span>
              </Link>
              <button
                onClick={() => {
                  handleCreatorSignOut();
                  closeMenu();
                }}
                className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
              >
                <LogOut className="size-4 shrink-0" />
                Sign Out
              </button>
            </>
          ) : null}

          {/* ── Not logged in ── */}
          {!business && !myCreator ? (
            <div className="flex flex-col gap-3">
              <p className="text-xs font-medium text-muted-foreground px-1">
                Sign in / Sign up
              </p>

              <Link
                to="/business/login"
                onClick={closeMenu}
                className="flex items-center gap-3 rounded-full bg-card ring-1 ring-input px-5 py-3 text-sm font-semibold hover:bg-secondary transition-colors"
              >
                <StoreSolidIcon className="size-4 shrink-0" />
                Business Login
              </Link>

              <Link
                to="/business/signup"
                onClick={closeMenu}
                className="flex items-center gap-3 rounded-full bg-card ring-1 ring-input px-5 py-3 text-sm font-semibold hover:bg-secondary transition-colors"
              >
                <StoreSolidIcon className="size-4 shrink-0" />
                Business Sign Up
              </Link>

              <div className="h-px bg-border my-1" />

              <Link
                to="/creator/login"
                onClick={closeMenu}
                className="flex items-center gap-3 rounded-full bg-foreground px-5 py-3 text-sm font-semibold text-background hover:bg-foreground/85 transition-colors"
              >
                <CameraSolidIcon className="size-4 text-saffron shrink-0" />
                Creator Login
              </Link>

              <Link
                to="/creator/register"
                onClick={closeMenu}
                className="flex items-center gap-3 rounded-full bg-foreground px-5 py-3 text-sm font-semibold text-background hover:bg-foreground/85 transition-colors"
              >
                <CameraSolidIcon className="size-4 text-saffron shrink-0" />
                Creator Sign Up
              </Link>
            </div>
          ) : null}
        </nav>

        {/* Drawer footer */}
        <div className="px-5 py-4 border-t border-border text-xs text-muted-foreground">
          Influencer Dhundo — a directory, not an agency.
        </div>
      </aside>

      {/* ── MOBILE TAB BAR (home page, phones only): the app-style way around ── */}
      {isLandingPage ? (
        <nav
          aria-label="Quick navigation"
          className={`fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 sm:hidden transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.2,0.7,0.2,1)] ${
            menuOpen ? "pointer-events-none translate-y-6 opacity-0" : "translate-y-0 opacity-100"
          }`}
        >
          <ul className="grid h-16 grid-cols-4 items-center rounded-full bg-card/90 px-2 shadow-pop ring-1 ring-border backdrop-blur-xl">
            <li>
              <Link
                to="/"
                onClick={handleLogoClick}
                aria-current="page"
                className="flex flex-col items-center gap-0.5 py-1.5 text-[11px] font-semibold text-foreground active:scale-90 transition-transform"
              >
                <span className="flex h-8 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <House className="size-5" />
                </span>
                Home
              </Link>
            </li>
            <li>
              <Link
                to="/discover"
                className="flex flex-col items-center gap-0.5 py-1.5 text-[11px] font-medium text-muted-foreground active:scale-90 transition-transform"
              >
                <span className="flex h-8 w-14 items-center justify-center">
                  <Compass className="size-5" />
                </span>
                Find
              </Link>
            </li>
            <li>
              <Link
                to="/pricing"
                className="flex flex-col items-center gap-0.5 py-1.5 text-[11px] font-medium text-muted-foreground active:scale-90 transition-transform"
              >
                <span className="flex h-8 w-14 items-center justify-center">
                  <Gift className="size-5" />
                </span>
                Pricing
              </Link>
            </li>
            <li>
              <button
                type="button"
                onClick={() => setMenuOpen(true)}
                className="mx-auto flex w-full cursor-pointer flex-col items-center gap-0.5 py-1.5 text-[11px] font-medium text-muted-foreground active:scale-90 transition-transform"
              >
                <span className="flex h-8 w-14 items-center justify-center">
                  <User className="size-5" />
                </span>
                {isLoggedIn ? "Account" : "Sign in"}
              </button>
            </li>
          </ul>
        </nav>
      ) : null}
    </>
  );
}

export function SiteFooter() {
  const routerState = useRouterState();
  const { myCreator } = useAppState();
  const isLandingPage = routerState.location.pathname === "/";

  const handleLogoClick = (e: React.MouseEvent) => {
    if (isLandingPage || window.location.pathname === "/") {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: "smooth" });
      if (window.location.hash) {
        window.history.pushState(null, "", "/");
      }
    }
  };

  return (
    <footer
      className={`rounded-t-[2rem] bg-foreground text-background md:rounded-t-[3rem] ${
        isLandingPage ? "pb-[calc(5.5rem+env(safe-area-inset-bottom))] sm:pb-0" : ""
      }`}
    >
      <div className="page-container py-16 md:py-24">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-2 sm:gap-12 lg:grid-cols-5 lg:gap-12">
          {/* Brand & Description */}
          <div className="col-span-2 space-y-5">
            <Link to="/" className="inline-flex items-center gap-3.5" onClick={handleLogoClick}>
              <img
                src="/logo.png"
                alt="Influencer Dhundo logo"
                className="size-10 rounded-full ring-1 ring-background/25 md:size-12"
              />
              <span className="font-display text-xl font-semibold tracking-tight text-background md:text-2xl">
                Influencer <span className="text-saffron">Dhundo</span>
              </span>
            </Link>
            <p className="text-base leading-relaxed text-background/70 max-w-[30ch]">
              Local creators. Direct contact. 0% commission.
            </p>
            <div className="pt-1">
              <a
                href="mailto:influencerdhundo@gmail.com"
                className="inline-flex items-center gap-2 text-sm font-medium text-background/70 md:text-base transition-colors hover:text-background"
              >
                <Mail className="size-4 text-background/70" />
                <span>influencerdhundo@gmail.com</span>
              </a>
            </div>
          </div>

          {/* Creators */}
          <div className="space-y-5">
            <p className="font-display text-base font-semibold text-background md:text-lg">
              For Creators
            </p>
            <ul className="space-y-3 text-sm md:text-base">
              {myCreator ? (
                <>
                  <li>
                    <Link to="/creator/dashboard" className="text-background hover:text-saffron transition-colors font-medium">
                      Creator Dashboard
                    </Link>
                  </li>
                  <li>
                    <Link to="/creator/register" className="text-background/70 transition-colors hover:text-background">
                      Edit Profile
                    </Link>
                  </li>
                  <li>
                    <Link to="/creator/plans" className="text-background/70 transition-colors hover:text-background">
                      Subscription Plans
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/creators/$creatorId"
                      params={{ creatorId: myCreator.id }}
                      className="text-background/70 transition-colors hover:text-background"
                    >
                      View Public Profile
                    </Link>
                  </li>
                </>
              ) : (
                <>
                  <li>
                    <Link to="/creator/register" className="text-background/70 transition-colors hover:text-background">
                      Join as Creator
                    </Link>
                  </li>
                  <li>
                    <Link to="/creator/login" className="text-background/70 transition-colors hover:text-background">
                      Creator Login
                    </Link>
                  </li>
                  <li>
                    <Link to="/pricing" className="text-background/70 transition-colors hover:text-background">
                      Pricing &amp; 3-Day Trial
                    </Link>
                  </li>
                  <li>
                    <Link to="/creator/dashboard" className="text-background/70 transition-colors hover:text-background">
                      Creator Dashboard
                    </Link>
                  </li>
                </>
              )}
            </ul>
          </div>

          {/* Businesses */}
          <div className="space-y-5">
            <p className="font-display text-base font-semibold text-background md:text-lg">
              For Businesses
            </p>
            <ul className="space-y-3 text-sm md:text-base">
              <li>
                <Link to="/discover" className="text-background/70 transition-colors hover:text-background">
                  Find Creators
                </Link>
              </li>
              <li>
                <Link to="/business/signup" className="text-background/70 transition-colors hover:text-background">
                  Business Sign Up
                </Link>
              </li>
              <li>
                <Link to="/business/login" className="text-background/70 transition-colors hover:text-background">
                  Business Login
                </Link>
              </li>
            </ul>
          </div>

          {/* Legal & Trust */}
          <div className="col-span-2 space-y-5 sm:col-span-1">
            <p className="font-display text-base font-semibold text-background md:text-lg">
              Company &amp; Legal
            </p>
            <ul className="space-y-3 text-sm md:text-base">
              <li>
                <Link to="/about" className="text-background/70 transition-colors hover:text-background">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/privacy" className="text-background/70 transition-colors hover:text-background">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={openCookieSettings}
                  className="cursor-pointer text-left text-background/70 transition-colors hover:text-background"
                >
                  Cookie Settings
                </button>
              </li>
              <li>
                <Link to="/terms" className="text-background/70 transition-colors hover:text-background">
                  Terms &amp; Conditions
                </Link>
              </li>
              <li>
                <Link to="/refund-policy" className="text-background/70 transition-colors hover:text-background">
                  Refund &amp; Cancellation
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-16 flex flex-col items-center justify-between gap-3 border-t border-background/15 pt-8 text-xs text-background/60 md:mt-24 md:text-sm sm:flex-row">
          <p className="flex items-center gap-1.5">
            <span>© {new Date().getFullYear()} Influencer Dhundo. All rights reserved.</span>
            <span>•</span>
            <span className="inline-flex items-center gap-1">
              Made in India <IndiaFlag className="w-3.5 h-2.5 rounded-[2px]" />
            </span>
          </p>
          <p className="text-center sm:text-right">
            Influencer Dhundo is a discovery directory, not an agency.
          </p>
        </div>
      </div>
    </footer>
  );
}
