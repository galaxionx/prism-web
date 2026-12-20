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
      className="fixed inset-x-0 bottom-0 z-40 border-t border-white/[0.08] bg-[#050608]/92 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden"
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
              className={`group relative flex min-h-[52px] min-w-[44px] flex-1 flex-col items-center justify-center gap-1 py-1.5 text-[11px] font-medium transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                active ? "text-amber-400" : "text-slate-500 hover:text-slate-300"
              }`}
            >
              <span
                aria-hidden="true"
                className={`absolute top-0 h-0.5 w-8 rounded-full bg-amber-400 transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  active
                    ? "scale-x-100 opacity-100 shadow-[0_0_8px_rgba(251,191,36,0.55)]"
                    : "scale-x-0 opacity-0"
                }`}
              />
              <Icon
                className={`h-4 w-4 transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-active:scale-95 ${
                  active ? "text-amber-400" : "text-slate-500"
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
