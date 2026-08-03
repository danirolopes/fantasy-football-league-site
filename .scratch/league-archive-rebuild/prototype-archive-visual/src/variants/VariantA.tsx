/**
 * Variant A — Crônica do campeão
 * Vertical championship chronicle: full-bleed champ hero → trophy timeline spine.
 * Season & career are chapters reached from the timeline / owner names — not a nav dashboard.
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

export const VARIANT_NAME = "Crônica do campeão";

export function VariantA() {
  const [surface, setSurface] = useState<Surface>("home");
  const latest = CHAMPIONS[0]!;

  return (
    <div className="min-h-screen bg-[#1a3a24] font-[family-name:var(--font-body-a)] text-[#f3f0e6]">
      {surface === "home" && (
        <>
          <section className="relative min-h-[100svh] overflow-hidden">
            <div
              className="absolute inset-0"
              style={{
                background:
                  "radial-gradient(ellipse 80% 60% at 70% 40%, #2f6b3a 0%, transparent 55%), linear-gradient(160deg, #0f2418 0%, #1a3a24 45%, #c9a22733 100%), repeating-linear-gradient(-12deg, transparent, transparent 28px, #ffffff08 28px, #ffffff08 29px)",
              }}
            />
            <div className="relative flex min-h-[100svh] flex-col justify-end px-6 pb-16 pt-10 md:px-14 md:pb-20">
              <p className="mb-3 font-[family-name:var(--font-display-a)] text-xs tracking-[0.35em] text-[#c9a227] uppercase">
                Arquivo · desde 2015
              </p>
              <h1 className="max-w-4xl font-[family-name:var(--font-display-a)] text-[clamp(3.2rem,12vw,7.5rem)] leading-[0.9] font-bold tracking-tight uppercase">
                {LEAGUE}
              </h1>
              <p className="mt-5 max-w-md text-lg text-[#f3f0e6]/cc">
                A crônica dos campeões — cada título é um capítulo.
              </p>
              <div className="mt-10 border-t border-[#c9a227]/66 pt-8">
                <p className="font-[family-name:var(--font-display-a)] text-sm tracking-[0.2em] text-[#c9a227] uppercase">
                  Campeão {latest.year}
                </p>
                <p className="mt-2 font-[family-name:var(--font-display-a)] text-5xl font-bold md:text-6xl">
                  {latest.owner}
                </p>
                <p className="mt-1 text-xl italic opacity-80">{latest.team}</p>
              </div>
            </div>
          </section>

          <section className="relative px-6 py-20 md:px-14">
            <h2 className="mb-12 font-[family-name:var(--font-display-a)] text-3xl tracking-wide uppercase md:text-4xl">
              Linha dos títulos
            </h2>
            <ol className="relative mx-auto max-w-2xl border-l border-[#c9a227]/50 pl-8">
              {CHAMPIONS.map((c, i) => (
                <li key={c.year} className="relative mb-14 last:mb-0">
                  <span className="absolute top-1 -left-[2.35rem] h-3 w-3 rounded-full bg-[#c9a227] ring-4 ring-[#1a3a24]" />
                  <button
                    type="button"
                    onClick={() => setSurface(c.year === SEASON_YEAR ? "season" : "home")}
                    className="group block w-full text-left"
                  >
                    <span className="font-[family-name:var(--font-display-a)] text-5xl font-bold text-[#c9a227]/90 transition group-hover:text-[#e8c84a]">
                      {c.year}
                    </span>
                    <span className="mt-2 block text-2xl font-medium">{c.owner}</span>
                    <span className="block opacity-70">{c.team}</span>
                    {c.year === SEASON_YEAR && (
                      <span className="mt-3 inline-block text-sm tracking-wide text-[#c9a227] underline-offset-4 group-hover:underline">
                        Abrir temporada {c.year} →
                      </span>
                    )}
                  </button>
                  {i === 2 && (
                    <button
                      type="button"
                      onClick={() => setSurface("career")}
                      className="mt-4 text-sm text-[#f3f0e6]/70 underline-offset-4 hover:underline"
                    >
                      Ver carreira de {CAREER_OWNER} →
                    </button>
                  )}
                </li>
              ))}
            </ol>
          </section>
        </>
      )}

      {surface === "season" && (
        <SeasonChapter onBack={() => setSurface("home")} onCareer={() => setSurface("career")} />
      )}
      {surface === "career" && (
        <CareerChapter onBack={() => setSurface("home")} />
      )}
    </div>
  );
}

function SeasonChapter({
  onBack,
  onCareer,
}: {
  onBack: () => void;
  onCareer: () => void;
}) {
  return (
    <div className="min-h-screen px-6 py-10 md:px-14">
      <button
        type="button"
        onClick={onBack}
        className="mb-8 text-sm tracking-wide text-[#c9a227] uppercase"
      >
        ← Crônica
      </button>
      <p className="font-[family-name:var(--font-display-a)] text-sm tracking-[0.25em] text-[#c9a227] uppercase">
        Capítulo · temporada
      </p>
      <h1 className="mt-2 font-[family-name:var(--font-display-a)] text-6xl font-bold uppercase md:text-7xl">
        {SEASON_YEAR}
      </h1>
      <p className="mt-3 max-w-lg opacity-80">
        Classificação da temporada regular — o campeão surgiu do 14–0.
      </p>
      <ol className="mt-12 max-w-3xl">
        {STANDINGS_2020.map((row) => (
          <li
            key={row.owner}
            className="grid grid-cols-[2.5rem_1fr_auto] items-baseline gap-4 border-b border-[#f3f0e6]/15 py-4"
          >
            <span className="font-[family-name:var(--font-display-a)] text-2xl text-[#c9a227]">
              {row.rank}
            </span>
            <div>
              <button
                type="button"
                onClick={row.owner === CAREER_OWNER ? onCareer : undefined}
                className={`text-left text-xl font-medium ${row.owner === CAREER_OWNER ? "underline decoration-[#c9a227]/60 underline-offset-4" : ""}`}
              >
                {row.owner}
              </button>
              <p className="text-sm opacity-60">{row.team}</p>
            </div>
            <div className="text-right font-[family-name:var(--font-display-a)]">
              <p>{row.record}</p>
              <p className="text-sm opacity-60">{row.pointsFor.toFixed(1)} pts</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

function CareerChapter({ onBack }: { onBack: () => void }) {
  const titles = CAREER.filter((s) => s.final === 1).length;
  return (
    <div className="min-h-screen px-6 py-10 md:px-14">
      <button
        type="button"
        onClick={onBack}
        className="mb-8 text-sm tracking-wide text-[#c9a227] uppercase"
      >
        ← Crônica
      </button>
      <p className="font-[family-name:var(--font-display-a)] text-sm tracking-[0.25em] text-[#c9a227] uppercase">
        Capítulo · carreira
      </p>
      <h1 className="mt-2 font-[family-name:var(--font-display-a)] text-6xl font-bold uppercase md:text-8xl">
        {CAREER_OWNER}
      </h1>
      <p className="mt-4 text-xl opacity-80">
        {titles} títulos · {CAREER.length} temporadas no arquivo
      </p>
      <div className="mt-14 space-y-0">
        {CAREER.map((s) => (
          <article
            key={s.year}
            className="grid grid-cols-[5rem_1fr] gap-6 border-t border-[#f3f0e6]/15 py-8 md:grid-cols-[8rem_1fr_auto]"
          >
            <span className="font-[family-name:var(--font-display-a)] text-4xl text-[#c9a227]">
              {s.year}
            </span>
            <div>
              <p className="text-2xl">{s.team}</p>
              <p className="mt-1 opacity-60">
                {s.record} · {s.pointsFor.toFixed(0)} pts
              </p>
            </div>
            <p className="font-[family-name:var(--font-display-a)] text-3xl md:text-right">
              {s.final === 1 ? "★ Campeão" : `#${s.final}`}
            </p>
          </article>
        ))}
      </div>
    </div>
  );
}
