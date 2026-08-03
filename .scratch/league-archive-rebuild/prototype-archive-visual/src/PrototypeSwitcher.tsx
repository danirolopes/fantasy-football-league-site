import { useEffect } from "react";

const VARIANTS = [
  { key: "A", name: "Crônica do campeão" },
  { key: "B", name: "Palco da temporada" },
  { key: "C", name: "Mural dos owners" },
] as const;

type Props = {
  current: string;
  onChange: (key: string) => void;
};

export function PrototypeSwitcher({ current, onChange }: Props) {
  if (import.meta.env.PROD) return null;

  const idx = Math.max(
    0,
    VARIANTS.findIndex((v) => v.key === current),
  );

  const cycle = (dir: -1 | 1) => {
    const next = VARIANTS[(idx + dir + VARIANTS.length) % VARIANTS.length];
    if (next) onChange(next.key);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (
        t &&
        (t.tagName === "INPUT" ||
          t.tagName === "TEXTAREA" ||
          t.isContentEditable)
      ) {
        return;
      }
      if (e.key === "ArrowLeft") cycle(-1);
      if (e.key === "ArrowRight") cycle(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- prototype switcher
  }, [idx]);

  const label = VARIANTS[idx] ?? VARIANTS[0];

  return (
    <div className="fixed bottom-4 left-1/2 z-[9999] flex -translate-x-1/2 items-center gap-3 rounded-full border-2 border-black bg-yellow-300 px-3 py-2 font-[family-name:var(--font-mono-b)] text-sm font-semibold text-black shadow-[4px_4px_0_#000]">
      <button
        type="button"
        aria-label="Variante anterior"
        className="px-2"
        onClick={() => cycle(-1)}
      >
        ←
      </button>
      <span className="min-w-[14rem] text-center">
        {label.key} — {label.name}
      </span>
      <button
        type="button"
        aria-label="Próxima variante"
        className="px-2"
        onClick={() => cycle(1)}
      >
        →
      </button>
    </div>
  );
}

export const VARIANT_KEYS = VARIANTS.map((v) => v.key);
