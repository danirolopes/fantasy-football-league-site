import { T } from 'gt-react';

type LineupSlot = {
  slot: string;
  playerName: string;
  playerPosition: string;
  points: number;
  status: 'starter' | 'bench';
};

function formatPoints(points: number): string {
  return Number.isInteger(points) ? String(points) : points.toFixed(2);
}

function LineupColumn({
  ownerName,
  teamName,
  score,
  slots,
}: {
  ownerName: string;
  teamName: string;
  score: number;
  slots: LineupSlot[];
}) {
  const starters = slots.filter((slot) => slot.status === 'starter');
  const bench = slots.filter((slot) => slot.status === 'bench');

  return (
    <div>
      <p className="font-display text-xl">{ownerName}</p>
      <p className="font-serif italic text-league-muted">{teamName}</p>
      <p className="mt-4 font-display text-4xl text-league-accent">{formatPoints(score)}</p>

      {slots.length === 0 ? (
        <p className="mt-8 font-serif italic text-league-muted">
          <T>No lineup for this Matchup.</T>
        </p>
      ) : (
        <>
          <h3 className="mt-8 mb-3 font-display text-xs tracking-[0.2em] text-league-muted uppercase">
            <T>Starters</T>
          </h3>
          <ul className="space-y-2">
            {starters.map((slot) => (
              <li
                key={`${slot.slot}-${slot.playerName}-${slot.points}`}
                className="flex items-baseline justify-between gap-3 border-b border-league-border/50 py-1.5"
              >
                <div className="min-w-0">
                  <span className="mr-2 font-display text-[10px] tracking-wider text-league-muted uppercase">
                    {slot.slot}
                  </span>
                  <span className="font-display text-sm">{slot.playerName}</span>
                  {slot.playerPosition ? (
                    <span className="ml-2 text-xs text-league-muted">{slot.playerPosition}</span>
                  ) : null}
                </div>
                <span className="shrink-0 font-mono text-sm">{formatPoints(slot.points)}</span>
              </li>
            ))}
          </ul>

          {bench.length > 0 ? (
            <>
              <h3 className="mt-8 mb-3 font-display text-xs tracking-[0.2em] text-league-muted uppercase">
                <T>Bench</T>
              </h3>
              <ul className="space-y-2 opacity-80">
                {bench.map((slot) => (
                  <li
                    key={`${slot.slot}-${slot.playerName}-${slot.points}`}
                    className="flex items-baseline justify-between gap-3 border-b border-league-border/40 py-1.5"
                  >
                    <div className="min-w-0">
                      <span className="mr-2 font-display text-[10px] tracking-wider text-league-muted uppercase">
                        {slot.slot}
                      </span>
                      <span className="font-display text-sm">{slot.playerName}</span>
                      {slot.playerPosition ? (
                        <span className="ml-2 text-xs text-league-muted">
                          {slot.playerPosition}
                        </span>
                      ) : null}
                    </div>
                    <span className="shrink-0 font-mono text-sm">{formatPoints(slot.points)}</span>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
        </>
      )}
    </div>
  );
}

export function MatchupLineups({
  teamAOwnerName,
  teamAName,
  teamAScore,
  teamASlots,
  teamBOwnerName,
  teamBName,
  teamBScore,
  teamBSlots,
}: {
  teamAOwnerName: string;
  teamAName: string;
  teamAScore: number;
  teamASlots: LineupSlot[];
  teamBOwnerName: string;
  teamBName: string;
  teamBScore: number;
  teamBSlots: LineupSlot[];
}) {
  return (
    <div className="mt-10 grid gap-10 sm:grid-cols-2">
      <LineupColumn
        ownerName={teamAOwnerName}
        teamName={teamAName}
        score={teamAScore}
        slots={teamASlots}
      />
      <LineupColumn
        ownerName={teamBOwnerName}
        teamName={teamBName}
        score={teamBScore}
        slots={teamBSlots}
      />
    </div>
  );
}
