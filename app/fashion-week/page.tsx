import { supabase } from "../utils/supabase";
import FashionWeekClient from "./FashionWeekClient";

// Liste build anında donmasın: en fazla 60 sn eski veriyle sunulur (ISR).
export const revalidate = 60;

export default async function FashionWeekPage() {
  const now = new Date().toISOString();

  const { data: activeWeeks } = await supabase
    .from("fashion_weeks")
    .select("*")
    .lte("starts_at", now)
    .gte("ends_at", now)
    .limit(1);

  const { data: pastWeeks } = await supabase
    .from("fashion_weeks")
    .select("*")
    .lt("ends_at", now)
    .order("ends_at", { ascending: false })
    .limit(10);

  const activeWeek = (activeWeeks && activeWeeks[0]) || null;

  return (
    <main className="min-h-screen bg-canvas px-4 pb-12 pt-20 md:px-6 md:pt-24">
      <FashionWeekClient activeWeek={activeWeek} pastWeeks={pastWeeks ?? []} />
    </main>
  );
}
