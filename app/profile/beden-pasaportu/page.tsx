"use client";

// Beden Pasaportu sihirbazı (Faz 4, Aşama 2) — 3 adımlı, opsiyonel, açık onaylı.
// HASSAS veri: yalnızca kullanıcının kendisi için (RLS). Baskı/dark pattern YOK.
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { supabase } from "../../utils/supabase";
import { CATEGORIES } from "@/lib/categories";
import BodySilhouettePicker from "../../components/BodySilhouettePicker";
import {
  loadPassport,
  savePassport,
  deletePassport,
  emptyPassport,
  FIT_PREFERENCE_OPTIONS,
  VERDICT_OPTIONS,
  POPULAR_BRANDS,
  MAX_REFERENCE_GARMENTS,
  type BodyPassport,
  type ReferenceGarment,
  type Verdict,
} from "@/lib/bodyPassport";

type WardrobeItem = { id: string; label: string | null; category: string | null };

const inputCls =
  "w-full min-h-11 rounded-xl border border-white/8 bg-white/4 px-3 text-sm text-fg transition-colors duration-150 focus:border-primary outline-none";
const labelCls = "block text-sm font-medium text-fg-body mb-1";

export default function BodyPassportPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [step, setStep] = useState(1);
  const [p, setP] = useState<BodyPassport>(emptyPassport());
  const [wardrobe, setWardrobe] = useState<WardrobeItem[]>([]);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  // Adım 3 taslak referans giysi
  const [draft, setDraft] = useState<ReferenceGarment>({
    brand: "",
    category: "ust_giyim",
    size: "",
    verdict: "tam_oldu",
  });

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) {
        router.push("/login");
        return;
      }
      setUser(data.user);

      // Mevcut pasaport
      const existing = await loadPassport(data.user.id);
      // Profildeki beden/vücut tipi verisini ön-doldurma kaynağı olarak kullan
      const { data: profile } = await supabase
        .from("profiles")
        .select("size_top, size_bottom, size_shoe, body_type")
        .eq("id", data.user.id)
        .single();

      const base = existing ?? emptyPassport();
      setP({
        ...base,
        body_type: base.body_type ?? (profile?.body_type ?? null),
        usual_sizes: base.usual_sizes ?? {
          ust: profile?.size_top ?? undefined,
          alt: profile?.size_bottom ?? undefined,
          ayakkabi: profile?.size_shoe ? String(profile.size_shoe) : undefined,
        },
      });

      // Dolabım'dan hızlı seçim için parçalar
      const { data: items } = await supabase
        .from("wardrobe_items")
        .select("id, label, category")
        .eq("user_id", data.user.id)
        .limit(20);
      if (items) setWardrobe(items as WardrobeItem[]);

      setCheckingAuth(false);
    });
  }, [router]);

  function setSize(key: "ust" | "alt" | "ayakkabi", val: string) {
    setP((prev) => ({ ...prev, usual_sizes: { ...prev.usual_sizes, [key]: val } }));
  }

  const refs = p.reference_garments ?? [];
  const canAddRef = refs.length < MAX_REFERENCE_GARMENTS;

  function addRef() {
    if (!draft.brand.trim() || !draft.size.trim() || !canAddRef) return;
    setP((prev) => ({
      ...prev,
      reference_garments: [...(prev.reference_garments ?? []), draft],
    }));
    setDraft({ brand: "", category: "ust_giyim", size: "", verdict: "tam_oldu" });
  }

  function removeRef(i: number) {
    setP((prev) => ({
      ...prev,
      reference_garments: (prev.reference_garments ?? []).filter((_, j) => j !== i),
    }));
  }

  async function handleSave() {
    if (!user) return;
    setSaving(true);
    setError("");
    const { error: saveErr } = await savePassport(user.id, p);
    setSaving(false);
    if (saveErr) {
      setError("Kaydedilemedi: " + saveErr);
      return;
    }
    setSaved(true);

    // "Beden Ustası" rozeti: pasaport yeterince doluysa. Duplicate insert
    // yok sayılır (tekrar bildirim düşmez). RLS engellerse sessiz geçer.
    const completed =
      !!p.body_type &&
      !!(p.usual_sizes && Object.keys(p.usual_sizes).length) &&
      (p.reference_garments?.length ?? 0) >= 1;
    if (completed) {
      supabase
        .from("badges")
        .upsert(
          { user_id: user.id, badge_key: "beden_ustasi" },
          { onConflict: "user_id,badge_key", ignoreDuplicates: true },
        )
        .then(() => {});
    }
  }

  async function handleDelete() {
    if (!user) return;
    if (!window.confirm("Beden Pasaportun tamamen silinecek. Emin misin?")) return;
    setSaving(true);
    const { error: delErr } = await deletePassport(user.id);
    setSaving(false);
    if (delErr) {
      setError("Silinemedi: " + delErr);
      return;
    }
    setP(emptyPassport());
    setSaved(false);
    setError("");
    window.alert("Beden Pasaportun silindi.");
  }

  if (checkingAuth) return null;

  return (
    <main className="min-h-screen bg-canvas px-4 pb-24 pt-20 md:px-6 md:pt-24">
      <div className="max-w-lg mx-auto">
        <h1 className="text-2xl text-fg mb-1">Beden Pasaportum</h1>
        <p className="text-sm text-fg-muted mb-4">
          Bu bilgiler <b>yalnızca sana beden önerisi</b> yapmak için kullanılır,
          profilinde kimseye gösterilmez. İstediğin adımı atlayabilirsin.
        </p>

        {/* İlerleme */}
        <div className="flex items-center gap-2 mb-6">
          {[1, 2, 3].map((s) => (
            <div
              key={s}
              className={`h-1.5 flex-1 rounded-full transition-colors ${
                s <= step ? "bg-primary" : "bg-white/6"
              }`}
            />
          ))}
        </div>

        {error && <p className="text-danger text-sm mb-4">{error}</p>}
        {saved && (
          <p className="text-success text-sm mb-4">
            Pasaportun kaydedildi! Artık ürün sayfalarında sana özel öneri göreceksin.
          </p>
        )}

        {/* ADIM 1 — Temel */}
        {step === 1 && (
          <section className="space-y-5">
            <h2 className="font-medium text-fg">Adım 1 — Temel</h2>
            <div>
              <label className={labelCls}>Boy (cm)</label>
              <input
                type="number"
                min={120}
                max={230}
                value={p.height_cm ?? ""}
                onChange={(e) =>
                  setP({ ...p, height_cm: e.target.value ? Number(e.target.value) : null })
                }
                className={inputCls}
                placeholder="örn. 168"
              />
            </div>
            <div>
              <label className={labelCls}>
                Kilo (kg) <span className="text-fg-subtle">— atlayabilirsin</span>
              </label>
              <input
                type="number"
                min={30}
                max={250}
                value={p.weight_kg ?? ""}
                onChange={(e) =>
                  setP({ ...p, weight_kg: e.target.value ? Number(e.target.value) : null })
                }
                className={inputCls}
                placeholder="isteğe bağlı"
              />
            </div>
            <BodySilhouettePicker
              value={p.body_type}
              onChange={(v) => setP({ ...p, body_type: v })}
            />
          </section>
        )}

        {/* ADIM 2 — Alışkanlık */}
        {step === 2 && (
          <section className="space-y-5">
            <h2 className="font-medium text-fg">Adım 2 — Genelde giydiğin bedenler</h2>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className={labelCls}>Üst</label>
                <input
                  value={p.usual_sizes?.ust ?? ""}
                  onChange={(e) => setSize("ust", e.target.value)}
                  className={inputCls}
                  placeholder="M"
                />
              </div>
              <div>
                <label className={labelCls}>Alt</label>
                <input
                  value={p.usual_sizes?.alt ?? ""}
                  onChange={(e) => setSize("alt", e.target.value)}
                  className={inputCls}
                  placeholder="38"
                />
              </div>
              <div>
                <label className={labelCls}>Ayakkabı</label>
                <input
                  value={p.usual_sizes?.ayakkabi ?? ""}
                  onChange={(e) => setSize("ayakkabi", e.target.value)}
                  className={inputCls}
                  placeholder="39"
                />
              </div>
            </div>
            <div>
              <label className={labelCls}>Kalıp tercihi</label>
              <div className="flex flex-wrap gap-2">
                {FIT_PREFERENCE_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setP({ ...p, fit_preference: opt.value })}
                    className={`px-4 py-2 text-sm rounded-full border transition-colors ${
                      p.fit_preference === opt.value
                        ? "border-primary bg-primary text-primary-ink"
                        : "border-white/8 text-fg-muted hover:border-white/12 hover:text-fg"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* ADIM 3 — Referans giysi */}
        {step === 3 && (
          <section className="space-y-5">
            <h2 className="font-medium text-fg">Adım 3 — Referans giysi</h2>
            <p className="text-sm text-fg-muted">
              Dolabından iyi bildiğin bir parçayı ekle — önerinin kalbi bu.
              (En fazla {MAX_REFERENCE_GARMENTS} parça.)
            </p>

            {/* Eklenenler */}
            {refs.length > 0 && (
              <ul className="space-y-2">
                {refs.map((r, i) => (
                  <li
                    key={i}
                    className="flex items-center justify-between border border-white/6 rounded-lg px-3 py-2 text-sm"
                  >
                    <span>
                      <b>{r.brand}</b> · {CATEGORIES.find((c) => c.value === r.category)?.label ?? r.category} · {r.size} ·{" "}
                      {VERDICT_OPTIONS.find((v) => v.value === r.verdict)?.label}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeRef(i)}
                      className="text-danger hover:text-danger"
                    >
                      ✕
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {/* Dolabımdan hızlı seçim (kategori ön-doldurma) */}
            {wardrobe.length > 0 && canAddRef && (
              <div>
                <p className="text-xs text-fg-muted mb-1">Dolabımdan hızlı seç:</p>
                <div className="flex flex-wrap gap-2">
                  {wardrobe
                    .filter((w) => w.category)
                    .slice(0, 8)
                    .map((w) => (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() =>
                          setDraft((d) => ({ ...d, category: w.category as string }))
                        }
                        className="inline-flex min-h-11 items-center rounded-xl border border-white/8 px-3 text-xs text-fg-muted transition-colors duration-150 ease-in-out hover:border-white/12 hover:text-fg"
                      >
                        {w.label || CATEGORIES.find((c) => c.value === w.category)?.label}
                      </button>
                    ))}
                </div>
              </div>
            )}

            {/* Taslak ekleme formu */}
            {canAddRef ? (
              <div className="border border-dashed border-white/10 rounded-xl p-4 space-y-3">
                <div>
                  <label className={labelCls}>Marka</label>
                  <input
                    list="brand-suggestions"
                    value={draft.brand}
                    onChange={(e) => setDraft({ ...draft, brand: e.target.value })}
                    className={inputCls}
                    placeholder="örn. Zara"
                  />
                  <datalist id="brand-suggestions">
                    {POPULAR_BRANDS.map((b) => (
                      <option key={b} value={b} />
                    ))}
                  </datalist>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={labelCls}>Kategori</label>
                    <select
                      value={draft.category}
                      onChange={(e) => setDraft({ ...draft, category: e.target.value })}
                      className={inputCls}
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c.value} value={c.value}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={labelCls}>Beden</label>
                    <input
                      value={draft.size}
                      onChange={(e) => setDraft({ ...draft, size: e.target.value })}
                      className={inputCls}
                      placeholder="M / 38"
                    />
                  </div>
                </div>
                <div>
                  <label className={labelCls}>Sonuç</label>
                  <div className="flex gap-2">
                    {VERDICT_OPTIONS.map((v) => (
                      <button
                        key={v.value}
                        type="button"
                        onClick={() => setDraft({ ...draft, verdict: v.value as Verdict })}
                        className={`flex-1 px-3 py-2 text-sm rounded-lg border transition-colors ${
                          draft.verdict === v.value
                            ? "border-primary bg-primary text-primary-ink"
                            : "border-white/8 text-fg-muted hover:border-white/12 hover:text-fg"
                        }`}
                      >
                        {v.label}
                      </button>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={addRef}
                  disabled={!draft.brand.trim() || !draft.size.trim()}
                  className="w-full bg-fg text-primary-ink py-2 rounded-lg text-sm font-medium disabled:opacity-40"
                >
                  + Parçayı ekle
                </button>
              </div>
            ) : (
              <p className="text-sm text-fg-muted">
                En fazla {MAX_REFERENCE_GARMENTS} referans giysi ekleyebilirsin.
              </p>
            )}
          </section>
        )}

        {/* Navigasyon */}
        <div className="flex items-center justify-between mt-8">
          <button
            type="button"
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            disabled={step === 1}
            className="text-sm text-fg-muted disabled:opacity-30"
          >
            ← Geri
          </button>

          {step < 3 ? (
            <button
              type="button"
              onClick={() => setStep((s) => s + 1)}
              className="bg-primary text-primary-ink px-5 py-2 rounded-full text-sm font-medium"
            >
              Devam →
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="bg-primary text-primary-ink px-5 py-2 rounded-full text-sm font-medium disabled:opacity-50"
            >
              {saving ? "Kaydediliyor..." : "Pasaportu Kaydet"}
            </button>
          )}
        </div>

        {/* Gizlilik + Verilerimi sil */}
        <div className="mt-12 pt-6 border-t border-white/6">
          <button
            type="button"
            onClick={handleDelete}
            className="text-sm text-danger hover:text-danger underline"
          >
            Verilerimi sil
          </button>
          <p className="text-xs text-fg-subtle mt-2">
            Silme işlemi kalıcıdır (hard delete). Verilerin hiçbir yerde
            yedeklenmez ve kimseyle paylaşılmaz.
          </p>
        </div>
      </div>
    </main>
  );
}
