"use client";

import { useCallback, useEffect, useState } from "react";
import { format, addDays } from "date-fns";
import { supabase } from "../utils/supabase";
import WeatherCard, { type WeatherContext } from "./WeatherCard";

export type OutfitRequestPayload = {
  occasion: string;
  occasionLabel: string;
  date: string;
  weatherSummary: string | null;
  tempMax: number | null;
  budget: number | null;
  modestOnly: boolean;
};

const OCCASIONS: { key: string; label: string }[] = [
  { key: "dugun_nisan", label: "Düğün / Nişan" },
  { key: "is_gorusme", label: "İş görüşmesi" },
  { key: "ilk_bulusma", label: "İlk buluşma" },
  { key: "okul_kampus", label: "Okul / Kampüs" },
  { key: "gunluk", label: "Günlük" },
  { key: "ozel_gun", label: "Özel gün" },
];

const BUDGET_MAX = 5000;
const BUDGET_STEP = 250;

export default function OccasionStep({
  token,
  submitting,
  onSubmit,
}: {
  token: string;
  submitting: boolean;
  onSubmit: (payload: OutfitRequestPayload) => void;
}) {
  const [occasionKey, setOccasionKey] = useState<string | null>(null);
  const [freeText, setFreeText] = useState("");
  const [date, setDate] = useState(format(addDays(new Date(), 1), "yyyy-MM-dd"));
  const [budget, setBudget] = useState(0);
  const [modestOnly, setModestOnly] = useState(false);

  const [weather, setWeather] = useState<WeatherContext | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [cityInput, setCityInput] = useState("");

  const fetchWeather = useCallback(
    async (targetDate: string) => {
      setWeatherLoading(true);
      try {
        const res = await fetch(`/api/context?date=${targetDate}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) setWeather((await res.json()) as WeatherContext);
      } catch {
        setWeather(null);
      } finally {
        setWeatherLoading(false);
      }
    },
    [token]
  );

  useEffect(() => {
    void fetchWeather(date);
  }, [date, fetchWeather]);

  async function saveCity() {
    const city = cityInput.trim();
    if (!city) return;
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      await supabase.from("profiles").update({ city }).eq("id", user.id);
      await fetchWeather(date);
    }
  }

  function handleSubmit() {
    const selected = OCCASIONS.find((o) => o.key === occasionKey);
    const label = selected?.label ?? freeText.trim() ?? "";
    onSubmit({
      occasion: selected?.key ?? "serbest",
      occasionLabel: label || "Günlük",
      date,
      weatherSummary: weather?.summary_tr ?? null,
      tempMax: weather?.temp_max ?? null,
      budget: budget > 0 ? budget : null,
      modestOnly,
    });
  }

  const canSubmit = (!!occasionKey || freeText.trim().length > 0) && !submitting;

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h2 className="text-2xl text-fg mb-1">Nereye gidiyorsun?</h2>
        <p className="text-sm text-fg-muted">Etkinliği seç, gerisini bana bırak.</p>
      </div>

      {/* Etkinlik pill grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {OCCASIONS.map((o) => {
          const selected = occasionKey === o.key;
          return (
            <button
              key={o.key}
              type="button"
              onClick={() => setOccasionKey(selected ? null : o.key)}
              className={`px-3 py-3 border text-sm text-center transition-colors duration-150 ${
                selected
                  ? "bg-primary text-primary-ink border-primary"
                  : "border-white/12 text-fg-subtle hover:border-primary hover:text-fg"
              }`}
            >
              {o.label}
            </button>
          );
        })}
      </div>
      <input
        type="text"
        value={freeText}
        onChange={(e) => setFreeText(e.target.value)}
        placeholder="Ya da kendi kelimenle anlat (örn. bahçe partisi)"
        className="w-full bg-white/4 border border-white/12 rounded-md px-3 py-2.5 text-sm text-fg focus:outline-none focus:border-primary transition-colors"
      />

      {/* Tarih + hava */}
      <div className="flex flex-wrap items-center gap-4">
        <div>
          <label className="block text-xs uppercase tracking-wide text-fg-muted mb-1.5">Tarih</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="bg-white/4 border border-white/12 rounded-md px-3 py-2 text-sm text-fg focus:outline-none focus:border-primary transition-colors"
          />
        </div>
        <div className="pt-5">
          <WeatherCard context={weather} loading={weatherLoading} />
        </div>
      </div>

      {/* Şehir bilinmiyorsa manuel giriş */}
      {weather?.needs_city && (
        <div className="flex items-end gap-2">
          <div className="flex-1">
            <label className="block text-xs uppercase tracking-wide text-fg-muted mb-1.5">
              Şehrini gir (hava için)
            </label>
            <input
              type="text"
              value={cityInput}
              onChange={(e) => setCityInput(e.target.value)}
              placeholder="örn. Ankara"
              className="w-full bg-white/4 border border-white/12 rounded-md px-3 py-2 text-sm text-fg focus:outline-none focus:border-primary transition-colors"
            />
          </div>
          <button
            type="button"
            onClick={saveCity}
            className="border border-primary text-primary text-xs uppercase tracking-wide px-3 py-2 hover:bg-primary hover:text-primary-ink transition-colors"
          >
            Kaydet
          </button>
        </div>
      )}

      {/* Bütçe */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="text-xs uppercase tracking-wide text-fg-muted">Bütçe</label>
          <span className="text-xs text-primary">
            {budget > 0 ? `${budget.toLocaleString("tr-TR")} TL'ye kadar` : "Dolabımdakilerle"}
          </span>
        </div>
        <input
          type="range"
          min={0}
          max={BUDGET_MAX}
          step={BUDGET_STEP}
          value={budget}
          onChange={(e) => setBudget(Number(e.target.value))}
          className="w-full accent-primary"
        />
      </div>

      {/* Modest tercih */}
      <button
        type="button"
        onClick={() => setModestOnly((v) => !v)}
        aria-pressed={modestOnly}
        className={`self-start text-xs uppercase tracking-wide px-3 py-2 border transition-colors duration-150 ${
          modestOnly
            ? "bg-primary text-primary-ink border-primary"
            : "border-white/12 text-fg-subtle hover:border-primary hover:text-fg"
        }`}
      >
        Kapalı giyim önceliğim
      </button>

      <button
        type="button"
        disabled={!canSubmit}
        onClick={handleSubmit}
        className="btn-primary w-full disabled:opacity-50"
      >
        {submitting ? "Stilini düşünüyorum..." : "Kombinimi oluştur"}
      </button>
    </div>
  );
}
