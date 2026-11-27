export interface AlertData {
  time?: string;
  storm_alert_fused?: string;
  storm_alert_3h?: string;
  storm_alert_6h?: string;
  alert_lead_category_3h?: string;
  lead_category_3h?: string;
  lead_category_6h?: string;
  [key: string]: string | number | null | undefined;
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
}

export interface FlareData {
  timestamp: string;
  flare_probability: number;
  cnn_vision_probability: number;
  risk_level: string;
  high_threshold: number;
  mx_flares_24h: number;
  mx_flares_72h: number;
  bz_p995: number;
  pil_shear_max: number;
  goes_feed_status: string;
  model_version: string;
}

export interface KpPredPoint {
  time_iso: string;
  kp_pred: number;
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
  cnn_vision_probability: number;
  risk_level: string;
  high_threshold: number;
  goes_feed_status: string;
  model_version: string;
  holdout_metrics?: {
    roc_auc?: number;
    tss?: number;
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
