"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, Home, Info, Orbit } from "lucide-react";

const NAV_TABS = [
  { href: "/", label: "Home", Icon: Home, exact: true },
  { href: "/dashboard", label: "Console", Icon: Activity, exact: false },
  { href: "/science", label: "3D Lab", Icon: Orbit, exact: false },
  { href: "/about", label: "About", Icon: Info, exact: false },
] as const;

export default function MobileBottomNav() {
  const pathname = usePathname();
  const [hiddenOverlayActive, setHiddenOverlayActive] = useState(false);

  useEffect(() => {
    if (typeof document === "undefined") return;

    const checkHidden = () => {
      const hasModal = Boolean(
        document.querySelector('[role="dialog"][aria-modal="true"]')
      );
      const isFullscreen = Boolean(document.fullscreenElement);
      setHiddenOverlayActive(hasModal || isFullscreen);
    };

    checkHidden();

    const observer = new MutationObserver(checkHidden);
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["aria-modal", "role"],
    });

    document.addEventListener("fullscreenchange", checkHidden);
    return () => {
      observer.disconnect();
      document.removeEventListener("fullscreenchange", checkHidden);
    };
  }, []);

  if (hiddenOverlayActive) return null;

  return (
    <nav
      aria-label="Mobile primary navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#05070B]/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden"
    >
      <div className="mx-auto flex max-w-md items-stretch justify-around px-2">
        {NAV_TABS.map(({ href, label, Icon, exact }) => {
          const active = exact
            ? pathname === href
            : pathname === href || pathname.startsWith(`${href}/`);

          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`relative flex min-h-[52px] min-w-[44px] flex-1 flex-col items-center justify-center gap-1 py-1.5 text-[11px] font-medium transition-colors ${
                active ? "text-amber-300" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 h-0.5 w-10 rounded-full bg-gradient-to-r from-amber-400 to-sky-400 shadow-[0_0_12px_rgba(251,191,36,0.75)]"
                />
              )}
              <Icon
                className={`h-4 w-4 ${
                  active ? "text-amber-300" : "text-slate-400"
                }`}
              />
              <span className="leading-none">{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
