"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import {
  AlertData,
  TelemetryData,
  HistoryPoint,
  ForecastData,
  FlareData,
  SystemStatus,
  PollIntervalSec,
  ScenarioMode,
} from "@/types";

export const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE || "http://localhost:8000";

function buildScenarioData(mode: Exclude<ScenarioMode, "live">): {
  alertData: AlertData;
  telemetry: TelemetryData;
  history: HistoryPoint[];
  forecast: ForecastData;
  flare: FlareData;
} {
  const now = Date.now();
  const isSevere = mode === "severe";

  const history: HistoryPoint[] = Array.from({ length: 24 }, (_, idx) => {
    const t = new Date(now - (23 - idx) * 3600_000).toISOString();
    const wave = Math.sin(idx * 0.45);
    const ramp = idx > 14 ? (idx - 14) / 9 : 0;

    if (isSevere) {
      return {
        time_iso: t,
        flow_speed: Number((480 + ramp * 290 + wave * 24).toFixed(1)),
        bz_gse: Number((1.2 - ramp * 18.5 + wave * 1.9).toFixed(2)),
        bt: Number((8.4 + ramp * 16.2 + Math.abs(wave) * 1.8).toFixed(2)),
        p_dyn: Number((2.1 + ramp * 9.4 + Math.abs(wave) * 0.9).toFixed(2)),
      };
    }

    return {
      time_iso: t,
      flow_speed: Number((410 + ramp * 145 + wave * 18).toFixed(1)),
      bz_gse: Number((0.6 - ramp * 8.2 + wave * 1.4).toFixed(2)),
      bt: Number((6.2 + ramp * 6.5 + Math.abs(wave) * 1.1).toFixed(2)),
      p_dyn: Number((1.5 + ramp * 2.8 + Math.abs(wave) * 0.4).toFixed(2)),
    };
  });

  const latest = history[history.length - 1];

  if (isSevere) {
    return {
      alertData: {
        time: latest.time_iso,
        storm_alert_fused: "SEVERE",
        alert_lead_category_3h: "SHORT_LEAD",
        lead_category_6h: "MEDIUM_LEAD",
      },
      telemetry: {
        time: latest.time_iso,
        flow_speed: latest.flow_speed,
        bz_gse: latest.bz_gse,
        p_dyn: latest.p_dyn,
        bt: latest.bt,
      },
      history,
      forecast: { kp_3h: 7.4, kp_6h: 8.2 },
      flare: {
        timestamp: latest.time_iso,
        flare_probability: 0.784,
        cnn_vision_probability: 0.692,
        risk_level: "HIGH (X-Class Potential)",
        high_threshold: 0.555,
        mx_flares_24h: 3,
        mx_flares_72h: 7,
        bz_p995: 0.91,
        pil_shear_max: 0.96,
        goes_feed_status: "OK",
        model_version: "v2.5-hybrid-calibrated",
      },
    };
  }

  return {
    alertData: {
      time: latest.time_iso,
      storm_alert_fused: "WATCH",
      alert_lead_category_3h: "MEDIUM_LEAD",
      lead_category_6h: "SHORT_LEAD",
    },
    telemetry: {
      time: latest.time_iso,
      flow_speed: latest.flow_speed,
      bz_gse: latest.bz_gse,
      p_dyn: latest.p_dyn,
      bt: latest.bt,
    },
    history,
    forecast: { kp_3h: 5.1, kp_6h: 5.8 },
    flare: {
      timestamp: latest.time_iso,
      flare_probability: 0.428,
      cnn_vision_probability: 0.365,
      risk_level: "ELEVATED (M-Class Watch)",
      high_threshold: 0.555,
      mx_flares_24h: 1,
      mx_flares_72h: 3,
      bz_p995: 0.76,
      pil_shear_max: 0.84,
      goes_feed_status: "OK",
      model_version: "v2.5-hybrid-calibrated",
    },
  };
}

export function useSpaceWeatherData() {
  const [alertData, setAlertData] = useState<AlertData | null>(null);
  const [telemetry, setTelemetry] = useState<TelemetryData | null>(null);
  const [history, setHistory] = useState<HistoryPoint[]>([]);
  const [forecast, setForecast] = useState<ForecastData | null>(null);
  const [flare, setFlare] = useState<FlareData | null>(null);
  const [systemStatus, setSystemStatus] =
    useState<SystemStatus["status"]>("ready");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastSynced, setLastSynced] = useState<Date | null>(null);
  const [imgVersion, setImgVersion] = useState<number>(() => Date.now());

  const [autoPoll, setAutoPoll] = useState(true);
  const [pollIntervalSec, setPollIntervalSec] = useState<PollIntervalSec>(60);
  const [scenarioMode, setScenarioMode] = useState<ScenarioMode>("live");
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const fetchData = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    try {
      const [
        alertRes,
        telemRes,
        histRes,
        forecastRes,
        flareRes,
        statusRes,
      ] = await Promise.all([
        fetch(`${API_BASE}/api/alerts`, { cache: "no-store" }),
        fetch(`${API_BASE}/api/telemetry`, { cache: "no-store" }),
        fetch(`${API_BASE}/api/history`, { cache: "no-store" }),
        fetch(`${API_BASE}/api/forecast`, { cache: "no-store" }),
        fetch(`${API_BASE}/api/flare`, { cache: "no-store" }),
        fetch(`${API_BASE}/api/status`, { cache: "no-store" }),
      ]);

      const [
        alertJson,
        telemJson,
        histJson,
        forecastJson,
        flareJson,
        statusJson,
      ] = await Promise.all([
        alertRes.json(),
        telemRes.json(),
        histRes.json(),
        forecastRes.json(),
        flareRes.json(),
        statusRes.json(),
      ]);

      if (!isMountedRef.current) return;

      setAlertData(alertJson.latest_alert ?? null);
      setTelemetry(telemJson.telemetry ?? null);
      setHistory(Array.isArray(histJson.history) ? histJson.history : []);
      setForecast(forecastJson ?? null);
      setFlare(flareJson ?? null);
      setSystemStatus(statusJson?.status === "updating" ? "updating" : "ready");
      setError(null);
      setLastSynced(new Date());
      setImgVersion(Date.now());
    } catch (err) {
      if (!isMountedRef.current) return;
      console.error("Data synchronization error:", err);
      setSystemStatus("offline");
      setError("Unable to reach Space Weather API on port 8000.");
    } finally {
      if (isMountedRef.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  const triggerSync = useCallback(async () => {
    if (scenarioMode !== "live") {
      setLastSynced(new Date());
      return;
    }
    setRefreshing(true);
    setSystemStatus("updating");
    try {
      await fetch(`${API_BASE}/api/sync`, { method: "POST" });

      // Poll /api/status every 3s until pipeline completes (max ~90s)
      for (let i = 0; i < 30; i++) {
        await new Promise((r) => setTimeout(r, 3000));
        if (!isMountedRef.current) return;
        const res = await fetch(`${API_BASE}/api/status`, { cache: "no-store" });
        const json = await res.json();
        if (json?.status === "ready") {
          break;
        }
      }
      await fetchData(true);
    } catch (err) {
      console.error("Manual sync failed:", err);
      if (isMountedRef.current) {
        setSystemStatus("offline");
        setRefreshing(false);
      }
    }
  }, [fetchData, scenarioMode]);

  useEffect(() => {
    const initialTimer = setTimeout(() => {
      void fetchData(false);
    }, 0);

    if (!autoPoll || scenarioMode !== "live") {
      return () => clearTimeout(initialTimer);
    }

    const interval = setInterval(() => {
      void fetchData(false);
    }, pollIntervalSec * 1000);

    return () => {
      clearTimeout(initialTimer);
      clearInterval(interval);
    };
  }, [fetchData, autoPoll, pollIntervalSec, scenarioMode]);

  const scenarioSnapshot = useMemo(() => {
    if (scenarioMode === "live") return null;
    return buildScenarioData(scenarioMode);
  }, [scenarioMode]);

  return {
    alertData: scenarioSnapshot ? scenarioSnapshot.alertData : alertData,
    telemetry: scenarioSnapshot ? scenarioSnapshot.telemetry : telemetry,
    history: scenarioSnapshot ? scenarioSnapshot.history : history,
    forecast: scenarioSnapshot ? scenarioSnapshot.forecast : forecast,
    flare: scenarioSnapshot ? scenarioSnapshot.flare : flare,
    systemStatus: scenarioSnapshot ? "ready" : systemStatus,
    loading: scenarioSnapshot ? false : loading,
    refreshing,
    error: scenarioSnapshot ? null : error,
    lastSynced,
    imgVersion,
    autoPoll,
    setAutoPoll,
    pollIntervalSec,
    setPollIntervalSec,
    scenarioMode,
    setScenarioMode,
    refetch: triggerSync,
  };
}
