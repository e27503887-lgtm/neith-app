"use client";

import { CloudSun } from "lucide-react";

export type WeatherContext = {
  city: string | null;
  date: string;
  temp_min: number | null;
  temp_max: number | null;
  precipitation_prob: number | null;
  wind: number | null;
  summary_tr: string | null;
  needs_city?: boolean;
};

export default function WeatherCard({
  context,
  loading,
}: {
  context: WeatherContext | null;
  loading: boolean;
}) {
  if (loading) {
    return (
      <div className="h-12 w-56 rounded-lg bg-white/4 border border-white/12 motion-safe:animate-pulse" />
    );
  }
  if (!context || context.summary_tr == null) return null;

  return (
    <div className="inline-flex items-center gap-2 rounded-lg border border-primary/40 bg-white/4 px-3 py-2">
      <CloudSun size={16} className="text-primary shrink-0" />
      <span className="text-xs text-fg">{context.summary_tr}</span>
    </div>
  );
}
