/**
 * Variant B — Palco da temporada
 * Season-first theater: horizontal year rail is the primary chrome; standings fill the stage.
 * Championship is a thin ribbon under the year — career opens as a slide-over from a row.
 */
import { useState } from "react";
import {
  CAREER,
  CAREER_OWNER,
  CHAMPIONS,
  LEAGUE,
  SEASON_YEAR,
  STANDINGS_2020,
  type Surface,
} from "../data";

export const VARIANT_NAME = "Palco da temporada";

const YEARS = [2021, 2020, 2019, 2018, 2017, 2016, 2015];

export function VariantB() {
  const [year, setYear] = useState(SEASON_YEAR);
  const [surface, setSurface] = useState<Surface>("season");
  const champ = CHAMPIONS.find((c) => c.year === year);

  return (
    <div className="relative min-h-screen bg-[#e7e9ee] font-[family-name:var(--font-display-b)] text-[#12141a]">
      <header className="sticky top-0 z-20 border-b border-[#12141a] bg-[#e7e9ee]/95 backdrop-blur">
        <div className="flex items-end justify-between gap-4 px-4 pt-4 pb-3 md:px-8">
          <div>
            <p className="font-[family-name:var(--font-mono-b)] text-[10px] tracking-[0.3em] text-[#3d6bff] uppercase">
              Liga
            </p>
            <h1 className="text-2xl font-bold tracking-tight md:text-3xl">{LEAGUE}</h1>
          </div>
          <button
            type="button"
            onClick={() => setSurface("home")}
            className="font-[family-name:var(--font-mono-b)] text-xs tracking-wide uppercase underline-offset-4 hover:underline"
          >
            Títulos
          </button>
        </div>
        <nav
          aria-label="Temporadas"
          className="flex gap-1 overflow-x-auto px-4 pb-3 md:px-8"
        >
          {YEARS.map((y) => (
            <button
              key={y}
              type="button"
              onClick={() => {
                setYear(y);
                setSurface("season");
              }}
              className={`shrink-0 px-4 py-2 font-[family-name:var(--font-mono-b)] text-sm font-semibold ${
                year === y && surface !== "home"
                  ? "bg-[#12141a] text-[#b8ff3c]"
                  : "bg-transparent text-[#12141a] hover:bg-[#12141a14]"
              }`}
            >
              {y}
            </button>
          ))}
        </nav>
        {surface !== "home" && champ && (
          <div className="flex items-center justify-between gap-4 bg-[#12141a] px-4 py-2 text-[#b8ff3c] md:px-8">
            <p className="font-[family-name:var(--font-mono-b)] text-xs tracking-widest uppercase">
              Campeão {champ.year}
            </p>
            <p className="truncate text-sm font-medium">
              {champ.owner} · {champ.team}
            </p>
          </div>
        )}
      </header>

      {surface === "home" && (
        <main className="px-4 py-10 md:px-8">
          <h2 className="text-4xl font-bold tracking-tight md:text-5xl">
            Todos os títulos
          </h2>
          <p className="mt-2 max-w-lg text-[#12141a]/70">
            A temporada é o palco. Os títulos são o placar permanente.
          </p>
          <ul className="mt-10 divide-y divide-[#12141a]/20 border-y border-[#12141a]/20">
            {CHAMPIONS.map((c) => (
              <li key={c.year}>
                <button
                  type="button"
                  onClick={() => {
                    setYear(c.year);
                    setSurface("season");
                  }}
                  className="grid w-full grid-cols-[4.5rem_1fr] items-center gap-4 py-5 text-left hover:bg-[#12141a08]"
                >
                  <span className="font-[family-name:var(--font-mono-b)] text-xl font-semibold text-[#3d6bff]">
                    {c.year}
                  </span>
                  <span>
                    <span className="block text-xl font-semibold">{c.owner}</span>
                    <span className="text-sm opacity-60">{c.team}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </main>
      )}

      {surface === "season" && (
        <main className="px-4 py-6 pb-28 md:px-8">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="font-[family-name:var(--font-mono-b)] text-xs tracking-[0.25em] text-[#3d6bff] uppercase">
                Temporada regular
              </p>
              <h2 className="text-5xl font-bold tracking-tight md:text-6xl">{year}</h2>
            </div>
            <p className="max-w-xs text-right text-sm text-[#12141a]/65">
              Clique num owner para abrir a carreira (demo: {CAREER_OWNER}).
            </p>
          </div>

          <div
            className="overflow-hidden rounded-sm border border-[#12141a] bg-[#f4f5f8]"
            style={{
              backgroundImage:
                "linear-gradient(90deg, #b8ff3c22 0 4px, transparent 4px), repeating-linear-gradient(0deg, transparent, transparent 47px, #12141a12 47px, #12141a12 48px)",
            }}
          >
            <div className="grid grid-cols-[3rem_1fr_6rem_5.5rem] gap-2 border-b border-[#12141a] bg-[#12141a] px-3 py-2 font-[family-name:var(--font-mono-b)] text-[10px] tracking-widest text-[#b8ff3c] uppercase md:grid-cols-[3.5rem_1fr_7rem_6rem_5rem] md:px-4">
              <span>#</span>
              <span>Time / Owner</span>
              <span className="text-right">Record</span>
              <span className="hidden text-right md:block">PF</span>
              <span className="text-right">Final</span>
            </div>
            {STANDINGS_2020.map((row) => (
              <button
                key={row.owner}
                type="button"
                onClick={() => {
                  if (row.owner === CAREER_OWNER) setSurface("career");
                }}
                className="grid w-full grid-cols-[3rem_1fr_6rem_5.5rem] items-center gap-2 border-b border-[#12141a]/15 px-3 py-3 text-left transition hover:bg-[#b8ff3c33] md:grid-cols-[3.5rem_1fr_7rem_6rem_5rem] md:px-4"
              >
                <span className="font-[family-name:var(--font-mono-b)] text-lg font-semibold">
                  {String(row.rank).padStart(2, "0")}
                </span>
                <span>
                  <span className="block font-semibold">{row.team}</span>
                  <span
                    className={`text-sm ${row.owner === CAREER_OWNER ? "text-[#3d6bff] underline" : "opacity-60"}`}
                  >
                    {row.owner}
                  </span>
                </span>
                <span className="text-right font-[family-name:var(--font-mono-b)] text-sm">
                  {row.record}
                </span>
                <span className="hidden text-right font-[family-name:var(--font-mono-b)] text-sm md:block">
                  {row.pointsFor.toFixed(1)}
                </span>
                <span className="text-right font-[family-name:var(--font-mono-b)] text-sm font-semibold">
                  {row.final === 1 ? "★" : row.final}
                </span>
              </button>
            ))}
          </div>
          {year !== SEASON_YEAR && (
            <p className="mt-4 font-[family-name:var(--font-mono-b)] text-xs text-[#12141a]/50">
              PROTOTYPE: standings fixture is 2020 data for every year rail pick.
            </p>
          )}
        </main>
      )}

      {surface === "career" && (
        <div className="fixed inset-0 z-40 flex justify-end bg-[#12141a]/40">
          <aside className="flex h-full w-full max-w-md flex-col bg-[#f4f5f8] shadow-2xl">
            <div className="flex items-start justify-between border-b border-[#12141a] px-5 py-5">
              <div>
                <p className="font-[family-name:var(--font-mono-b)] text-[10px] tracking-[0.3em] text-[#3d6bff] uppercase">
                  Carreira
                </p>
                <h2 className="text-3xl font-bold">{CAREER_OWNER}</h2>
              </div>
              <button
                type="button"
                onClick={() => setSurface("season")}
                className="font-[family-name:var(--font-mono-b)] text-sm"
              >
                Fechar ✕
              </button>
            </div>
            <ul className="flex-1 overflow-y-auto px-5 py-4">
              {CAREER.map((s) => (
                <li
                  key={s.year}
                  className="grid grid-cols-[3.5rem_1fr_auto] gap-3 border-b border-[#12141a]/12 py-4"
                >
                  <span className="font-[family-name:var(--font-mono-b)] font-semibold text-[#3d6bff]">
                    {s.year}
                  </span>
                  <span>
                    <span className="block font-medium">{s.team}</span>
                    <span className="text-xs opacity-60">
                      {s.record} · {s.pointsFor.toFixed(0)} pts
                    </span>
                  </span>
                  <span className="font-[family-name:var(--font-mono-b)] text-sm font-semibold">
                    {s.final === 1 ? "★" : `#${s.final}`}
                  </span>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      )}
    </div>
  );
}
