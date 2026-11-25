"use client";

import { useState, useEffect, useCallback } from "react";
import {
  AlertData,
  TelemetryData,
  HistoryPoint,
  ForecastData,
  FlareData,
  SystemStatus,
} from "@/types";

export const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE || "http://localhost:8000";

export function useSpaceWeatherData() {
  const [alertData, setAlertData] = useState<AlertData | null>(null);
  const [telemetry, setTelemetry] = useState<TelemetryData | null>(null);
  const [history, setHistory] = useState<HistoryPoint[]>([]);
  const [forecast, setForecast] = useState<ForecastData | null>(null);
  const [flare, setFlare] = useState<FlareData | null>(null);
  const [systemStatus, setSystemStatus] = useState<SystemStatus["status"]>("ready");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastSynced, setLastSynced] = useState<Date | null>(null);
  const [imgVersion, setImgVersion] = useState<number>(() => Date.now());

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
      console.error("Data synchronization error:", err);
      setSystemStatus("offline");
      setError("Unable to reach Space Weather API on port 8000.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const triggerSync = useCallback(async () => {
    setRefreshing(true);
    setSystemStatus("updating");
    try {
      await fetch(`${API_BASE}/api/sync`, { method: "POST" });

      // Poll /api/status every 3s until pipeline completes (max ~90s)
      for (let i = 0; i < 30; i++) {
        await new Promise((r) => setTimeout(r, 3000));
        const res = await fetch(`${API_BASE}/api/status`, { cache: "no-store" });
        const json = await res.json();
        if (json?.status === "ready") {
          break;
        }
      }
      await fetchData(true);
    } catch (err) {
      console.error("Manual sync failed:", err);
      setSystemStatus("offline");
      setRefreshing(false);
    }
  }, [fetchData]);

  useEffect(() => {
    fetchData(false);
    const interval = setInterval(() => fetchData(false), 60000);
    return () => clearInterval(interval);
  }, [fetchData]);

  return {
    alertData,
    telemetry,
    history,
    forecast,
    flare,
    systemStatus,
    loading,
    refreshing,
    error,
    lastSynced,
    imgVersion,
    refetch: triggerSync,
  };
}