import { T, t } from 'gt-react';
import { YouTag } from '@/components/archive/you-tag';

const emptySlotLabel = t('Empty slot');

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

/** Sleeper empty starter id "0" (and stored `--none--`) → empty UI slot. */
function isEmptyLineupSlot(playerName: string): boolean {
  return playerName === '0' || playerName === '' || playerName === '--none--';
}

function formatPlayerName(playerName: string): string {
  return isEmptyLineupSlot(playerName) ? '' : playerName;
}

function LineupColumn({
  ownerName,
  teamName,
  score,
  slots,
  isMine = false,
}: {
  ownerName: string;
  teamName: string;
  score: number;
  slots: LineupSlot[];
  isMine?: boolean;
}) {
  const starters = slots.filter((slot) => slot.status === 'starter');
  const bench = slots.filter((slot) => slot.status === 'bench');

  return (
    <div className="min-w-0">
      <p className="break-words font-display text-xl">
        {ownerName}
        {isMine ? <YouTag /> : null}
      </p>
      <p className="break-words font-serif italic text-league-muted">{teamName}</p>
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
            {starters.map((slot) => {
              const empty = isEmptyLineupSlot(slot.playerName);
              const playerName = formatPlayerName(slot.playerName);
              return (
                <li
                  key={`${slot.slot}-${empty ? 'empty' : playerName}-${slot.points}`}
                  className="flex items-baseline justify-between gap-3 border-b border-league-border/50 py-1.5"
                >
                  <div className="min-w-0">
                    <span className="mr-2 font-display text-[10px] tracking-wider text-league-muted uppercase">
                      {slot.slot}
                    </span>
                    <span
                      className={
                        empty
                          ? 'font-serif italic text-sm text-league-muted'
                          : 'font-display text-sm'
                      }
                    >
                      {empty ? emptySlotLabel : playerName}
                    </span>
                    {!empty && slot.playerPosition ? (
                      <span className="ml-2 text-xs text-league-muted">{slot.playerPosition}</span>
                    ) : null}
                  </div>
                  <span className="shrink-0 font-mono text-sm">{formatPoints(slot.points)}</span>
                </li>
              );
            })}
          </ul>

          {bench.length > 0 ? (
            <>
              <h3 className="mt-8 mb-3 font-display text-xs tracking-[0.2em] text-league-muted uppercase">
                <T>Bench</T>
              </h3>
              <ul className="space-y-2 opacity-80">
                {bench.map((slot) => {
                  const empty = isEmptyLineupSlot(slot.playerName);
                  const playerName = formatPlayerName(slot.playerName);
                  return (
                    <li
                      key={`${slot.slot}-${empty ? 'empty' : playerName}-${slot.points}`}
                      className="flex items-baseline justify-between gap-3 border-b border-league-border/40 py-1.5"
                    >
                      <div className="min-w-0">
                        <span className="mr-2 font-display text-[10px] tracking-wider text-league-muted uppercase">
                          {slot.slot}
                        </span>
                        <span
                          className={
                            empty
                              ? 'font-serif italic text-sm text-league-muted'
                              : 'font-display text-sm'
                          }
                        >
                          {empty ? emptySlotLabel : playerName}
                        </span>
                        {!empty && slot.playerPosition ? (
                          <span className="ml-2 text-xs text-league-muted">
                            {slot.playerPosition}
                          </span>
                        ) : null}
                      </div>
                      <span className="shrink-0 font-mono text-sm">
                        {formatPoints(slot.points)}
                      </span>
                    </li>
                  );
                })}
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
  teamAIsMine = false,
  teamBOwnerName,
  teamBName,
  teamBScore,
  teamBSlots,
  teamBIsMine = false,
}: {
  teamAOwnerName: string;
  teamAName: string;
  teamAScore: number;
  teamASlots: LineupSlot[];
  teamAIsMine?: boolean;
  teamBOwnerName: string;
  teamBName: string;
  teamBScore: number;
  teamBSlots: LineupSlot[];
  teamBIsMine?: boolean;
}) {
  return (
    <div className="mt-10 grid gap-10 sm:grid-cols-2">
      <LineupColumn
        ownerName={teamAOwnerName}
        teamName={teamAName}
        score={teamAScore}
        slots={teamASlots}
        isMine={teamAIsMine}
      />
      <LineupColumn
        ownerName={teamBOwnerName}
        teamName={teamBName}
        score={teamBScore}
        slots={teamBSlots}
        isMine={teamBIsMine}
      />
    </div>
  );
}
