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
} from "lucide-react";
import { CameraSolidIcon, StoreSolidIcon } from "@/components/icons";
import { IndiaFlag } from "@/components/ui-kit";
import { MobileTabBar } from "@/components/mobile-tab-bar";
import { prefersReducedMotion, useScrollFrame } from "@/components/motion";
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
  const routerState = useRouterState();
  const isLandingPage = routerState.location.pathname === "/";
  // Phones get the app-style chrome (see-through top bar) on the pages that have a phone design, and the
  // tab bar on those plus Pricing, so every tab leads to a page that still shows where you are.
  const pathname = routerState.location.pathname;
  const hasAppChrome = pathname === "/" || pathname === "/discover" || pathname === "/about";
  const hasTabBar = hasAppChrome || pathname === "/pricing";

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

  // The header always stays put. Scrolling gives it its shadow and, on wide screens, makes the bar
  // stretch, pinch in the middle and break into two pills (logo | log in) like a drop of liquid;
  // scroll back up and the two halves flow together again. The scroll position only sets a target:
  // a soft spring moves the real progress towards it, so the motion is always smooth and
  // reversible, however fast or jumpy the scrolling is.
  const splitRef = useRef<HTMLDivElement>(null);
  const splitTarget = useRef<(t: number) => void>(() => {});

  useEffect(() => {
    const el = splitRef.current;
    if (!el) return;
    const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
    const smooth = (a: number, b: number, p: number) => {
      const t = clamp01((p - a) / (b - a));
      return t * t * (3 - 2 * t);
    };
    // Slow stretch first (the neck forms), then the pull-back speeds up and eases out.
    const retract = (p: number) => 0.3 * smooth(0, 0.55, p) + 0.7 * smooth(0.38, 1, p);

    let p = 0;
    let v = 0;
    let target = 0;
    let raf = 0;
    let last = 0;
    let first = true;
    const apply = () => el.style.setProperty("--hq", retract(clamp01(p)).toFixed(4));

    const step = (now: number) => {
      const dt = Math.min(0.032, (now - last) / 1000 || 0.016);
      last = now;
      // Critically-damped-ish spring: soft start, soft landing.
      v += (130 * (target - p) - 20 * v) * dt;
      p += v * dt;
      apply();
      if (Math.abs(target - p) < 0.0008 && Math.abs(v) < 0.002) {
        p = target;
        v = 0;
        apply();
        raf = 0;
        return;
      }
      raf = requestAnimationFrame(step);
    };

    splitTarget.current = (t: number) => {
      target = t;
      if (first || prefersReducedMotion()) {
        // First frame (page opened part-way down) or reduced motion: no animation, just the state.
        first = false;
        p = target = prefersReducedMotion() ? Math.round(t) : t;
        v = 0;
        apply();
        return;
      }
      if (!raf) {
        last = performance.now();
        raf = requestAnimationFrame(step);
      }
    };
    return () => {
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  useScrollFrame((y, vh) => {
    const el = headerRef.current;
    if (!el) return;
    el.dataset["scrolled"] = y > 12 ? "true" : "false";
    // Home page: the bar stays whole while the hero art is still on screen. It starts to stretch
    // once you are about halfway through the first screen and has finished breaking before the next
    // section arrives, so the split plays as part of the hero's exit. Other pages have no hero, so
    // they keep the short, immediate break.
    const start = isLandingPage ? vh * 0.45 : 24;
    const span = isLandingPage ? vh * 0.4 : 176;
    el.dataset["split"] = y > start ? "true" : "false";
    splitTarget.current(Math.min(1, Math.max(0, (y - start) / span)));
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
        data-split="false"
        data-hidden="false"
        className={`vt-header group/header sticky top-0 z-30 pt-5 ${
          hasAppChrome
            ? "max-sm:pt-2 max-sm:data-[scrolled=true]:bg-background/95"
            : ""
        }`}
      >
        <div className="page-container">
        {/* Turns the shapes below into one liquid: they blur into each other, then snap back to crisp
            edges, which gives the smooth neck when the bar breaks (see .hsplit-bg in styles.css) */}
        <svg width="0" height="0" aria-hidden="true" focusable="false" className="pointer-events-none absolute">
          <defs>
            <filter id="hs-goo" x="-10%" y="-60%" width="120%" height="220%" colorInterpolationFilters="sRGB">
              <feGaussianBlur in="SourceGraphic" stdDeviation="9" result="blur" />
              <feColorMatrix
                in="blur"
                mode="matrix"
                values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -9"
                result="goo"
              />
              {/* Same finish as the "How it works" pill (ring-1 ring-border + shadow-card), drawn
                  on the merged silhouette so it follows the break: a 1px ring, a 0 1px 2px
                  shadow, and a 0 6px 20px -8px shadow (shrink, blur, drop). #e5e3de is --border. */}
              <feMorphology in="goo" operator="dilate" radius="1" result="grown" />
              <feFlood floodColor="#e5e3de" result="ringColor" />
              <feComposite in="ringColor" in2="grown" operator="in" result="ring" />
              <feGaussianBlur in="goo" stdDeviation="1" result="tightBlur" />
              <feOffset in="tightBlur" dy="1" result="tightOff" />
              <feFlood floodColor="#000" floodOpacity="0.05" result="tightColor" />
              <feComposite in="tightColor" in2="tightOff" operator="in" result="tightShadow" />
              <feMorphology in="goo" operator="erode" radius="8" result="shrunk" />
              <feGaussianBlur in="shrunk" stdDeviation="10" result="softBlur" />
              <feOffset in="softBlur" dy="6" result="softOff" />
              <feFlood floodColor="#000" floodOpacity="0.12" result="softColor" />
              <feComposite in="softColor" in2="softOff" operator="in" result="softShadow" />
              <feMerge>
                <feMergeNode in="softShadow" />
                <feMergeNode in="tightShadow" />
                <feMergeNode in="ring" />
                <feMergeNode in="goo" />
              </feMerge>
            </filter>
          </defs>
        </svg>
        <div ref={splitRef} className="hsplit" data-landing={hasAppChrome ? "true" : undefined}>
          <div className="hsplit-bg" aria-hidden="true">
            <span className="hs-pill hs-pill-l" />
            <span className="hs-mid">
              <span className="hs-tongue hs-tongue-l" />
              <span className="hs-tongue hs-tongue-r" />
            </span>
            <span className="hs-pill hs-pill-r" />
          </div>
          <div className="hsplit-part hsplit-l">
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
          </div>

          <div className="hsplit-part hsplit-r">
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

      {/* ── MOBILE TAB BAR (phones only): five places, Search in the middle, the current page highlighted ── */}
      {hasTabBar ? (
        <MobileTabBar
          pathname={pathname}
          isLoggedIn={isLoggedIn}
          hidden={menuOpen}
          onHome={handleLogoClick}
          onProfile={() => setMenuOpen(true)}
        />
      ) : null}
    </>
  );
}

export function SiteFooter() {
  const routerState = useRouterState();
  const { myCreator } = useAppState();
  const isLandingPage = routerState.location.pathname === "/";
  const footerPath = routerState.location.pathname;
  const hasTabBar =
    footerPath === "/" || footerPath === "/discover" || footerPath === "/about" || footerPath === "/pricing";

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
        hasTabBar ? "pb-[calc(5.5rem+env(safe-area-inset-bottom))] sm:pb-0" : ""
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
