"use client";

import { useEffect, useState } from "react";
import { fetchApiStatus, resolveKpVersionLabel } from "@/lib/api";

export default function LiveKpVersionText() {
  const [label, setLabel] = useState("Kp v2.1");

  useEffect(() => {
    let active = true;
    void fetchApiStatus().then((st) => {
      if (!active) return;
      const ver = st?.model_versions?.kp;
      if (typeof ver === "string" && ver.trim()) {
        setLabel(resolveKpVersionLabel(ver));
      }
    });
    return () => {
      active = false;
    };
  }, []);

  return <>{label}</>;
}
