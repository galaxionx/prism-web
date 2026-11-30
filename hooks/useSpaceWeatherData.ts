"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { API_BASE as CONFIGURED_API_BASE } from "@/lib/siteConfig";
import {
  AlertData,
  TelemetryData,
  HistoryPoint,
  ForecastData,
  FlareData,
  SepData,
  FlareDetailsData,
  KpComparisonData,
  SyncProgress,
  SystemStatus,
  PollIntervalSec,
  ScenarioMode,
} from "@/types";

export const API_BASE = CONFIGURED_API_BASE;
const SYNC_KEY_STORAGE = "prism_operator_sync_key";

function readSessionSyncKey(): string {
  if (typeof window === "undefined") return "";
  try {
    return window.sessionStorage.getItem(SYNC_KEY_STORAGE) || "";
  } catch {
    return "";
  }
}

function buildScenarioData(mode: Exclude<ScenarioMode, "live">): {
  alertData: AlertData;
  telemetry: TelemetryData;
  history: HistoryPoint[];
  forecast: ForecastData;
  flare: FlareData;
  sep: SepData;
  kpComparison: KpComparisonData;
  flareDetails: FlareDetailsData;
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

  const prism_3h = history.map((pt, idx) => {
    const ramp = idx > 12 ? (idx - 12) / 11 : 0;
    const base = isSevere ? 2.8 + ramp * 4.6 : 2.1 + ramp * 3.0;
    const kpPred = Number(
      Math.min(9, Math.max(0, base + Math.sin(idx * 0.4) * 0.35)).toFixed(2)
    );
    const padLow = isSevere ? 0.85 : 0.65;
    const padHigh = isSevere ? 0.95 : 0.72;
    return {
      time_iso: pt.time_iso,
      kp_pred: kpPred,
      kp_q10: Number(Math.max(0, kpPred - padLow).toFixed(2)),
      kp_q90: Number(Math.min(9, kpPred + padHigh).toFixed(2)),
    };
  });

  const prism_6h = history.map((pt, idx) => {
    const ramp = idx > 11 ? (idx - 11) / 12 : 0;
    const base = isSevere ? 3.2 + ramp * 5.0 : 2.4 + ramp * 3.4;
    const kpPred = Number(
      Math.min(9, Math.max(0, base + Math.cos(idx * 0.35) * 0.3)).toFixed(2)
    );
    const padLow = isSevere ? 1.05 : 0.78;
    const padHigh = isSevere ? 0.85 : 0.9;
    return {
      time_iso: pt.time_iso,
      kp_pred: kpPred,
      kp_q10: Number(Math.max(0, kpPred - padLow).toFixed(2)),
      kp_q90: Number(Math.min(9, kpPred + padHigh).toFixed(2)),
    };
  });

  // Scenario NOAA 3h bins cover [now - 20h, now + 6h] to match shifted target timestamps
  const anchorHour = Math.floor(now / 3600_000) * 3600_000;
  const noaaOffsets = [-18, -15, -12, -9, -6, -3, 0, 3, 6];
  const noaa_kp = noaaOffsets.map((offsetHr, idx) => {
    const targetMs = anchorHour + offsetHr * 3600_000;
    const refIdx = Math.min(prism_3h.length - 1, Math.max(0, idx * 3));
    const val = Math.max(0.33, prism_3h[refIdx].kp_pred - 0.35);
    return {
      time_iso: new Date(targetMs).toISOString(),
      kp: Number(val.toFixed(2)),
      observed: offsetHr < 0 ? "observed" : offsetHr === 0 ? "estimated" : "predicted",
      noaa_scale: val >= 7 ? "G3" : val >= 5 ? "G1" : null,
    };
  });

  if (isSevere) {
    const flare: FlareData = {
      timestamp: latest.time_iso,
      flare_probability: 0.784,
      x_prob_24h: 0.342,
      cnn_vision_probability: 0.692,
      risk_level: "SEVERE (High M+/X-Class Risk)",
      high_threshold: 0.5,
      mx_flares_24h: 3,
      mx_flares_72h: 7,
      bz_p995: 0.91,
      pil_shear_max: 0.98,
      pil_core_area: 0.106,
      pil_clean_p995: 0.98,
      xrs_background_class: "M1.8",
      xrs_hardness_ratio: -0.44,
      srs_max_mag_class: "Beta-Gamma-Delta",
      goes_feed_status: "OK",
      model_version: "v4.0.1-goes-xrs-monotone-sdo-hybrid",
      flare_model_version: "v4.0.1-goes-xrs-monotone-sdo-hybrid",
      inference_mode: "ml-worker-v4",
    };

    const sep: SepData = {
      timestamp: latest.time_iso,
      p10_current_pfu: 142.6,
      current_s_scale: "S2",
      s1_prob_6h: 0.892,
      s1_prob_24h: 0.964,
      predicted_peak_pfu_24h: 1280.0,
      predicted_s_scale_24h: "S3",
      parker_west_conn: 0.92,
      p10_excess_14d: 2.86,
      alert_level: "SEVERE",
      inference_mode: "ml-worker-blend",
      model_version: "sep_v1_2_unified_zero_keras",
      holdout_metrics: {
        all_6h: { roc_auc: 0.9838, pr_auc: 0.9224, tss_best: 0.9088 },
        all_24h: { roc_auc: 0.9249, pr_auc: 0.764, tss_best: 0.7385 },
      },
    };

    return {
      alertData: {
        time: latest.time_iso,
        storm_alert_fused: "SEVERE",
        alert_lead_category_3h: "SHORT_LEAD",
        lead_category_6h: "MEDIUM_LEAD",
        sep_alert: sep,
      },
      telemetry: {
        time: latest.time_iso,
        flow_speed: latest.flow_speed,
        bz_gse: latest.bz_gse,
        p_dyn: latest.p_dyn,
        bt: latest.bt,
        proton_density: 16.4,
        by_gsm: -4.2,
      },
      history,
      forecast: {
        kp_3h: 7.4,
        kp_3h_q10: 6.45,
        kp_3h_q90: 8.35,
        kp_3h_model_version: "kp_v2_1_stacked_3h",
        kp_6h: 8.2,
        kp_6h_q10: 7.1,
        kp_6h_q90: 8.92,
        kp_6h_model_version: "kp_v2_1_stacked_6h",
      },
      flare,
      sep,
      kpComparison: {
        prism_3h,
        prism_6h,
        noaa_kp,
        fused_alerts: [{ time_iso: latest.time_iso, storm_alert_fused: "SEVERE" }],
      },
      flareDetails: {
        ...flare,
        holdout_metrics: { roc_auc: 0.8436, pr_auc: 0.9406, tss_best: 0.5305 },
        physics: {
          euv_p99: 0.89,
          euv_p995: 0.94,
          bz_p995: 0.91,
          pil_clean_p995: 0.98,
          pil_core_area: 0.106,
        },
        persistence: {
          mx_cnt_24h: 3,
          mx_cnt_72h: 7,
          xrsb_bg_6h: -4.74,
          hard_med_6h: -0.44,
          vision_mx_logit: 1.42,
          vision_x_logit: 0.38,
        },
        contributions: {
          xrsb_max_24h: 0.74,
          srs_n_bgd: 0.62,
          mx_decay_18h: 0.54,
          hard_p90_6h: 0.45,
          srs_max_mag_rank: 0.39,
          xrsb_bg_6h: 0.31,
        },
        recent_events: [
          {
            begin_time: new Date(now - 2 * 3600_000).toISOString(),
            class_type: "X1.7",
            is_x: true,
            score: 3.23,
          },
          {
            begin_time: new Date(now - 9 * 3600_000).toISOString(),
            class_type: "M6.4",
            is_x: false,
            score: 2.81,
          },
          {
            begin_time: new Date(now - 19 * 3600_000).toISOString(),
            class_type: "M3.2",
            is_x: false,
            score: 2.51,
          },
        ],
      },
    };
  }

  const flare: FlareData = {
    timestamp: latest.time_iso,
    flare_probability: 0.428,
    x_prob_24h: 0.084,
    cnn_vision_probability: 0.365,
    risk_level: "WATCH (Elevated Flare Potential)",
    high_threshold: 0.5,
    mx_flares_24h: 1,
    mx_flares_72h: 3,
    bz_p995: 0.76,
    pil_shear_max: 0.84,
    pil_core_area: 0.056,
    pil_clean_p995: 0.84,
    xrs_background_class: "C4.2",
    xrs_hardness_ratio: -0.95,
    srs_max_mag_class: "Beta-Gamma",
    goes_feed_status: "OK",
    model_version: "v4.0.1-goes-xrs-monotone-sdo-hybrid",
    flare_model_version: "v4.0.1-goes-xrs-monotone-sdo-hybrid",
    inference_mode: "ml-worker-v4",
  };

  const sep: SepData = {
    timestamp: latest.time_iso,
    p10_current_pfu: 2.84,
    current_s_scale: "S0",
    s1_prob_6h: 0.165,
    s1_prob_24h: 0.242,
    predicted_peak_pfu_24h: 18.4,
    predicted_s_scale_24h: "S1",
    parker_west_conn: 0.64,
    p10_excess_14d: 1.18,
    alert_level: "WATCH",
    inference_mode: "ml-worker-blend",
    model_version: "sep_v1_2_unified_zero_keras",
    holdout_metrics: {
      all_6h: { roc_auc: 0.9838, pr_auc: 0.9224, tss_best: 0.9088 },
      all_24h: { roc_auc: 0.9249, pr_auc: 0.764, tss_best: 0.7385 },
    },
  };

  return {
    alertData: {
      time: latest.time_iso,
      storm_alert_fused: "WATCH",
      alert_lead_category_3h: "MEDIUM_LEAD",
      lead_category_6h: "SHORT_LEAD",
      sep_alert: sep,
    },
    telemetry: {
      time: latest.time_iso,
      flow_speed: latest.flow_speed,
      bz_gse: latest.bz_gse,
      p_dyn: latest.p_dyn,
      bt: latest.bt,
      proton_density: 8.6,
      by_gsm: 2.1,
    },
    history,
    forecast: {
      kp_3h: 5.1,
      kp_3h_q10: 4.35,
      kp_3h_q90: 5.85,
      kp_3h_model_version: "kp_v2_1_stacked_3h",
      kp_6h: 5.8,
      kp_6h_q10: 4.95,
      kp_6h_q90: 6.72,
      kp_6h_model_version: "kp_v2_1_stacked_6h",
    },
    flare,
    sep,
    kpComparison: {
      prism_3h,
      prism_6h,
      noaa_kp,
      fused_alerts: [{ time_iso: latest.time_iso, storm_alert_fused: "WATCH" }],
    },
    flareDetails: {
      ...flare,
      holdout_metrics: { roc_auc: 0.8436, pr_auc: 0.9406, tss_best: 0.5305 },
      physics: {
        euv_p99: 0.78,
        euv_p995: 0.83,
        bz_p995: 0.76,
        pil_clean_p995: 0.84,
        pil_core_area: 0.056,
      },
      persistence: {
        mx_cnt_24h: 1,
        mx_cnt_72h: 3,
        xrsb_bg_6h: -5.38,
        hard_med_6h: -0.95,
        vision_mx_logit: 0.41,
        vision_x_logit: -1.62,
      },
      contributions: {
        xrsb_max_24h: 0.36,
        mx_decay_18h: 0.28,
        srs_max_mag_rank: 0.22,
        hard_p90_6h: 0.16,
        xrsb_bg_6h: 0.12,
      },
      recent_events: [
        {
          begin_time: new Date(now - 7 * 3600_000).toISOString(),
          class_type: "M2.4",
          is_x: false,
          score: 2.38,
        },
        {
          begin_time: new Date(now - 38 * 3600_000).toISOString(),
          class_type: "M1.3",
          is_x: false,
          score: 2.11,
        },
      ],
    },
  };
}

export function useSpaceWeatherData() {
  const [alertData, setAlertData] = useState<AlertData | null>(null);
  const [telemetry, setTelemetry] = useState<TelemetryData | null>(null);
  const [history, setHistory] = useState<HistoryPoint[]>([]);
  const [forecast, setForecast] = useState<ForecastData | null>(null);
  const [flare, setFlare] = useState<FlareData | null>(null);
  const [sep, setSep] = useState<SepData | null>(null);
  const [kpComparison, setKpComparison] = useState<KpComparisonData | null>(null);
  const [flareDetails, setFlareDetails] = useState<FlareDetailsData | null>(null);
  const [syncProgress, setSyncProgress] = useState<SyncProgress | null>(null);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [syncAuthRequired, setSyncAuthRequired] = useState(false);
  const [syncToken, setSyncTokenState] = useState("");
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
  const eventSourceRef = useRef<EventSource | null>(null);

  useEffect(() => {
    isMountedRef.current = true;
    const hydrateTimer = setTimeout(() => {
      const saved = readSessionSyncKey();
      if (saved && isMountedRef.current) {
        setSyncTokenState(saved);
      }
    }, 0);
    return () => {
      isMountedRef.current = false;
      clearTimeout(hydrateTimer);
      eventSourceRef.current?.close();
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
        compRes,
        detailsRes,
        sepRes,
      ] = await Promise.all([
        fetch(`${API_BASE}/api/alerts`, { cache: "no-store" }),
        fetch(`${API_BASE}/api/telemetry`, { cache: "no-store" }),
        fetch(`${API_BASE}/api/history`, { cache: "no-store" }),
        fetch(`${API_BASE}/api/forecast`, { cache: "no-store" }),
        fetch(`${API_BASE}/api/flare`, { cache: "no-store" }),
        fetch(`${API_BASE}/api/status`, { cache: "no-store" }),
        fetch(`${API_BASE}/api/kp/comparison`, { cache: "no-store" }).catch(() => null),
        fetch(`${API_BASE}/api/flare/details`, { cache: "no-store" }).catch(() => null),
        fetch(`${API_BASE}/api/sep`, { cache: "no-store" }).catch(() => null),
      ]);

      const [
        alertJson,
        telemJson,
        histJson,
        forecastJson,
        flareJson,
        statusJson,
        compJson,
        detailsJson,
        sepJson,
      ] = await Promise.all([
        alertRes.json(),
        telemRes.json(),
        histRes.json(),
        forecastRes.json(),
        flareRes.json(),
        statusRes.json(),
        compRes && compRes.ok ? compRes.json() : Promise.resolve(null),
        detailsRes && detailsRes.ok ? detailsRes.json() : Promise.resolve(null),
        sepRes && sepRes.ok ? sepRes.json() : Promise.resolve(null),
      ]);

      if (!isMountedRef.current) return;

      setAlertData(alertJson.latest_alert ?? null);
      setTelemetry(telemJson.telemetry ?? null);
      setHistory(Array.isArray(histJson.history) ? histJson.history : []);
      setForecast(forecastJson ?? null);
      setFlare(flareJson ?? null);
      setSep(sepJson ?? alertJson?.sep_alert ?? null);
      if (compJson) setKpComparison(compJson);
      if (detailsJson) setFlareDetails(detailsJson);
      setSystemStatus(statusJson?.status === "updating" ? "updating" : "ready");
      setError(null);
      setLastSynced(new Date());
      setImgVersion(Date.now());
    } catch (err) {
      if (!isMountedRef.current) return;
      console.error("Data synchronization error:", err);
      setSystemStatus("offline");
      const isLocal =
        API_BASE.includes("localhost") || API_BASE.includes("127.0.0.1");
      if (isLocal) {
        setError(
          `Unable to reach local Space Weather API (${API_BASE}). Start the backend with uvicorn api:app --reload.`
        );
      } else {
        const originHint =
          typeof window !== "undefined" ? window.location.origin : "this site";
        setError(
          `Unable to reach Space Weather API (${API_BASE}). Confirm Render is live and PRISM_ALLOWED_ORIGINS allows ${originHint}.`
        );
      }
    } finally {
      if (isMountedRef.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  const saveSyncToken = useCallback((token: string) => {
    const cleaned = token.trim();
    setSyncTokenState(cleaned);
    if (typeof window !== "undefined") {
      try {
        if (cleaned) {
          window.sessionStorage.setItem(SYNC_KEY_STORAGE, cleaned);
        } else {
          window.sessionStorage.removeItem(SYNC_KEY_STORAGE);
        }
      } catch {
        // Ignore sessionStorage errors
      }
    }
    if (cleaned) {
      setSyncNotice(null);
    }
  }, []);

  const triggerSync = useCallback(async (overrideToken?: string) => {
    if (scenarioMode !== "live") {
      setLastSynced(new Date());
      return;
    }
    setRefreshing(true);
    setSyncNotice(null);
    setSystemStatus("updating");
    setSyncProgress({
      running: true,
      status: "running",
      step: 0,
      total_steps: 10,
      current_step: "starting",
      error: null,
      last_completed_at: null,
    });

    try {
      const candidateToken = typeof overrideToken === "string" ? overrideToken : syncToken;
      const effectiveToken = candidateToken.trim();
      const headers: Record<string, string> = {};
      if (effectiveToken) {
        headers["X-API-Key"] = effectiveToken;
      }

      const syncRes = await fetch(`${API_BASE}/api/sync`, {
        method: "POST",
        headers,
      });

      if (!syncRes.ok) {
        const body = await syncRes.json().catch(() => null);
        const detail =
          body && typeof body.detail === "string" ? body.detail : null;

        if (syncRes.status === 401 || syncRes.status === 403) {
          setSyncAuthRequired(true);
          setSyncNotice(
            detail || "Operator sync token required to trigger live pipeline sync."
          );
        } else if (syncRes.status === 429) {
          setSyncNotice(
            detail || "Pipeline sync cooldown active. Retry in a moment."
          );
        } else {
          setSyncNotice(detail || `Sync request rejected (${syncRes.status}).`);
        }
        setSystemStatus("ready");
        setRefreshing(false);
        setSyncProgress(null);
        return;
      }

      setSyncAuthRequired(false);
      setSyncNotice(null);

      const syncBody = await syncRes.json().catch(() => null);
      const initialWorkerStatus =
        syncBody && typeof syncBody.ml_worker_status === "string"
          ? syncBody.ml_worker_status
          : null;

      eventSourceRef.current?.close();

      let workerRefreshScheduled = false;
      const scheduleWorkerRefresh = (statusValue?: string | null, errText?: string | null) => {
        if (statusValue === "missing_config") {
          setSyncNotice(
            "Fast telemetry synced (4 steps). Add PRISM_GH_REPO & PRISM_GH_DISPATCH_TOKEN on Render to auto-trigger the GitHub ML worker on Sync."
          );
        } else if (statusValue === "failed") {
          setSyncNotice(
            errText
              ? `Fast telemetry synced, but GitHub ML worker dispatch failed (${errText}).`
              : "Fast telemetry synced, but GitHub ML worker dispatch failed."
          );
        } else if (statusValue === "dispatched" || statusValue === "dispatching") {
          setSyncNotice(
            "Fast telemetry synced — GitHub Keras ML worker dispatched (~50s); refreshing forecasts automatically."
          );
          if (!workerRefreshScheduled) {
            workerRefreshScheduled = true;
            setTimeout(() => {
              if (isMountedRef.current) {
                void fetchData();
              }
            }, 55_000);
          }
        }
      };

      await new Promise<void>((resolve) => {
        if (typeof EventSource === "undefined") {
          scheduleWorkerRefresh(initialWorkerStatus, null);
          resolve();
          return;
        }

        let settled = false;
        const finish = () => {
          if (settled) return;
          settled = true;
          es.close();
          if (eventSourceRef.current === es) {
            eventSourceRef.current = null;
          }
          resolve();
        };

        const es = new EventSource(`${API_BASE}/api/sync/stream`);
        eventSourceRef.current = es;

        const fallbackTimer = setTimeout(finish, 95_000);

        es.onmessage = (evt) => {
          try {
            const payload = JSON.parse(evt.data) as SyncProgress;
            if (!isMountedRef.current) {
              clearTimeout(fallbackTimer);
              finish();
              return;
            }
            setSyncProgress(payload);
            if (!payload.running && (payload.status === "ready" || payload.status === "error")) {
              if (payload.status === "ready") {
                scheduleWorkerRefresh(
                  payload.ml_worker_status ?? initialWorkerStatus,
                  payload.ml_worker_error ?? null
                );
              }
              clearTimeout(fallbackTimer);
              finish();
            }
          } catch {
            // Ignore malformed chunk
          }
        };

        es.onerror = async () => {
          clearTimeout(fallbackTimer);
          es.close();
          if (eventSourceRef.current === es) {
            eventSourceRef.current = null;
          }
          // Fallback status polling if SSE stream closes early
          for (let i = 0; i < 30; i++) {
            await new Promise((r) => setTimeout(r, 2500));
            if (!isMountedRef.current) break;
            try {
              const res = await fetch(`${API_BASE}/api/status`, { cache: "no-store" });
              const json = await res.json();
              if (json?.status === "ready") break;
            } catch {
              break;
            }
          }
          finish();
        };
      });

      await fetchData(true);
      if (isMountedRef.current) {
        setSyncProgress(null);
      }
    } catch (err) {
      console.error("Manual sync failed:", err);
      if (isMountedRef.current) {
        setSystemStatus("offline");
        setRefreshing(false);
        setSyncProgress(null);
      }
    }
  }, [fetchData, scenarioMode, syncToken]);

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
    sep: scenarioSnapshot ? scenarioSnapshot.sep : sep,
    kpComparison: scenarioSnapshot ? scenarioSnapshot.kpComparison : kpComparison,
    flareDetails: scenarioSnapshot ? scenarioSnapshot.flareDetails : flareDetails,
    syncProgress,
    syncNotice,
    dismissSyncNotice: () => setSyncNotice(null),
    syncAuthRequired,
    syncToken,
    setSyncToken: saveSyncToken,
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
    refetch: () => triggerSync(),
    unlockAndSync: (token: string) => triggerSync(token),
  };
}
