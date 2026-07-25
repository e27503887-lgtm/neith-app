// Gizli doğum günü kutlama sayfasının veri katmanı ve yardımcıları.
// İçerik Supabase `birthday_celebrations` tablosundan slug ile gelir; builder
// formu (/kutlama/hazirla) buraya yazar. Sayfa TAMAMEN marka-bağımsızdır —
// burada site adına/temasına dair hiçbir referans yoktur.
import { supabase } from "@/app/utils/supabase";

export type BirthdayQuestion = {
  q: string;
  options: string[]; // 3 seçenek (a/b/c)
  correct: number; // doğru şık index'i; -1 => "hepsi doğru" (her şık doğru)
  wrongNote: string; // yanlış cevap esprisi
  rightNote: string; // doğru cevap tepkisi
};

export type BirthdayPhoto = { url: string; caption: string };
export type BirthdaySong = { url: string; title: string; artist: string };

export type BirthdayConfig = {
  slug: string;
  name: string;
  birthDate: string; // ISO yyyy-mm-dd
  celebrationDate: string; // ISO yyyy-mm-dd — bu günden önce sadece geri sayım
  message: string;
  questions: BirthdayQuestion[];
  memories: string[];
  photos: BirthdayPhoto[];
  song: BirthdaySong | null;
};

// El yapımı scrapbook paleti — tek kaynak (component'ler buradan okur).
export const PALETTE = {
  paper: "#fbf3e4",
  dot: "#e3d2b1",
  brick: "#c2534f",
  pink: "#e0729e",
  honey: "#ffe08a",
  leaf: "#6b8f5e",
  sky: "#7aa5c9",
  note: "#fffdf6",
  ink: "#4a3a2a",
} as const;

// Kutlama mumları / konfeti için palet renk dizisi.
export const CONFETTI_COLORS = [
  PALETTE.brick,
  PALETTE.pink,
  PALETTE.honey,
  PALETTE.leaf,
  PALETTE.sky,
];

// Supabase satırını uygulama tipine çevir.
type Row = {
  slug: string;
  name: string;
  birth_date: string;
  celebration_date: string;
  message: string;
  questions: BirthdayQuestion[] | null;
  memories: string[] | null;
  photos: BirthdayPhoto[] | null;
  song: BirthdaySong | null;
};

function rowToConfig(row: Row): BirthdayConfig {
  return {
    slug: row.slug,
    name: row.name,
    birthDate: row.birth_date,
    celebrationDate: row.celebration_date,
    message: row.message ?? "",
    questions: row.questions ?? [],
    memories: row.memories ?? [],
    photos: row.photos ?? [],
    song: row.song ?? null,
  };
}

export async function fetchCelebration(
  slug: string,
): Promise<BirthdayConfig | null> {
  const { data, error } = await supabase
    .from("birthday_celebrations")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();
  if (error || !data) return null;
  return rowToConfig(data as Row);
}

export async function saveCelebration(
  config: BirthdayConfig,
): Promise<{ error: string | null }> {
  const { error } = await supabase.from("birthday_celebrations").upsert({
    slug: config.slug,
    name: config.name,
    birth_date: config.birthDate,
    celebration_date: config.celebrationDate,
    message: config.message,
    questions: config.questions,
    memories: config.memories,
    photos: config.photos,
    song: config.song,
  });
  return { error: error ? error.message : null };
}

// --- Tarih / yaş yardımcıları (yerel saatle, gün hassasiyetinde) ---

function atMidnight(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

// Kutlama günü geldi mi? (celebrationDate <= bugün)
export function isCelebrationOpen(
  celebrationDate: string,
  now: Date = new Date(),
): boolean {
  return atMidnight(now).getTime() >= parseISODate(celebrationDate).getTime();
}

// Kutlamaya kalan tam gün sayısı (>= 0). Açıldıysa 0.
export function daysUntilCelebration(
  celebrationDate: string,
  now: Date = new Date(),
): number {
  const diff =
    parseISODate(celebrationDate).getTime() - atMidnight(now).getTime();
  return Math.max(0, Math.ceil(diff / 86400000));
}

// Doğum tarihinden bu yılki (kutlama günündeki) yaşı hesapla.
export function computeAge(
  birthDate: string,
  celebrationDate: string,
): number {
  const b = parseISODate(birthDate);
  const c = parseISODate(celebrationDate);
  let age = c.getFullYear() - b.getFullYear();
  const beforeBirthday =
    c.getMonth() < b.getMonth() ||
    (c.getMonth() === b.getMonth() && c.getDate() < b.getDate());
  if (beforeBirthday) age -= 1;
  return age;
}
