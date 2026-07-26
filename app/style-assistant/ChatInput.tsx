"use client";

import { useRef } from "react";
import { ArrowUp, Square } from "lucide-react";
import Button from "../components/ui/Button";

const QUICK_ACTIONS = [
  "Ofis Stili",
  "Hafta Sonu",
  "Davet",
  "Katmanlı",
  "Kapalı Giyim",
];

export default function ChatInput({
  value,
  onChange,
  onSubmit,
  onStop,
  isLoading,
}: {
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  onStop: () => void;
  isLoading: boolean;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);

  function submit() {
    if (!value.trim() || isLoading) return;
    onSubmit();
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="rounded-2xl border border-white/8 bg-canvas-raised/95 p-3 backdrop-blur-xl"
    >
      <div className="flex items-end gap-2">
        <textarea
          ref={ref}
          rows={2}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            // Enter gönderir, Shift+Enter satır atlar — sohbet arayüzü beklentisi.
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              submit();
            }
          }}
          placeholder="Nasıl bir kombin arıyorsun?"
          aria-label="Stil isteğin"
          maxLength={500}
          className="max-h-32 min-h-11 flex-1 resize-none border-0 bg-transparent px-1 py-2 text-sm text-fg placeholder:text-fg-subtle focus:outline-none"
        />

        {isLoading ? (
          <Button
            variant="secondary"
            onClick={onStop}
            aria-label="Üretimi durdur"
            className="h-11 w-11 px-0"
          >
            <Square size={15} strokeWidth={2} aria-hidden />
          </Button>
        ) : (
          <Button
            type="submit"
            disabled={!value.trim()}
            aria-label="Gönder"
            className="h-11 w-11 px-0"
          >
            <ArrowUp size={17} strokeWidth={2} aria-hidden />
          </Button>
        )}
      </div>

      <div className="mt-2 flex gap-1.5 overflow-x-auto pb-0.5">
        {QUICK_ACTIONS.map((action) => (
          <Button
            key={action}
            variant="pill"
            disabled={isLoading}
            onClick={() => {
              onChange(action);
              ref.current?.focus();
            }}
            className="whitespace-nowrap"
          >
            {action}
          </Button>
        ))}
      </div>
    </form>
  );
}
