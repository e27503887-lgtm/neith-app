"use client";

import { useState } from "react";
import { supabase } from "@/app/utils/supabase";
import {
  saveCelebration,
  type BirthdayConfig,
  type BirthdayQuestion,
} from "@/lib/birthday-config";

// Gizli builder — /kutlama/hazirla. Auth YOK (gizli URL). İçeriği Supabase'e
// yazar, sonunda paylaşılabilir kutlama linkini verir. Bu sayfa da izole
// /kutlama route'unda olduğu için site chrome'u görünmez.

const BUCKET = "birthday";

function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/ğ/g, "g").replace(/ü/g, "u").replace(/ş/g, "s")
    .replace(/ı/g, "i").replace(/ö/g, "o").replace(/ç/g, "c")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const emptyQuestion = (): BirthdayQuestion => ({
  q: "",
  options: ["", "", ""],
  correct: 0,
  wrongNote: "",
  rightNote: "",
});

type PhotoRow = { file: File | null; caption: string };

const label: React.CSSProperties = {
  display: "block",
  fontFamily: "var(--bd-title)",
  fontSize: "1.3rem",
  margin: "1.4rem 0 0.4rem",
};
const input: React.CSSProperties = {
  width: "100%",
  padding: "0.6rem 0.7rem",
  fontSize: "1.05rem",
  fontFamily: "var(--bd-body)",
  border: "2px solid var(--bd-ink)",
  borderRadius: 6,
  background: "var(--bd-note)",
  color: "var(--bd-ink)",
};

export default function BuilderPage() {
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [name, setName] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [celebrationDate, setCelebrationDate] = useState("");
  const [message, setMessage] = useState("");
  const [questions, setQuestions] = useState<BirthdayQuestion[]>([emptyQuestion()]);
  const [memories, setMemories] = useState<string[]>([""]);
  const [photos, setPhotos] = useState<PhotoRow[]>([]);
  const [songFile, setSongFile] = useState<File | null>(null);
  const [songTitle, setSongTitle] = useState("");
  const [songArtist, setSongArtist] = useState("");

  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);

  const songTooBig = songFile ? songFile.size > 5 * 1024 * 1024 : false;

  function setQ(i: number, patch: Partial<BirthdayQuestion>) {
    setQuestions((qs) => qs.map((q, j) => (j === i ? { ...q, ...patch } : q)));
  }
  function setOption(qi: number, oi: number, val: string) {
    setQuestions((qs) =>
      qs.map((q, j) =>
        j === qi ? { ...q, options: q.options.map((o, k) => (k === oi ? val : o)) } : q,
      ),
    );
  }

  async function uploadFile(file: File, path: string): Promise<string> {
    const { error: upErr } = await supabase.storage
      .from(BUCKET)
      .upload(path, file, { upsert: true });
    if (upErr) throw new Error(`Yükleme hatası (${path}): ${upErr.message}`);
    return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setResultUrl(null);

    const finalSlug = slug.trim() || slugify(name);
    if (!finalSlug) return setError("Bir slug (gizli adres) gerekli.");
    if (!name.trim()) return setError("İsim gerekli.");
    if (!birthDate) return setError("Doğum tarihi gerekli.");
    if (songFile && songTooBig)
      return setError(
        "Şarkı dosyası 5 MB'ı aşıyor. Lütfen sıkıştır (ör. 128 kbps mp3) ve tekrar dene.",
      );

    setBusy(true);
    try {
      // Fotoğrafları yükle
      setProgress("Fotoğraflar yükleniyor...");
      const uploadedPhotos = [];
      let idx = 0;
      for (const p of photos) {
        if (!p.file) continue;
        const ext = p.file.name.split(".").pop() || "jpg";
        const url = await uploadFile(
          p.file,
          `${finalSlug}/photos/${Date.now()}-${idx}.${ext}`,
        );
        uploadedPhotos.push({ url, caption: p.caption.trim() });
        idx++;
      }

      // Şarkıyı yükle
      let song: BirthdayConfig["song"] = null;
      if (songFile) {
        setProgress("Şarkı yükleniyor...");
        const ext = songFile.name.split(".").pop() || "mp3";
        const url = await uploadFile(songFile, `${finalSlug}/song.${ext}`);
        song = { url, title: songTitle.trim(), artist: songArtist.trim() };
      }

      setProgress("Kaydediliyor...");
      const config: BirthdayConfig = {
        slug: finalSlug,
        name: name.trim(),
        birthDate,
        celebrationDate: celebrationDate || birthDate,
        message: message.trim(),
        questions: questions
          .filter((q) => q.q.trim())
          .map((q) => ({ ...q, options: q.options.map((o) => o.trim()) })),
        memories: memories.map((m) => m.trim()).filter(Boolean),
        photos: uploadedPhotos,
        song,
      };

      const { error: saveErr } = await saveCelebration(config);
      if (saveErr) throw new Error(saveErr);

      setResultUrl(`${window.location.origin}/kutlama/${finalSlug}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Bilinmeyen hata.");
    } finally {
      setBusy(false);
      setProgress("");
    }
  }

  if (resultUrl) {
    return (
      <div style={{ maxWidth: 560, margin: "0 auto", padding: "4rem 1.2rem", textAlign: "center" }}>
        <div className="bd-card bd-washi" style={{ ["--bd-rot" as string]: "-1deg" }}>
          <div style={{ fontSize: "3rem" }}>🎉</div>
          <h1 className="bd-title" style={{ fontSize: "2.2rem" }}>Hazır!</h1>
          <p style={{ margin: "0.8rem 0", fontSize: "1.1rem" }}>
            Sürpriz linkin aşağıda. Arkadaşına bunu gönder:
          </p>
          <a
            href={resultUrl}
            style={{
              display: "block",
              wordBreak: "break-all",
              padding: "0.8rem",
              background: "var(--bd-honey)",
              border: "2px solid var(--bd-ink)",
              borderRadius: 6,
              fontSize: "1.05rem",
              marginBottom: "1rem",
              color: "var(--bd-ink)",
            }}
          >
            {resultUrl}
          </a>
          <button
            className="bd-btn"
            onClick={() => navigator.clipboard?.writeText(resultUrl)}
          >
            Linki Kopyala 📋
          </button>
          <p style={{ marginTop: "1.2rem", fontSize: "0.95rem", opacity: 0.7 }}>
            Aynı slug ile buraya dönüp tekrar kaydedersen içerik güncellenir.
          </p>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} style={{ maxWidth: 640, margin: "0 auto", padding: "2.5rem 1.2rem 5rem" }}>
      <h1 className="bd-title" style={{ fontSize: "2.6rem", textAlign: "center" }}>
        Kutlama Hazırla 🎂
      </h1>
      <p style={{ textAlign: "center", opacity: 0.75, marginBottom: "1rem" }}>
        Formu doldur, sonunda paylaşılabilir gizli link al.
      </p>

      <label style={label}>Kutlanan kişinin adı</label>
      <input
        style={input}
        value={name}
        onChange={(e) => {
          setName(e.target.value);
          if (!slugTouched) setSlug(slugify(e.target.value));
        }}
        placeholder="Örn. Zeynep"
      />

      <label style={label}>Gizli adres (slug)</label>
      <input
        style={input}
        value={slug}
        onChange={(e) => {
          setSlugTouched(true);
          setSlug(slugify(e.target.value));
        }}
        placeholder="ornek-slug"
      />
      <small style={{ opacity: 0.7 }}>
        Link: /kutlama/{slug || "..."} — tahmin edilmesin diye özgün seç.
      </small>

      <label style={label}>Doğum tarihi (yaş için)</label>
      <input style={input} type="date" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} />

      <label style={label}>Kutlamanın açılacağı tarih</label>
      <input
        style={input}
        type="date"
        value={celebrationDate}
        onChange={(e) => setCelebrationDate(e.target.value)}
      />
      <small style={{ opacity: 0.7 }}>
        Bu tarihten önce sayfa sadece geri sayım gösterir. Boş bırakırsan doğum
        tarihi kullanılır.
      </small>

      <label style={label}>Kutlama mesajı</label>
      <textarea
        style={{ ...input, minHeight: 110, resize: "vertical" }}
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        placeholder="2-4 cümlelik kişisel mesajın... (imza otomatik: — Eren)"
      />

      {/* SORULAR */}
      <h2 className="bd-title" style={{ fontSize: "1.8rem", marginTop: "2rem" }}>
        Anket Soruları 📝
      </h2>
      {questions.map((q, i) => (
        <div
          key={i}
          className="bd-dashed"
          style={{ padding: "1rem", marginTop: "1rem", background: "var(--bd-note)" }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <b>Soru {i + 1}</b>
            {questions.length > 1 && (
              <button
                type="button"
                onClick={() => setQuestions((qs) => qs.filter((_, j) => j !== i))}
                style={{ background: "none", border: "none", color: "var(--bd-brick)", fontSize: "1.2rem" }}
              >
                ✕ sil
              </button>
            )}
          </div>
          <input
            style={{ ...input, marginTop: "0.5rem" }}
            value={q.q}
            onChange={(e) => setQ(i, { q: e.target.value })}
            placeholder="Soru metni"
          />
          {q.options.map((o, oi) => (
            <input
              key={oi}
              style={{ ...input, marginTop: "0.4rem" }}
              value={o}
              onChange={(e) => setOption(i, oi, e.target.value)}
              placeholder={`Seçenek ${String.fromCharCode(97 + oi)}`}
            />
          ))}
          <label style={{ ...label, fontSize: "1rem" }}>Doğru cevap</label>
          <select
            style={input}
            value={q.correct}
            onChange={(e) => setQ(i, { correct: Number(e.target.value) })}
          >
            <option value={0}>a</option>
            <option value={1}>b</option>
            <option value={2}>c</option>
            <option value={-1}>Hepsi doğru (şaka sorusu)</option>
          </select>
          <input
            style={{ ...input, marginTop: "0.5rem" }}
            value={q.wrongNote}
            onChange={(e) => setQ(i, { wrongNote: e.target.value })}
            placeholder="Yanlış cevap esprisi"
          />
          <input
            style={{ ...input, marginTop: "0.4rem" }}
            value={q.rightNote}
            onChange={(e) => setQ(i, { rightNote: e.target.value })}
            placeholder="Doğru cevap tepkisi"
          />
        </div>
      ))}
      <button
        type="button"
        className="bd-btn"
        style={{ marginTop: "1rem", fontSize: "1rem", padding: "0.5rem 1rem" }}
        onClick={() => setQuestions((qs) => [...qs, emptyQuestion()])}
      >
        + Soru ekle
      </button>

      {/* ANILAR */}
      <h2 className="bd-title" style={{ fontSize: "1.8rem", marginTop: "2rem" }}>
        Anılar / İç Şakalar 📔
      </h2>
      {memories.map((m, i) => (
        <div key={i} style={{ display: "flex", gap: 8, marginTop: "0.5rem" }}>
          <input
            style={input}
            value={m}
            onChange={(e) => setMemories((ms) => ms.map((x, j) => (j === i ? e.target.value : x)))}
            placeholder="Kısa bir anı..."
          />
          {memories.length > 1 && (
            <button
              type="button"
              onClick={() => setMemories((ms) => ms.filter((_, j) => j !== i))}
              style={{ background: "none", border: "none", color: "var(--bd-brick)", fontSize: "1.2rem" }}
            >
              ✕
            </button>
          )}
        </div>
      ))}
      <button
        type="button"
        className="bd-btn"
        style={{ marginTop: "1rem", fontSize: "1rem", padding: "0.5rem 1rem" }}
        onClick={() => setMemories((ms) => [...ms, ""])}
      >
        + Anı ekle
      </button>

      {/* FOTOĞRAFLAR */}
      <h2 className="bd-title" style={{ fontSize: "1.8rem", marginTop: "2rem" }}>
        Fotoğraflar 📸
      </h2>
      {photos.map((p, i) => (
        <div
          key={i}
          className="bd-dashed"
          style={{ padding: "0.8rem", marginTop: "0.6rem", background: "var(--bd-note)" }}
        >
          <input
            type="file"
            accept="image/*"
            onChange={(e) =>
              setPhotos((ps) => ps.map((x, j) => (j === i ? { ...x, file: e.target.files?.[0] || null } : x)))
            }
          />
          <input
            style={{ ...input, marginTop: "0.5rem" }}
            value={p.caption}
            onChange={(e) =>
              setPhotos((ps) => ps.map((x, j) => (j === i ? { ...x, caption: e.target.value } : x)))
            }
            placeholder="Polaroid altyazısı"
          />
          <button
            type="button"
            onClick={() => setPhotos((ps) => ps.filter((_, j) => j !== i))}
            style={{ background: "none", border: "none", color: "var(--bd-brick)", fontSize: "1rem", marginTop: 6 }}
          >
            ✕ kaldır
          </button>
        </div>
      ))}
      <button
        type="button"
        className="bd-btn"
        style={{ marginTop: "1rem", fontSize: "1rem", padding: "0.5rem 1rem" }}
        onClick={() => setPhotos((ps) => [...ps, { file: null, caption: "" }])}
      >
        + Fotoğraf ekle
      </button>

      {/* ŞARKI */}
      <h2 className="bd-title" style={{ fontSize: "1.8rem", marginTop: "2rem" }}>
        Şarkı 🎵
      </h2>
      <input
        type="file"
        accept="audio/*"
        onChange={(e) => setSongFile(e.target.files?.[0] || null)}
      />
      {songFile && (
        <p style={{ marginTop: 6, color: songTooBig ? "var(--bd-brick)" : "inherit" }}>
          {(songFile.size / 1024 / 1024).toFixed(1)} MB
          {songTooBig && " — 5 MB'ı aşıyor! Sıkıştırman gerek (ör. 128 kbps mp3)."}
        </p>
      )}
      <input
        style={{ ...input, marginTop: "0.5rem" }}
        value={songTitle}
        onChange={(e) => setSongTitle(e.target.value)}
        placeholder="Şarkı adı"
      />
      <input
        style={{ ...input, marginTop: "0.4rem" }}
        value={songArtist}
        onChange={(e) => setSongArtist(e.target.value)}
        placeholder="Sanatçı"
      />

      {error && (
        <p style={{ marginTop: "1.5rem", color: "var(--bd-brick)", fontWeight: "bold" }}>⚠️ {error}</p>
      )}

      <div style={{ textAlign: "center", marginTop: "2rem" }}>
        <button className="bd-btn" type="submit" disabled={busy} style={{ fontSize: "1.4rem" }}>
          {busy ? progress || "Kaydediliyor..." : "Kutlamayı Oluştur 🎈"}
        </button>
      </div>
    </form>
  );
}
