/**
 * Pure NFL Fantasy JSON → import DTOs (no Convex I/O).
 * One Owner per season slot; League Admin merges later.
 */

import { resolveFinalRanks } from './finalRanks.ts';

export type NflProvider = 'nfl_fantasy';

export type LogoManifestEntry = {
  file: string | null;
  refs?: string[];
  error?: string;
};

export type LogoManifest = Record<string, LogoManifestEntry>;

export type NflOwnerRaw = {
  id: string;
  ownerName: string;
  teamName: string;
  teamLogo: string;
  moves?: string;
  trades?: string;
};

export type NflRegularSeasonRow = {
  teamId: string;
  rank: string;
  record: string;
  pointsFor: number;
  pointsAgainst: number;
};

export type NflPlayoffRow = {
  teamId: string;
  rank: string;
};

export type NflDraftPickRaw = {
  pickOverall: number;
  pickRound: number;
  playerId: string;
  playerName: string;
  playerPosition: string;
  round: number;
  teamId: string;
};

export type NflSlotRaw = {
  teamPosition: string;
  playerPosition: string | null;
  playerName: string | null;
  playerId: string | null;
  points: number | null;
};

/** Drop empty bye/open roster slots from scraped JSON. */
function normalizeSlot(
  slot: NflSlotRaw
): Omit<ImportLineupSlotDto, 'externalTeamId' | 'status'> | null {
  if (slot.playerId === null || slot.playerName === null) {
    return null;
  }
  return {
    slot: slot.teamPosition,
    playerId: String(slot.playerId),
    playerName: slot.playerName,
    playerPosition: slot.playerPosition ?? '',
    points: typeof slot.points === 'number' && Number.isFinite(slot.points) ? slot.points : 0,
  };
}

export type NflMatchupSideRaw = {
  teamId: string;
  points: number;
  standings?: string;
  starters: NflSlotRaw[];
  bench: NflSlotRaw[];
};

export type NflMatchupRaw = {
  week: number;
  teamWinner: NflMatchupSideRaw;
  teamLoser: NflMatchupSideRaw;
};

export type ParsedRecord = {
  wins: number;
  losses: number;
  ties: number;
};

export type ImportTeamDto = {
  externalTeamId: string;
  ownerDisplayName: string;
  /** Provider external id for OwnerProviderRef: `${year}:${teamId}` */
  ownerExternalId: string;
  name: string;
  logoUrl: string;
  logoPath: string | null;
  moves: number | null;
  trades: number | null;
  regularSeasonRank: number | null;
  regularSeasonWins: number | null;
  regularSeasonLosses: number | null;
  regularSeasonTies: number | null;
  pointsFor: number | null;
  pointsAgainst: number | null;
  finalRank: number | null;
};

export type ImportLineupSlotDto = {
  externalTeamId: string;
  slot: string;
  playerId: string;
  playerName: string;
  playerPosition: string;
  points: number;
  status: 'starter' | 'bench';
};

export type ImportMatchupDto = {
  week: number;
  phase: 'regular' | 'playoff';
  teamAExternalTeamId: string;
  teamBExternalTeamId: string;
  teamAScore: number;
  teamBScore: number;
  winnerExternalTeamId: string | null;
  slots: ImportLineupSlotDto[];
};

export type ImportDraftPickDto = {
  externalTeamId: string;
  round: number;
  pickInRound: number;
  pickOverall: number;
  playerId: string;
  playerName: string;
  playerPosition: string;
};

export type ImportSeasonDto = {
  year: number;
  provider: NflProvider;
  externalSeasonId: string;
  teams: ImportTeamDto[];
  matchups: ImportMatchupDto[];
  draftPicks: ImportDraftPickDto[];
};

/** Public URL prefix for self-hosted WYML logos (files under client/public). */
export const WYML_LOGO_PUBLIC_PREFIX = '/archive/wyml/logos';

export function parseRecord(record: string): ParsedRecord {
  const parts = record.trim().split('-');
  if (parts.length !== 3) {
    throw new Error(`Invalid record "${record}"`);
  }
  const wins = Number(parts[0]);
  const losses = Number(parts[1]);
  const ties = Number(parts[2]);
  if (![wins, losses, ties].every((n) => Number.isFinite(n))) {
    throw new Error(`Invalid record numbers in "${record}"`);
  }
  return { wins, losses, ties };
}

export function resolveLogoPath(
  teamLogoUrl: string,
  manifest: LogoManifest,
  publicPrefix: string = WYML_LOGO_PUBLIC_PREFIX
): string | null {
  const entry = manifest[teamLogoUrl];
  if (!entry?.file) {
    return null;
  }
  // manifest file is like "assets/logos/DEF.png"
  const basename = entry.file.split('/').pop();
  if (!basename) {
    return null;
  }
  return `${publicPrefix}/${basename}`;
}

export function inferMatchupPhase(week: number): 'regular' | 'playoff' {
  // NFL Fantasy WYML archives: weeks 15+ are postseason brackets.
  return week >= 15 ? 'playoff' : 'regular';
}

export function buildSeasonImport(args: {
  year: number;
  owners: Record<string, NflOwnerRaw>;
  regularSeason: NflRegularSeasonRow[];
  playoffs: NflPlayoffRow[];
  draft: Record<string, Record<string, NflDraftPickRaw>>;
  matchups: NflMatchupRaw[];
  logoManifest: LogoManifest;
  logoPublicPrefix?: string;
}): ImportSeasonDto {
  const {
    year,
    owners,
    regularSeason,
    playoffs,
    draft,
    matchups,
    logoManifest,
    logoPublicPrefix = WYML_LOGO_PUBLIC_PREFIX,
  } = args;

  const regularByTeam = new Map(regularSeason.map((row) => [row.teamId, row]));
  const playoffByTeam = new Map(playoffs.map((row) => [row.teamId, row]));
  const ownerList = Object.values(owners);
  const finalRanks = resolveFinalRanks(
    ownerList.map((owner) => {
      const regular = regularByTeam.get(owner.id);
      const playoff = playoffByTeam.get(owner.id);
      return {
        teamId: owner.id,
        playoffRank: playoff ? Number(playoff.rank) : null,
        regularSeasonRank: regular ? Number(regular.rank) : null,
      };
    })
  );

  const teams: ImportTeamDto[] = ownerList.map((owner) => {
    const regular = regularByTeam.get(owner.id);
    const record = regular ? parseRecord(regular.record) : null;
    return {
      externalTeamId: owner.id,
      ownerDisplayName: owner.ownerName,
      ownerExternalId: `${year}:${owner.id}`,
      name: owner.teamName,
      logoUrl: owner.teamLogo,
      logoPath: resolveLogoPath(owner.teamLogo, logoManifest, logoPublicPrefix),
      moves: owner.moves !== undefined ? Number(owner.moves) : null,
      trades: owner.trades !== undefined ? Number(owner.trades) : null,
      regularSeasonRank: regular ? Number(regular.rank) : null,
      regularSeasonWins: record?.wins ?? null,
      regularSeasonLosses: record?.losses ?? null,
      regularSeasonTies: record?.ties ?? null,
      pointsFor: regular?.pointsFor ?? null,
      pointsAgainst: regular?.pointsAgainst ?? null,
      finalRank: finalRanks.get(owner.id) ?? null,
    };
  });

  const importMatchups: ImportMatchupDto[] = matchups.map((m) => {
    const slots: ImportLineupSlotDto[] = [];
    for (const side of [m.teamWinner, m.teamLoser]) {
      for (const slot of side.starters ?? []) {
        const normalized = normalizeSlot(slot);
        if (!normalized) {
          continue;
        }
        slots.push({
          externalTeamId: side.teamId,
          ...normalized,
          status: 'starter',
        });
      }
      for (const slot of side.bench ?? []) {
        const normalized = normalizeSlot(slot);
        if (!normalized) {
          continue;
        }
        slots.push({
          externalTeamId: side.teamId,
          ...normalized,
          status: 'bench',
        });
      }
    }
    // Scrape is winner/loser-oriented; map to peer A/B (winner → A) at parse (ADR 0008).
    return {
      week: m.week,
      phase: inferMatchupPhase(m.week),
      teamAExternalTeamId: m.teamWinner.teamId,
      teamBExternalTeamId: m.teamLoser.teamId,
      teamAScore: m.teamWinner.points,
      teamBScore: m.teamLoser.points,
      winnerExternalTeamId: m.teamWinner.teamId,
      slots,
    };
  });

  const draftPicks: ImportDraftPickDto[] = [];
  for (const [roundKey, picks] of Object.entries(draft)) {
    for (const [pickKey, pick] of Object.entries(picks)) {
      draftPicks.push({
        externalTeamId: pick.teamId,
        round: pick.round ?? Number(roundKey),
        pickInRound: pick.pickRound ?? Number(pickKey),
        pickOverall: pick.pickOverall,
        playerId: pick.playerId,
        playerName: pick.playerName,
        playerPosition: pick.playerPosition,
      });
    }
  }
  draftPicks.sort((a, b) => a.pickOverall - b.pickOverall);

  return {
    year,
    provider: 'nfl_fantasy',
    externalSeasonId: String(year),
    teams,
    matchups: importMatchups,
    draftPicks,
  };
}
