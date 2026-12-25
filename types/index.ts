export interface AlertData {
  time?: string;
  storm_alert_fused?: string;
  storm_alert_3h?: string;
  storm_alert_6h?: string;
  alert_lead_category_3h?: string;
  lead_category_3h?: string;
  lead_category_6h?: string;
  sep_alert?: SepData | null;
  [key: string]: string | number | SepData | null | undefined;
}

export interface TelemetryData {
  time?: string;
  flow_speed: number;
  bz_gse: number;
  p_dyn: number;
  bt: number;
  proton_density?: number | null;
  by_gsm?: number | null;
}

export interface HistoryPoint {
  time_iso: string;
  flow_speed: number;
  bz_gse: number;
  p_dyn: number;
  bt: number;
}

export interface ForecastData {
  kp_1h?: number;
  kp_1h_q10?: number;
  kp_1h_q75?: number;
  kp_1h_q90?: number;
  kp_1h_p10?: number;
  kp_1h_p75?: number;
  kp_1h_p90?: number;
  kp_1h_g1_prob?: number;
  kp_1h_g2_prob?: number;
  kp_1h_g3_prob?: number;
  kp_1h_model_version?: string;
  kp_3h: number;
  kp_6h: number;
  kp_3h_q10?: number;
  kp_3h_q75?: number;
  kp_3h_q90?: number;
  kp_3h_p10?: number;
  kp_3h_p75?: number;
  kp_3h_p90?: number;
  kp_3h_g1_prob?: number;
  kp_3h_g2_prob?: number;
  kp_3h_g3_prob?: number;
  kp_3h_model_version?: string;
  kp_6h_q10?: number;
  kp_6h_q75?: number;
  kp_6h_q90?: number;
  kp_6h_p10?: number;
  kp_6h_p75?: number;
  kp_6h_p90?: number;
  kp_6h_g1_prob?: number;
  kp_6h_g2_prob?: number;
  kp_6h_g3_prob?: number;
  kp_6h_model_version?: string;
  peak_kp_next_6h?: number;
  peak_horizon_hours?: number;
  peak_window_hours?: number;
  peak_window_label?: string;
  peak_g_scale?: string;
  max_g1_prob_6h?: number;
  max_g2_prob_6h?: number;
  max_g3_prob_6h?: number;
  inference_mode?: string;
  hp60_feed_status?: string;
  cme_gate_active?: boolean;
  cme_in_window_prob?: number;
}

export interface FlareData {
  timestamp: string;
  flare_probability: number;
  x_prob_24h?: number;
  cnn_vision_probability: number;
  risk_level: string;
  high_threshold: number;
  mx_flares_24h: number;
  mx_flares_72h: number;
  bz_p995: number;
  pil_shear_max: number;
  pil_core_area?: number;
  pil_clean_p995?: number;
  xrs_background_class?: string;
  xrs_hardness_ratio?: number;
  srs_max_mag_class?: string;
  goes_feed_status: string;
  model_version: string;
  flare_model_version?: string;
  inference_mode?: string;
}

export interface SepData {
  timestamp: string;
  p10_current_pfu: number;
  current_s_scale: string;
  s1_prob_6h: number;
  s1_prob_24h: number;
  predicted_peak_pfu_24h: number;
  predicted_s_scale_24h: string;
  parker_west_conn?: number;
  p10_excess_14d?: number;
  alert_level: string;
  inference_mode?: string;
  model_version?: string;
  holdout_metrics?: {
    s1_6h_roc_auc?: number;
    s1_24h_roc_auc?: number;
    all_6h?: { roc_auc?: number; pr_auc?: number; tss_best?: number };
    all_24h?: { roc_auc?: number; pr_auc?: number; tss_best?: number };
    [key: string]: unknown;
  };
}

export interface CmeEvent {
  cme_id: string;
  start_time: string;
  time21_5: string | null;
  speed: number;
  half_angle: number;
  latitude: number;
  longitude: number;
  alpha: number;
  hit_margin: number;
  cme_type: string;
  is_halo: boolean;
  impact_probability: number;
  earth_directed?: boolean;
  in_transit?: boolean;
  arrival_window_open?: boolean;
  eta_mode: "tier2_enlil_consensus" | "tier1_zero_enlil" | string;
  eta_tier1_hrs: number;
  eta_tier2_hrs: number | null;
  eta_used_hrs: number;
  eta_q10_hrs: number;
  eta_q90_hrs: number;
  predicted_arrival_utc: string;
  arrival_q10_utc: string;
  arrival_q90_utc: string;
  hours_to_arrival: number;
  status: string;
  enlil_eta_hrs: number | null;
  enlil_arrival_utc: string | null;
  enlil_kp_max: number | null;
  enlil_is_gb: boolean | null;
  predicted_peak_kp: number;
  peak_kp_q10: number;
  peak_kp_q90: number;
  predicted_g_scale: string;
  g1_prob_e2e: number;
  g2_prob_e2e: number;
  in_flight_cnt: number;
  will_overtake: boolean;
  parent_flare_class: string | null;
}

export interface CmeHoldoutMetrics {
  n_cmes?: number;
  n_hits?: number;
  n_enlil_paired?: number;
  impact_roc_auc?: number;
  impact_pr_auc?: number;
  impact_brier?: number;
  eta_t1_mae_hrs?: number;
  eta_t1_rmse_hrs?: number;
  eta_t2_mae_hrs?: number;
  eta_t2_rmse_hrs?: number;
  enlil_baseline_mae_hrs?: number;
  enlil_baseline_rmse_hrs?: number;
  kp_t1_mae?: number;
  kp_t2_mae?: number;
  kp_t2_rmse?: number;
  enlil_baseline_kp_mae?: number;
  e2e_g1_roc_auc?: number;
  e2e_g2_roc_auc?: number;
  conformal_cov_eta_t1?: number;
  conformal_cov_eta_t2?: number;
  conformal_cov_kp?: number;
  [key: string]: number | undefined;
}

export interface CmeForecastResponse {
  timestamp: string;
  model_version: string;
  inference_mode: string;
  donki_feed_status: "OK" | "CACHED" | "DEGRADED" | "UNKNOWN" | string;
  carrington_27d_ready: boolean;
  active_cme_count_7d: number;
  earth_directed_count: number;
  in_transit_count: number;
  arrival_window_open_count?: number;
  active_max_impact_probability?: number;
  max_impact_probability: number;
  max_impact_probability_7d?: number;
  max_g1_prob_72h: number;
  max_g2_prob_72h: number;
  max_predicted_kp_72h: number;
  max_predicted_g_scale: string;
  next_arrival_utc: string | null;
  next_arrival_hours: number | null;
  next_arrival_q10_utc: string | null;
  next_arrival_q90_utc: string | null;
  next_arrival_cme_id: string | null;
  alert_level: "LOW" | "WATCH" | "WARNING" | "SEVERE" | string;
  advisory_label?: string;
  holdout_metrics?: CmeHoldoutMetrics;
  events: CmeEvent[];
}

export interface HealthStatusResponse {
  status: string;
  version: string;
  runtime_mode: "api-only" | "full-keras" | string;
  model_versions: {
    kp?: string;
    flare?: string;
    sep?: string;
    cme?: "v1_2" | "off" | string;
    [key: string]: string | undefined;
  };
  triad_models_present?: Record<string, boolean>;
  [key: string]: unknown;
}

export interface KpPredPoint {
  time_iso: string;
  kp_pred: number;
  kp_q10?: number;
  kp_q75?: number;
  kp_q90?: number;
  g1_prob?: number;
  g2_prob?: number;
  g3_prob?: number;
}

export interface NoaaKpPoint {
  time_iso: string;
  kp: number;
  observed?: string | null;
  noaa_scale?: string | null;
}

export interface FusedAlertPoint {
  time_iso: string;
  storm_alert_fused: string;
  alert_lead_category_3h?: string | null;
  lead_category_6h?: string | null;
}

export interface KpComparisonData {
  prism_1h?: KpPredPoint[];
  prism_3h: KpPredPoint[];
  prism_6h: KpPredPoint[];
  noaa_kp: NoaaKpPoint[];
  fused_alerts: FusedAlertPoint[];
  peak_kp_next_6h?: number;
  peak_horizon_hours?: number;
  peak_window_hours?: number;
  peak_window_label?: string;
  peak_g_scale?: string;
  max_g1_prob_6h?: number;
  max_g2_prob_6h?: number;
  max_g3_prob_6h?: number;
}

export interface FlareEvent {
  begin_time: string;
  class_type: string;
  is_x: boolean;
  score: number;
}

export interface FlareDetailsData {
  timestamp: string;
  flare_probability: number;
  x_prob_24h?: number;
  cnn_vision_probability: number;
  risk_level: string;
  high_threshold: number;
  goes_feed_status: string;
  model_version: string;
  flare_model_version?: string;
  inference_mode?: string;
  xrs_background_class?: string;
  xrs_hardness_ratio?: number;
  srs_max_mag_class?: string;
  pil_core_area?: number;
  pil_clean_p995?: number;
  holdout_metrics?: {
    roc_auc?: number;
    pr_auc?: number;
    tss?: number;
    tss_best?: number;
    hss?: number;
    brier?: number;
  };
  physics?: Record<string, number>;
  persistence?: Record<string, number>;
  contributions?: Record<string, number>;
  recent_events?: FlareEvent[];
}

export interface SyncProgress {
  running: boolean;
  status: "idle" | "running" | "ready" | "error";
  step: number;
  total_steps: number;
  current_step: string;
  error: string | null;
  last_completed_at: string | null;
  ml_worker_status?:
    | "idle"
    | "local"
    | "pending"
    | "dispatching"
    | "dispatched"
    | "missing_config"
    | "failed"
    | "not_requested"
    | null;
  ml_worker_error?: string | null;
}

export interface SystemStatus {
  status: "ready" | "updating" | "offline";
}

export interface SystemStatusResponse {
  status: "ready" | "updating" | string;
  model_versions?: {
    kp?: string;
    flare?: string;
    sep?: string;
    cme?: string;
    [key: string]: string | undefined;
  };
}

export type SdoLayer = "aia_193" | "hmi_mag" | "physics_rgb";

export type MetricKey = "bz_gse" | "flow_speed" | "bt" | "p_dyn";

export type WindowHours = 6 | 12 | 24;

export type PollIntervalSec = 15 | 30 | 60;

export type ScenarioMode = "live" | "watch" | "severe";
