import type { Metadata } from "next";
import StyleAssistantClient from "./StyleAssistantClient";

export const metadata: Metadata = {
  title: "Stil Asistanı — Neith",
  description:
    "Ne giymek istediğini yaz, Neith katalogdaki gerçek ürünlerden sana kombin kursun.",
};

/**
 * Sayfanın kendisi sunucu bileşenidir ve yalnızca metadata + kabuk sağlar;
 * tüm etkileşim `StyleAssistantClient` içinde. Böylece metadata statik
 * kalırken istemci paketi yalnızca gerçekten gereken kadar büyüyor.
 */
export default function StyleAssistantPage() {
  return <StyleAssistantClient />;
}
