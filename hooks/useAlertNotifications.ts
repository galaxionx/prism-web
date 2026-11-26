"use client";

import { useEffect, useRef, useState } from "react";
import { AlertData, FlareData } from "@/types";

export interface ActiveAlertToast {
  id: string;
  severity: "watch" | "warning" | "severe";
  title: string;
  message: string;
}

export function useAlertNotifications(
  alertData: AlertData | null,
  flare: FlareData | null
) {
  const [alertsEnabled, setAlertsEnabled] = useState(false);
  const [dismissedKey, setDismissedKey] = useState<string | null>(null);
  const lastNotifiedRef = useRef<string | null>(null);

  const fused = String(alertData?.storm_alert_fused || "LOW").toUpperCase();
  const flareProb = flare?.flare_probability ?? 0;
  const highTh = flare?.high_threshold ?? 0.555;

  const currentAlert: ActiveAlertToast | null = (() => {
    if (fused === "SEVERE" || flareProb >= highTh) {
      return {
        id: `severe-${fused}-${Math.round(flareProb * 100)}`,
        severity: "severe",
        title:
          fused === "SEVERE"
            ? "Severe Geomagnetic Storm Alert"
            : "High M/X Solar Flare Alert",
        message:
          fused === "SEVERE"
            ? "TCN forecast crossed severe Kp threshold. Check magnetosphere coupling."
            : `Calibrated 24h flare probability reached ${(flareProb * 100).toFixed(1)}%.`,
      };
    }
    if (fused === "WARNING") {
      return {
        id: `warning-${fused}`,
        severity: "warning",
        title: "Geomagnetic Storm Warning",
        message: "Sustained NOAA G1 to G2 storm conditions active across L1 window.",
      };
    }
    if (fused === "WATCH" || flareProb >= 0.25) {
      return {
        id: `watch-${fused}-${Math.round(flareProb * 100)}`,
        severity: "watch",
        title: fused === "WATCH" ? "Geomagnetic Storm Watch" : "Elevated Solar Flare Watch",
        message: "Enhanced space weather coupling or solar active region flux detected.",
      };
    }
    return null;
  })();

  const toggleAlerts = async () => {
    if (!alertsEnabled && typeof window !== "undefined" && "Notification" in window) {
      if (Notification.permission === "default") {
        try {
          await Notification.requestPermission();
        } catch {
          // Ignore browser permission rejection
        }
      }
    }
    setAlertsEnabled((v) => !v);
    setDismissedKey(null);
  };

  useEffect(() => {
    if (!alertsEnabled || !currentAlert) return;
    if (lastNotifiedRef.current === currentAlert.id) return;
    lastNotifiedRef.current = currentAlert.id;

    if (
      typeof window !== "undefined" &&
      "Notification" in window &&
      Notification.permission === "granted"
    ) {
      try {
        new Notification(`PRISM: ${currentAlert.title}`, {
          body: currentAlert.message,
        });
      } catch {
        // Ignore notification error in restricted contexts
      }
    }
  }, [alertsEnabled, currentAlert]);

  const visibleToast =
    currentAlert && dismissedKey !== currentAlert.id ? currentAlert : null;

  return {
    alertsEnabled,
    toggleAlerts,
    visibleToast,
    dismissToast: () => currentAlert && setDismissedKey(currentAlert.id),
  };
}
