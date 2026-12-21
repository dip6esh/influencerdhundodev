import { useEffect, useState } from "react";
import { trackPageView } from "@/lib/analytics-tracker";
import { getConsent, setConsent, OPEN_COOKIE_SETTINGS_EVENT } from "@/lib/consent";

export function CookieConsentBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    // Show the banner until the visitor has made a choice.
    if (getConsent() === null) setVisible(true);

    // Lets the footer "Cookie Settings" link re-open the banner at any time,
    // so consent can be withdrawn as easily as it was given.
    const reopen = () => setVisible(true);
    window.addEventListener(OPEN_COOKIE_SETTINGS_EVENT, reopen);
    return () => window.removeEventListener(OPEN_COOKIE_SETTINGS_EVENT, reopen);
  }, []);

  const handleChoice = (choice: "accepted" | "essential") => {
    setConsent(choice);
    setVisible(false);
    // Analytics started only now, so record the page the visitor is currently on.
    if (choice === "accepted") {
      trackPageView(window.location.pathname + window.location.search);
    }
  };

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-label="Cookie and privacy consent"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-white/10 bg-ink/95 text-white sm:backdrop-blur-md"
    >
      <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 px-4 py-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-6">
        <p className="min-w-0 max-w-xl text-xs leading-snug text-white/80 sm:text-sm">
          We use cookies to keep you signed in (essential) and, with your consent, to understand how
          the platform is used (analytics).{" "}
          <a
            href="https://www.guapd.com/privacy"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-saffron underline underline-offset-2 hover:text-saffron/80"
          >
            Privacy Policy
          </a>
        </p>

        {/* Accept and Decline are the same size and equally prominent. */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => handleChoice("accepted")}
            className="cursor-pointer rounded-full bg-primary px-5 py-1.5 text-sm font-semibold text-primary-foreground shadow-xs transition-opacity hover:opacity-90"
          >
            Accept all
          </button>
          <button
            type="button"
            onClick={() => handleChoice("essential")}
            className="cursor-pointer rounded-full bg-white px-5 py-1.5 text-sm font-semibold text-black shadow-xs transition-opacity hover:opacity-90"
          >
            Decline
          </button>
        </div>
      </div>
    </div>
  );
}
