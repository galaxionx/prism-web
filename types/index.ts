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
  kp_3h: number;
  kp_6h: number;
  kp_3h_q10?: number;
  kp_3h_q90?: number;
  kp_3h_model_version?: string;
  kp_6h_q10?: number;
  kp_6h_q90?: number;
  kp_6h_model_version?: string;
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

export interface KpPredPoint {
  time_iso: string;
  kp_pred: number;
  kp_q10?: number;
  kp_q90?: number;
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
  prism_3h: KpPredPoint[];
  prism_6h: KpPredPoint[];
  noaa_kp: NoaaKpPoint[];
  fused_alerts: FusedAlertPoint[];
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

export type SdoLayer = "aia_193" | "hmi_mag" | "physics_rgb";

export type MetricKey = "bz_gse" | "flow_speed" | "bt" | "p_dyn";

export type WindowHours = 6 | 12 | 24;

export type PollIntervalSec = 15 | 30 | 60;

export type ScenarioMode = "live" | "watch" | "severe";
