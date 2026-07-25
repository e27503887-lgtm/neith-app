"use client";

// Admin paneli için Groq günlük kullanım uyarısı. Bugünkü Groq isteklerini
// (outfit_requests, engine='groq') sayar; günlük limitin %80'ine ulaşınca uyarı
// gösterir. Sadece admin sayfasında render edilir.

import { useEffect, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { supabase } from "../utils/supabase";

const GROQ_DAILY_LIMIT = 14400;
const WARN_RATIO = 0.8;

export default function AiUsageBanner() {
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    // RLS'i aşan admin-kısıtlı SECURITY DEFINER fonksiyonu (global sayım).
    supabase.rpc("groq_usage_today").then(({ data }) => {
      if (typeof data === "number") setCount(data);
    });
  }, []);

  if (count == null) return null;

  const ratio = count / GROQ_DAILY_LIMIT;
  const warn = ratio >= WARN_RATIO;

  return (
    <div
      className={`mb-6 flex items-center gap-3 border px-4 py-3 text-sm ${
        warn ? "border-accent-yellow bg-accent-yellow/10 text-ink" : "border-neutral-200 text-gray-500"
      }`}
    >
      {warn && <AlertTriangle size={16} className="text-accent-yellow shrink-0" />}
      <span>
        Groq günlük kullanım: <strong>{count.toLocaleString("tr-TR")}</strong> /{" "}
        {GROQ_DAILY_LIMIT.toLocaleString("tr-TR")} ({Math.round(ratio * 100)}%)
        {warn && " — limite yaklaşıldı, OpenRouter/kural fallback devreye girebilir."}
      </span>
    </div>
  );
}
