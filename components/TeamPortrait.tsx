"use client";

import { useState } from "react";

interface TeamPortraitProps {
  src: string;
  alt: string;
  fallbackText: string;
  shape?: "circle" | "rounded";
  tone?: "amber" | "sky" | "purple";
  className?: string;
  imgClassName?: string;
}

const TONE_CLASSES: Record<NonNullable<TeamPortraitProps["tone"]>, string> = {
  amber:
    "border-amber-400/40 bg-gradient-to-br from-amber-500/20 via-slate-900 to-sky-500/15 text-amber-200",
  sky: "border-sky-400/40 bg-gradient-to-br from-sky-500/20 via-slate-900 to-indigo-500/15 text-sky-200",
  purple:
    "border-violet-400/40 bg-gradient-to-br from-violet-500/20 via-slate-900 to-sky-500/20 text-violet-200",
};

export default function TeamPortrait({
  src,
  alt,
  fallbackText,
  shape = "rounded",
  tone = "sky",
  className = "h-20 w-20",
  imgClassName = "h-full w-full object-cover",
}: TeamPortraitProps) {
  const [failed, setFailed] = useState(false);
  const shapeClass = shape === "circle" ? "rounded-full" : "rounded-2xl";

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex shrink-0 items-center justify-center border font-bold tracking-wider uppercase shadow-inner ${shapeClass} ${TONE_CLASSES[tone]} ${className}`}
      >
        <span>{fallbackText}</span>
      </div>
    );
  }

  return (
    <div
      className={`shrink-0 overflow-hidden border border-slate-700/80 bg-slate-950 shadow-lg ${shapeClass} ${className}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        onError={() => setFailed(true)}
        className={imgClassName}
      />
    </div>
  );
}
