"use client";

export interface ArcGaugeProps {
  ratio: number;
  valueText: string;
  subText: string;
  strokeColor: string;
  markerRatio?: number;
  ticks?: number;
  activePulse?: boolean;
}

export default function ArcGauge({
  ratio,
  valueText,
  subText,
  strokeColor,
  markerRatio,
  ticks = 9,
  activePulse = false,
}: ArcGaugeProps) {
  const safeRatio = Number.isFinite(ratio) ? ratio : 0;
  const clamped = Math.min(1, Math.max(0, safeRatio));
  const r = 44;
  const cx = 60;
  const cy = 56;
  const semiCircumference = Math.PI * r;
  const dashOffset = semiCircumference * (1 - clamped);

  const tipAngle = Math.PI * (1 - clamped);
  const tipX = cx + r * Math.cos(tipAngle);
  const tipY = cy - r * Math.sin(tipAngle);

  let markerX = 0;
  let markerY = 0;
  if (markerRatio != null && Number.isFinite(markerRatio)) {
    const angle = Math.PI * (1 - Math.min(1, Math.max(0, markerRatio)));
    markerX = cx + r * Math.cos(angle);
    markerY = cy - r * Math.sin(angle);
  }

  const tickMarks = Array.from({ length: ticks + 1 }, (_, i) => {
    const t = i / ticks;
    const angle = Math.PI * (1 - t);
    const rInner = r - 7;
    const rOuter = r - 4.5;
    return {
      x1: cx + rInner * Math.cos(angle),
      y1: cy - rInner * Math.sin(angle),
      x2: cx + rOuter * Math.cos(angle),
      y2: cy - rOuter * Math.sin(angle),
    };
  });

  return (
    <div className="relative flex w-[124px] shrink-0 flex-col items-center">
      <svg viewBox="0 0 120 72" className="w-full overflow-visible">
        {tickMarks.map((tick, idx) => (
          <line
            key={idx}
            x1={tick.x1}
            y1={tick.y1}
            x2={tick.x2}
            y2={tick.y2}
            stroke="rgba(148, 163, 184, 0.28)"
            strokeWidth={idx % 3 === 0 ? "1.2" : "0.7"}
            strokeLinecap="round"
          />
        ))}

        <path
          d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
          fill="none"
          stroke="rgba(148, 163, 184, 0.14)"
          strokeWidth="8"
          strokeLinecap="round"
        />

        <path
          d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
          fill="none"
          stroke={strokeColor}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={semiCircumference}
          strokeDashoffset={dashOffset}
          style={{
            transition: "stroke-dashoffset 700ms cubic-bezier(0.22, 1, 0.36, 1)",
            filter: `drop-shadow(0 0 10px ${strokeColor}80)`,
          }}
        />

        {markerRatio != null && Number.isFinite(markerRatio) && (
          <circle
            cx={markerX}
            cy={markerY}
            r="3"
            fill="#f8fafc"
            stroke="#0f172a"
            strokeWidth="1.5"
          />
        )}

        {clamped > 0.01 && (
          <g>
            {activePulse && (
              <circle
                cx={tipX}
                cy={tipY}
                r="6"
                fill={strokeColor}
                opacity="0.3"
                className="animate-pulse"
              />
            )}
            <circle
              cx={tipX}
              cy={tipY}
              r="2.8"
              fill="#ffffff"
              stroke={strokeColor}
              strokeWidth="2"
            />
          </g>
        )}
      </svg>

      <div className="-mt-7 text-center">
        <div className="text-lg font-bold tracking-tight text-white tabular-nums">
          {valueText}
        </div>
        <div className="text-[9px] font-semibold tracking-widest text-slate-400">
          {subText}
        </div>
      </div>
    </div>
  );
}
