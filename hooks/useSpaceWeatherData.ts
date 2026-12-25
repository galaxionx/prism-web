"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { API_BASE as CONFIGURED_API_BASE } from "@/lib/siteConfig";
import {
  AlertData,
  CmeForecastResponse,
  TelemetryData,
  HistoryPoint,
  ForecastData,
  FlareData,
  SepData,
  FlareDetailsData,
  KpComparisonData,
  HealthStatusResponse,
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

const CME_HOLDOUT_METRICS = {
  n_cmes: 3633,
  n_hits: 219,
  n_enlil_paired: 208,
  impact_roc_auc: 0.9742,
  impact_pr_auc: 0.6969,
  impact_brier: 0.0303,
  eta_t1_mae_hrs: 12.59,
  eta_t1_rmse_hrs: 15.81,
  eta_t2_mae_hrs: 10.74,
  eta_t2_rmse_hrs: 14.37,
  enlil_baseline_mae_hrs: 10.9,
  enlil_baseline_rmse_hrs: 14.68,
  kp_t1_mae: 1.42,
  kp_t2_mae: 1.41,
  kp_t2_rmse: 1.7,
  enlil_baseline_kp_mae: 1.62,
  e2e_g1_roc_auc: 0.9687,
  e2e_g2_roc_auc: 0.9694,
  conformal_cov_eta_t1: 0.7945,
  conformal_cov_eta_t2: 0.7692,
  conformal_cov_kp: 0.8037,
};

function buildScenarioData(mode: Exclude<ScenarioMode, "live">): {
  alertData: AlertData;
  telemetry: TelemetryData;
  history: HistoryPoint[];
  forecast: ForecastData;
  flare: FlareData;
  sep: SepData;
  cme: CmeForecastResponse;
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

  const prism_1h = history.map((pt, idx) => {
    const ramp = idx > 13 ? (idx - 13) / 10 : 0;
    const base = isSevere ? 2.5 + ramp * 4.4 : 1.9 + ramp * 2.8;
    const kpPred = Number(
      Math.min(9, Math.max(0, base + Math.sin(idx * 0.5) * 0.3)).toFixed(2)
    );
    const padLow = isSevere ? 0.65 : 0.52;
    const padHigh = isSevere ? 0.72 : 0.58;
    const q75 = Number(Math.min(9, kpPred + padHigh * 0.55).toFixed(2));
    return {
      time_iso: pt.time_iso,
      kp_pred: kpPred,
      kp_q10: Number(Math.max(0, kpPred - padLow).toFixed(2)),
      kp_q75: q75,
      kp_q90: Number(Math.min(9, kpPred + padHigh).toFixed(2)),
    };
  });

  const prism_3h = history.map((pt, idx) => {
    const ramp = idx > 12 ? (idx - 12) / 11 : 0;
    const base = isSevere ? 2.8 + ramp * 4.6 : 2.1 + ramp * 3.0;
    const kpPred = Number(
      Math.min(9, Math.max(0, base + Math.sin(idx * 0.4) * 0.35)).toFixed(2)
    );
    const padLow = isSevere ? 0.85 : 0.65;
    const padHigh = isSevere ? 0.95 : 0.72;
    const q75 = Number(Math.min(9, kpPred + padHigh * 0.55).toFixed(2));
    return {
      time_iso: pt.time_iso,
      kp_pred: kpPred,
      kp_q10: Number(Math.max(0, kpPred - padLow).toFixed(2)),
      kp_q75: q75,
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
    const q75 = Number(Math.min(9, kpPred + padHigh * 0.58).toFixed(2));
    return {
      time_iso: pt.time_iso,
      kp_pred: kpPred,
      kp_q10: Number(Math.max(0, kpPred - padLow).toFixed(2)),
      kp_q75: q75,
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

    const sevStart1 = now - 15 * 3600_000;
    const sevArr1 = now + 21.5 * 3600_000;
    const sevQ10_1 = sevStart1 + 28.9 * 3600_000;
    const sevQ90_1 = sevStart1 + 47.6 * 3600_000;

    const sevStart2 = now - 25 * 3600_000;
    const sevArr2 = now + 24.8 * 3600_000;

    const sevStart3 = now - 44 * 3600_000;
    const sevArr3 = sevStart3 + 74.2 * 3600_000;

    const cme: CmeForecastResponse = {
      timestamp: latest.time_iso,
      model_version: "cme_v1_2_elevo_dbm_hybrid",
      inference_mode: "ml-worker-blend",
      donki_feed_status: "OK",
      carrington_27d_ready: true,
      active_cme_count_7d: 3,
      earth_directed_count: 2,
      in_transit_count: 2,
      max_impact_probability: 0.93,
      max_g1_prob_72h: 0.84,
      max_g2_prob_72h: 0.58,
      max_predicted_kp_72h: 7.6,
      max_predicted_g_scale: "G3",
      next_arrival_utc: new Date(sevArr1).toISOString(),
      next_arrival_hours: 21.5,
      next_arrival_q10_utc: new Date(sevQ10_1).toISOString(),
      next_arrival_q90_utc: new Date(sevQ90_1).toISOString(),
      next_arrival_cme_id: "2026-12-02T09:12:00-CME-001",
      alert_level: "SEVERE",
      holdout_metrics: CME_HOLDOUT_METRICS,
      events: [
        {
          cme_id: "2026-12-02T09:12:00-CME-001",
          start_time: new Date(sevStart1).toISOString(),
          time21_5: new Date(sevStart1 + 3.1 * 3600_000).toISOString(),
          speed: 1330,
          half_angle: 65,
          latitude: -9,
          longitude: 11,
          alpha: 14.2,
          hit_margin: 50.8,
          cme_type: "R",
          is_halo: true,
          impact_probability: 0.93,
          eta_mode: "tier2_enlil_consensus",
          eta_tier1_hrs: 38.1,
          eta_tier2_hrs: 36.5,
          eta_used_hrs: 36.5,
          eta_q10_hrs: 28.9,
          eta_q90_hrs: 47.6,
          predicted_arrival_utc: new Date(sevArr1).toISOString(),
          arrival_q10_utc: new Date(sevQ10_1).toISOString(),
          arrival_q90_utc: new Date(sevQ90_1).toISOString(),
          hours_to_arrival: 21.5,
          status: "IN_TRANSIT",
          enlil_eta_hrs: 35.3,
          enlil_arrival_utc: new Date(sevStart1 + 35.3 * 3600_000).toISOString(),
          enlil_kp_max: 7.5,
          enlil_is_gb: false,
          predicted_peak_kp: 7.6,
          peak_kp_q10: 5.54,
          peak_kp_q90: 9.0,
          predicted_g_scale: "G3",
          g1_prob_e2e: 0.84,
          g2_prob_e2e: 0.58,
          in_flight_cnt: 2,
          will_overtake: true,
          parent_flare_class: "X3.9",
        },
        {
          cme_id: "2026-12-01T23:00:00-CME-001",
          start_time: new Date(sevStart2).toISOString(),
          time21_5: new Date(sevStart2 + 4.4 * 3600_000).toISOString(),
          speed: 870,
          half_angle: 48,
          latitude: -6,
          longitude: 8,
          alpha: 10.0,
          hit_margin: 38.0,
          cme_type: "O",
          is_halo: false,
          impact_probability: 0.815,
          eta_mode: "tier2_enlil_consensus",
          eta_tier1_hrs: 51.4,
          eta_tier2_hrs: 49.8,
          eta_used_hrs: 49.8,
          eta_q10_hrs: 39.5,
          eta_q90_hrs: 64.9,
          predicted_arrival_utc: new Date(sevArr2).toISOString(),
          arrival_q10_utc: new Date(sevStart2 + 39.5 * 3600_000).toISOString(),
          arrival_q90_utc: new Date(sevStart2 + 64.9 * 3600_000).toISOString(),
          hours_to_arrival: 24.8,
          status: "IN_TRANSIT",
          enlil_eta_hrs: 48.6,
          enlil_arrival_utc: new Date(sevStart2 + 48.6 * 3600_000).toISOString(),
          enlil_kp_max: 6.2,
          enlil_is_gb: false,
          predicted_peak_kp: 6.4,
          peak_kp_q10: 4.34,
          peak_kp_q90: 8.87,
          predicted_g_scale: "G2",
          g1_prob_e2e: 0.62,
          g2_prob_e2e: 0.34,
          in_flight_cnt: 1,
          will_overtake: false,
          parent_flare_class: "M6.8",
        },
        {
          cme_id: "2026-12-01T04:12:00-CME-001",
          start_time: new Date(sevStart3).toISOString(),
          time21_5: new Date(sevStart3 + 6.2 * 3600_000).toISOString(),
          speed: 610,
          half_angle: 34,
          latitude: 22,
          longitude: -54,
          alpha: 56.9,
          hit_margin: -22.9,
          cme_type: "C",
          is_halo: false,
          impact_probability: 0.11,
          eta_mode: "tier1_zero_enlil",
          eta_tier1_hrs: 74.2,
          eta_tier2_hrs: null,
          eta_used_hrs: 74.2,
          eta_q10_hrs: 55.1,
          eta_q90_hrs: 96.5,
          predicted_arrival_utc: new Date(sevArr3).toISOString(),
          arrival_q10_utc: new Date(sevStart3 + 55.1 * 3600_000).toISOString(),
          arrival_q90_utc: new Date(sevStart3 + 96.5 * 3600_000).toISOString(),
          hours_to_arrival: 30.2,
          status: "OFF_TARGET",
          enlil_eta_hrs: null,
          enlil_arrival_utc: null,
          enlil_kp_max: null,
          enlil_is_gb: null,
          predicted_peak_kp: 4.1,
          peak_kp_q10: 2.04,
          peak_kp_q90: 6.57,
          predicted_g_scale: "G0",
          g1_prob_e2e: 0.032,
          g2_prob_e2e: 0.011,
          in_flight_cnt: 0,
          will_overtake: false,
          parent_flare_class: "M1.9",
        },
      ],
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
        kp_1h: 6.9,
        kp_1h_q10: 6.1,
        kp_1h_q75: 7.45,
        kp_1h_q90: 7.9,
        kp_1h_g1_prob: 0.91,
        kp_1h_g2_prob: 0.68,
        kp_1h_g3_prob: 0.32,
        kp_1h_model_version: "kp_v3_2_sota_sharp_cme_tail_ordinal_crps",
        kp_3h: 7.4,
        kp_3h_q10: 6.45,
        kp_3h_q75: 7.92,
        kp_3h_q90: 8.35,
        kp_3h_g1_prob: 0.94,
        kp_3h_g2_prob: 0.76,
        kp_3h_g3_prob: 0.44,
        kp_3h_model_version: "kp_v3_2_sota_sharp_cme_tail_ordinal_crps",
        kp_6h: 8.2,
        kp_6h_q10: 7.1,
        kp_6h_q75: 8.62,
        kp_6h_q90: 8.92,
        kp_6h_g1_prob: 0.96,
        kp_6h_g2_prob: 0.82,
        kp_6h_g3_prob: 0.56,
        kp_6h_model_version: "kp_v3_2_sota_sharp_cme_tail_ordinal_crps",
        peak_kp_next_6h: 8.2,
        peak_horizon_hours: 6,
        peak_window_hours: 6,
        peak_window_label: "Next 6h",
        peak_g_scale: "G4",
        max_g1_prob_6h: 0.96,
        max_g2_prob_6h: 0.82,
        max_g3_prob_6h: 0.56,
        inference_mode: "ml-worker-blend",
      },
      flare,
      sep,
      cme,
      kpComparison: {
        prism_1h,
        prism_3h,
        prism_6h,
        noaa_kp,
        fused_alerts: [{ time_iso: latest.time_iso, storm_alert_fused: "SEVERE" }],
        peak_kp_next_6h: 8.2,
        peak_horizon_hours: 6,
        peak_window_hours: 6,
        peak_window_label: "Next 6h",
        peak_g_scale: "G4",
        max_g1_prob_6h: 0.96,
        max_g2_prob_6h: 0.82,
        max_g3_prob_6h: 0.56,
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

  const wStart1 = now - 20 * 3600_000;
  const wArr1 = now + 38.4 * 3600_000;
  const wQ10_1 = wStart1 + 46.3 * 3600_000;
  const wQ90_1 = wStart1 + 76.1 * 3600_000;

  const wStart2 = now - 36 * 3600_000;
  const wArr2 = wStart2 + 84.5 * 3600_000;

  const wStart3 = now - 52 * 3600_000;
  const wArr3 = wStart3 + 78.2 * 3600_000;

  const watchCme: CmeForecastResponse = {
    timestamp: latest.time_iso,
    model_version: "cme_v1_2_elevo_dbm_hybrid",
    inference_mode: "ml-worker-blend",
    donki_feed_status: "OK",
    carrington_27d_ready: true,
    active_cme_count_7d: 3,
    earth_directed_count: 1,
    in_transit_count: 1,
    max_impact_probability: 0.764,
    max_g1_prob_72h: 0.44,
    max_g2_prob_72h: 0.21,
    max_predicted_kp_72h: 5.8,
    max_predicted_g_scale: "G1",
    next_arrival_utc: new Date(wArr1).toISOString(),
    next_arrival_hours: 38.4,
    next_arrival_q10_utc: new Date(wQ10_1).toISOString(),
    next_arrival_q90_utc: new Date(wQ90_1).toISOString(),
    next_arrival_cme_id: "2026-12-02T04:12:00-CME-001",
    alert_level: "WATCH",
    holdout_metrics: CME_HOLDOUT_METRICS,
    events: [
      {
        cme_id: "2026-12-02T04:12:00-CME-001",
        start_time: new Date(wStart1).toISOString(),
        time21_5: new Date(wStart1 + 4.1 * 3600_000).toISOString(),
        speed: 920,
        half_angle: 48,
        latitude: 6,
        longitude: 14,
        alpha: 15.2,
        hit_margin: 32.8,
        cme_type: "O",
        is_halo: false,
        impact_probability: 0.764,
        eta_mode: "tier2_enlil_consensus",
        eta_tier1_hrs: 61.2,
        eta_tier2_hrs: 58.4,
        eta_used_hrs: 58.4,
        eta_q10_hrs: 46.3,
        eta_q90_hrs: 76.1,
        predicted_arrival_utc: new Date(wArr1).toISOString(),
        arrival_q10_utc: new Date(wQ10_1).toISOString(),
        arrival_q90_utc: new Date(wQ90_1).toISOString(),
        hours_to_arrival: 38.4,
        status: "IN_TRANSIT",
        enlil_eta_hrs: 56.3,
        enlil_arrival_utc: new Date(wStart1 + 56.3 * 3600_000).toISOString(),
        enlil_kp_max: 5.5,
        enlil_is_gb: false,
        predicted_peak_kp: 5.8,
        peak_kp_q10: 3.74,
        peak_kp_q90: 8.27,
        predicted_g_scale: "G1",
        g1_prob_e2e: 0.44,
        g2_prob_e2e: 0.21,
        in_flight_cnt: 0,
        will_overtake: false,
        parent_flare_class: "M4.2",
      },
      {
        cme_id: "2026-12-01T12:24:00-CME-001",
        start_time: new Date(wStart2).toISOString(),
        time21_5: new Date(wStart2 + 8.6 * 3600_000).toISOString(),
        speed: 410,
        half_angle: 22,
        latitude: -28,
        longitude: 62,
        alpha: 63.6,
        hit_margin: -41.6,
        cme_type: "S",
        is_halo: false,
        impact_probability: 0.032,
        eta_mode: "tier1_zero_enlil",
        eta_tier1_hrs: 84.5,
        eta_tier2_hrs: null,
        eta_used_hrs: 84.5,
        eta_q10_hrs: 62.7,
        eta_q90_hrs: 109.9,
        predicted_arrival_utc: new Date(wArr2).toISOString(),
        arrival_q10_utc: new Date(wStart2 + 62.7 * 3600_000).toISOString(),
        arrival_q90_utc: new Date(wStart2 + 109.9 * 3600_000).toISOString(),
        hours_to_arrival: 48.5,
        status: "OFF_TARGET",
        enlil_eta_hrs: null,
        enlil_arrival_utc: null,
        enlil_kp_max: null,
        enlil_is_gb: null,
        predicted_peak_kp: 3.4,
        peak_kp_q10: 1.34,
        peak_kp_q90: 5.87,
        predicted_g_scale: "G0",
        g1_prob_e2e: 0.005,
        g2_prob_e2e: 0.002,
        in_flight_cnt: 0,
        will_overtake: false,
        parent_flare_class: null,
      },
      {
        cme_id: "2026-11-30T20:18:00-CME-001",
        start_time: new Date(wStart3).toISOString(),
        time21_5: new Date(wStart3 + 7.1 * 3600_000).toISOString(),
        speed: 530,
        half_angle: 26,
        latitude: 19,
        longitude: -48,
        alpha: 50.7,
        hit_margin: -24.7,
        cme_type: "S",
        is_halo: false,
        impact_probability: 0.088,
        eta_mode: "tier1_zero_enlil",
        eta_tier1_hrs: 78.2,
        eta_tier2_hrs: null,
        eta_used_hrs: 78.2,
        eta_q10_hrs: 58.1,
        eta_q90_hrs: 101.7,
        predicted_arrival_utc: new Date(wArr3).toISOString(),
        arrival_q10_utc: new Date(wStart3 + 58.1 * 3600_000).toISOString(),
        arrival_q90_utc: new Date(wStart3 + 101.7 * 3600_000).toISOString(),
        hours_to_arrival: 26.2,
        status: "OFF_TARGET",
        enlil_eta_hrs: null,
        enlil_arrival_utc: null,
        enlil_kp_max: null,
        enlil_is_gb: null,
        predicted_peak_kp: 3.85,
        peak_kp_q10: 1.79,
        peak_kp_q90: 6.32,
        predicted_g_scale: "G0",
        g1_prob_e2e: 0.019,
        g2_prob_e2e: 0.008,
        in_flight_cnt: 0,
        will_overtake: false,
        parent_flare_class: "C6.4",
      },
    ],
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
      kp_1h: 4.6,
      kp_1h_q10: 3.9,
      kp_1h_q75: 5.15,
      kp_1h_q90: 5.5,
      kp_1h_g1_prob: 0.31,
      kp_1h_g2_prob: 0.08,
      kp_1h_g3_prob: 0.02,
      kp_1h_model_version: "kp_v3_2_sota_sharp_cme_tail_ordinal_crps",
      kp_3h: 5.1,
      kp_3h_q10: 4.35,
      kp_3h_q75: 5.58,
      kp_3h_q90: 5.85,
      kp_3h_g1_prob: 0.48,
      kp_3h_g2_prob: 0.16,
      kp_3h_g3_prob: 0.04,
      kp_3h_model_version: "kp_v3_2_sota_sharp_cme_tail_ordinal_crps",
      kp_6h: 5.8,
      kp_6h_q10: 4.95,
      kp_6h_q75: 6.32,
      kp_6h_q90: 6.72,
      kp_6h_g1_prob: 0.64,
      kp_6h_g2_prob: 0.28,
      kp_6h_g3_prob: 0.07,
      kp_6h_model_version: "kp_v3_2_sota_sharp_cme_tail_ordinal_crps",
      peak_kp_next_6h: 5.8,
      peak_horizon_hours: 6,
      peak_window_hours: 6,
      peak_window_label: "Next 6h",
      peak_g_scale: "G1",
      max_g1_prob_6h: 0.64,
      max_g2_prob_6h: 0.28,
      max_g3_prob_6h: 0.07,
      inference_mode: "ml-worker-blend",
    },
    flare,
    sep,
    cme: watchCme,
    kpComparison: {
      prism_1h,
      prism_3h,
      prism_6h,
      noaa_kp,
      fused_alerts: [{ time_iso: latest.time_iso, storm_alert_fused: "WATCH" }],
      peak_kp_next_6h: 5.8,
      peak_horizon_hours: 6,
      peak_window_hours: 6,
      peak_window_label: "Next 6h",
      peak_g_scale: "G1",
      max_g1_prob_6h: 0.64,
      max_g2_prob_6h: 0.28,
      max_g3_prob_6h: 0.07,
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
  const [cme, setCme] = useState<CmeForecastResponse | null>(null);
  const [health, setHealth] = useState<HealthStatusResponse | null>(null);
  const [kpComparison, setKpComparison] = useState<KpComparisonData | null>(null);
  const [flareDetails, setFlareDetails] = useState<FlareDetailsData | null>(null);
  const [syncProgress, setSyncProgress] = useState<SyncProgress | null>(null);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [syncAuthRequired, setSyncAuthRequired] = useState(false);
  const [syncToken, setSyncTokenState] = useState("");
  const [systemStatus, setSystemStatus] =
    useState<SystemStatus["status"]>("ready");
  const [kpModelVersion, setKpModelVersion] = useState<string | null>(null);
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
        cmeRes,
        healthRes,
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
        fetch(`${API_BASE}/api/cme`, { cache: "no-store" }).catch(() => null),
        fetch(`${API_BASE}/api/health`, { cache: "no-store" }).catch(() => null),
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
        cmeJson,
        healthJson,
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
        cmeRes && cmeRes.ok ? cmeRes.json().catch(() => null) : Promise.resolve(null),
        healthRes && healthRes.ok ? healthRes.json().catch(() => null) : Promise.resolve(null),
      ]);

      if (!isMountedRef.current) return;

      setAlertData(alertJson.latest_alert ?? null);
      setTelemetry(telemJson.telemetry ?? null);
      setHistory(Array.isArray(histJson.history) ? histJson.history : []);
      setForecast(forecastJson ?? null);
      setFlare(flareJson ?? null);
      setSep(sepJson ?? alertJson?.sep_alert ?? null);
      if (cmeJson) setCme(cmeJson as CmeForecastResponse);
      if (healthJson) setHealth(healthJson as HealthStatusResponse);
      if (compJson) setKpComparison(compJson);
      if (detailsJson) setFlareDetails(detailsJson);
      setSystemStatus(statusJson?.status === "updating" ? "updating" : "ready");
      const statusKpVer =
        typeof statusJson?.model_versions?.kp === "string"
          ? statusJson.model_versions.kp
          : typeof healthJson?.model_versions?.kp === "string"
            ? healthJson.model_versions.kp
            : null;
      if (statusKpVer) setKpModelVersion(statusKpVer);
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
    cme: scenarioSnapshot ? scenarioSnapshot.cme : cme,
    health,
    kpComparison: scenarioSnapshot ? scenarioSnapshot.kpComparison : kpComparison,
    flareDetails: scenarioSnapshot ? scenarioSnapshot.flareDetails : flareDetails,
    syncProgress,
    syncNotice,
    dismissSyncNotice: () => setSyncNotice(null),
    syncAuthRequired,
    syncToken,
    setSyncToken: saveSyncToken,
    systemStatus: scenarioSnapshot ? "ready" : systemStatus,
    kpModelVersion: scenarioSnapshot ? "v3_2" : kpModelVersion,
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
