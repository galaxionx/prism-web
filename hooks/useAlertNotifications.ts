"use client";

import { useEffect, useRef, useState } from "react";
import { AlertData, CmeForecastResponse, FlareData, SepData } from "@/types";

export interface ActiveAlertToast {
  id: string;
  severity: "watch" | "warning" | "severe";
  title: string;
  message: string;
}

export function useAlertNotifications(
  alertData: AlertData | null,
  flare: FlareData | null,
  sep: SepData | null = null,
  cme: CmeForecastResponse | null = null
) {
  const [alertsEnabled, setAlertsEnabled] = useState(false);
  const [dismissedKey, setDismissedKey] = useState<string | null>(null);
  const lastNotifiedRef = useRef<string | null>(null);

  const fused = String(alertData?.storm_alert_fused || "LOW").toUpperCase();
  const flareProb = flare?.flare_probability ?? 0;
  const xProb = flare?.x_prob_24h ?? 0;
  const highTh = flare?.high_threshold ?? 0.5;
  const sepLevel = String(sep?.alert_level || "LOW").toUpperCase();
  const sepScale = sep?.current_s_scale || sep?.predicted_s_scale_24h || "S0";
  const cmeLevel = String(cme?.alert_level || "LOW").toUpperCase();

  const currentAlert: ActiveAlertToast | null = (() => {
    if (
      fused === "SEVERE" ||
      flareProb >= highTh ||
      xProb >= 0.15 ||
      sepLevel === "SEVERE" ||
      cmeLevel === "SEVERE"
    ) {
      return {
        id: `severe-${fused}-${Math.round(flareProb * 100)}-${sepLevel}-${cmeLevel}`,
        severity: "severe",
        title:
          cmeLevel === "SEVERE" && fused !== "SEVERE"
            ? `Severe CME Arrival Alert (${cme?.max_predicted_g_scale || "G3"})`
            : sepLevel === "SEVERE" && fused !== "SEVERE"
            ? `Severe Radiation Storm (${sepScale})`
            : fused === "SEVERE"
            ? "Severe Geomagnetic Storm Alert"
            : "High M/X Solar Flare Alert",
        message:
          cmeLevel === "SEVERE" && fused !== "SEVERE"
            ? `CME v1.2 forecasts ${( (cme?.max_impact_probability ?? 0) * 100).toFixed(0)}% impact risk (Kp ${(cme?.max_predicted_kp_72h ?? 0).toFixed(1)}).`
            : sepLevel === "SEVERE" && fused !== "SEVERE"
            ? `>=10 MeV proton flux triggered ${sepScale} severe radiation posture.`
            : fused === "SEVERE"
            ? "Kp v2.1 crossed severe storm threshold. Check magnetosphere coupling."
            : `Flare v4.0.1 calibrated 24h M+ risk reached ${(flareProb * 100).toFixed(1)}% (X-Class ${(xProb * 100).toFixed(1)}%).`,
      };
    }
    if (fused === "WARNING" || sepLevel === "WARNING" || cmeLevel === "WARNING") {
      return {
        id: `warning-${fused}-${sepLevel}-${cmeLevel}`,
        severity: "warning",
        title:
          cmeLevel === "WARNING" && fused !== "WARNING"
            ? "Earth-Directed CME Warning"
            : sepLevel === "WARNING" && fused !== "WARNING"
            ? `Radiation Storm Warning (${sepScale})`
            : "Geomagnetic Storm Warning",
        message:
          cmeLevel === "WARNING" && fused !== "WARNING"
            ? `CME v1.2 tracking Earth-bound shock arrival within ${cme?.next_arrival_hours?.toFixed(1) ?? "72"}h.`
            : sepLevel === "WARNING" && fused !== "WARNING"
            ? "SEP v1.2 elevated >=10 MeV proton risk across +6h/+24h horizons."
            : "Sustained NOAA G1 to G2 storm conditions active across L1 window.",
      };
    }
    if (fused === "WATCH" || flareProb >= 0.25 || sepLevel === "WATCH" || cmeLevel === "WATCH") {
      return {
        id: `watch-${fused}-${Math.round(flareProb * 100)}-${sepLevel}-${cmeLevel}`,
        severity: "watch",
        title:
          fused === "WATCH"
            ? "Geomagnetic Storm Watch"
            : cmeLevel === "WATCH"
            ? "Earth-Directed CME Watch"
            : sepLevel === "WATCH"
            ? `Solar Proton Watch (${sepScale})`
            : "Elevated Solar Flare Watch",
        message: "Enhanced solar-wind coupling, West-limb connectivity, or Earth-directed CME flux detected.",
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
