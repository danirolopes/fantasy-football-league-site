/**
 * Variant C — Mural dos owners
 * People-first yearbook wall: home is an Owner mosaic with title marks.
 * Career is the deep primary page; season standings are a nested strip, not the hero.
 */
import { useState } from "react";
import {
  CAREER,
  CAREER_OWNER,
  CHAMPIONS,
  LEAGUE,
  OWNERS,
  SEASON_YEAR,
  STANDINGS_2020,
  type Surface,
} from "../data";

export const VARIANT_NAME = "Mural dos owners";

const PALETTE = [
  "#ff5c33",
  "#1f6feb",
  "#0d9f6e",
  "#7c3aed",
  "#e11d48",
  "#0f766e",
  "#ca8a04",
  "#2563eb",
  "#db2777",
  "#15803d",
  "#9333ea",
  "#c2410c",
];

export function VariantC() {
  const [surface, setSurface] = useState<Surface>("home");

  return (
    <div className="min-h-screen bg-[#dfe7ef] font-[family-name:var(--font-body-a)] text-[#0c1222]">
      {surface === "home" && (
        <>
          <section className="relative overflow-hidden px-5 pt-10 pb-8 md:px-10">
            <div
              className="pointer-events-none absolute inset-0 opacity-40"
              style={{
                backgroundImage:
                  "radial-gradient(circle at 20% 20%, #ff5c3344, transparent 40%), radial-gradient(circle at 80% 0%, #1f6feb33, transparent 35%), repeating-linear-gradient(45deg, #0c122208 0 2px, transparent 2px 16px)",
              }}
            />
            <div className="relative">
              <h1 className="font-[family-name:var(--font-display-c)] text-[clamp(2.8rem,10vw,6rem)] leading-[0.95] tracking-tight uppercase">
                {LEAGUE}
              </h1>
              <p className="mt-4 max-w-md font-[family-name:var(--font-serif-c)] text-2xl italic text-[#0c1222]/80">
                O mural da liga — as pessoas primeiro, as temporadas depois.
              </p>
            </div>
          </section>

          <section className="px-5 pb-24 md:px-10">
            <div className="mb-6 flex items-end justify-between gap-4">
              <h2 className="font-[family-name:var(--font-display-c)] text-xl tracking-wide uppercase">
                Owners
              </h2>
              <button
                type="button"
                onClick={() => setSurface("season")}
                className="text-sm font-medium underline decoration-2 underline-offset-4"
              >
                Temporada {SEASON_YEAR}
              </button>
            </div>
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {OWNERS.map((o, i) => {
                const color = PALETTE[i % PALETTE.length]!;
                return (
                  <li key={o.name}>
                    <button
                      type="button"
                      onClick={() => {
                        if (o.name === CAREER_OWNER) setSurface("career");
                      }}
                      className="group flex aspect-[4/5] w-full flex-col justify-between p-4 text-left text-white transition duration-300 hover:-translate-y-1"
                      style={{ backgroundColor: color }}
                    >
                      <div className="flex gap-1">
                        {Array.from({ length: o.titles }).map((_, t) => (
                          <span
                            key={t}
                            className="inline-block h-2.5 w-2.5 rotate-45 bg-white"
                            title="Título"
                          />
                        ))}
                        {o.titles === 0 && (
                          <span className="text-[10px] tracking-widest uppercase opacity-70">
                            —
                          </span>
                        )}
                      </div>
                      <div>
                        <p className="font-[family-name:var(--font-display-c)] text-xl leading-none uppercase sm:text-2xl">
                          {o.name}
                        </p>
                        <p className="mt-2 font-[family-name:var(--font-serif-c)] text-sm italic opacity-90">
                          {o.seasons} temporadas
                        </p>
                        {o.name === CAREER_OWNER && (
                          <p className="mt-3 text-[11px] tracking-wide uppercase opacity-90 group-hover:underline">
                            Abrir carreira →
                          </p>
                        )}
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>

            <div className="mt-14">
              <h2 className="font-[family-name:var(--font-display-c)] text-xl tracking-wide uppercase">
                Títulos recentes
              </h2>
              <ul className="mt-4 flex gap-3 overflow-x-auto pb-2">
                {CHAMPIONS.slice(0, 4).map((c) => (
                  <li
                    key={c.year}
                    className="min-w-[10rem] shrink-0 border border-[#0c1222]/20 bg-white/50 px-4 py-3"
                  >
                    <p className="font-[family-name:var(--font-display-c)] text-2xl">
                      {c.year}
                    </p>
                    <p className="mt-1 font-medium">{c.owner}</p>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </>
      )}

      {surface === "career" && (
        <main className="px-5 py-10 pb-28 md:px-10">
          <button
            type="button"
            onClick={() => setSurface("home")}
            className="mb-8 text-sm font-medium underline underline-offset-4"
          >
            ← Mural
          </button>
          <div
            className="mb-10 p-6 text-white md:p-10"
            style={{ backgroundColor: PALETTE[1] }}
          >
            <p className="text-xs tracking-[0.3em] uppercase opacity-80">
              Carreira
            </p>
            <h1 className="mt-2 font-[family-name:var(--font-display-c)] text-5xl uppercase md:text-7xl">
              {CAREER_OWNER}
            </h1>
            <p className="mt-4 max-w-md font-[family-name:var(--font-serif-c)] text-2xl italic">
              Dois anéis. Sete temporadas. O arquivo lembra.
            </p>
          </div>
          <ol className="space-y-4">
            {CAREER.map((s) => (
              <li
                key={s.year}
                className="grid grid-cols-[4.5rem_1fr] gap-4 border-l-4 border-[#0c1222] bg-white/60 py-5 pr-4 pl-5 md:grid-cols-[6rem_1fr_auto]"
              >
                <span className="font-[family-name:var(--font-display-c)] text-3xl">
                  {s.year}
                </span>
                <div>
                  <p className="text-xl font-medium">{s.team}</p>
                  <p className="font-[family-name:var(--font-serif-c)] italic opacity-70">
                    {s.record} · {s.pointsFor.toFixed(0)} pts
                  </p>
                </div>
                <p className="font-[family-name:var(--font-display-c)] text-2xl md:self-center md:text-right">
                  {s.final === 1 ? "CAMPEÃO" : `${s.final}º`}
                </p>
              </li>
            ))}
          </ol>
          <button
            type="button"
            onClick={() => setSurface("season")}
            className="mt-10 text-sm font-medium underline decoration-2 underline-offset-4"
          >
            Ver classificação {SEASON_YEAR} →
          </button>
        </main>
      )}

      {surface === "season" && (
        <main className="px-5 py-10 pb-28 md:px-10">
          <button
            type="button"
            onClick={() => setSurface("home")}
            className="mb-8 text-sm font-medium underline underline-offset-4"
          >
            ← Mural
          </button>
          <h1 className="font-[family-name:var(--font-display-c)] text-4xl uppercase md:text-5xl">
            Temporada {SEASON_YEAR}
          </h1>
          <p className="mt-2 font-[family-name:var(--font-serif-c)] text-xl italic opacity-75">
            Uma fatia do mural — quem estava na liga naquele ano.
          </p>
          <ol className="mt-10 space-y-2">
            {STANDINGS_2020.map((row, i) => (
              <li
                key={row.owner}
                className="flex items-stretch gap-0 overflow-hidden"
              >
                <span
                  className="flex w-14 shrink-0 items-center justify-center font-[family-name:var(--font-display-c)] text-xl text-white"
                  style={{ backgroundColor: PALETTE[i % PALETTE.length] }}
                >
                  {row.rank}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    if (row.owner === CAREER_OWNER) setSurface("career");
                  }}
                  className="flex flex-1 items-center justify-between gap-3 bg-white/70 px-4 py-3 text-left"
                >
                  <span>
                    <span className="block font-[family-name:var(--font-display-c)] text-lg uppercase leading-none">
                      {row.owner}
                    </span>
                    <span className="mt-1 block text-sm opacity-60">{row.team}</span>
                  </span>
                  <span className="text-right text-sm">
                    <span className="block font-medium">{row.record}</span>
                    <span className="opacity-60">final {row.final}</span>
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </main>
      )}
    </div>
  );
}
