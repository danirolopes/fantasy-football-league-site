import { v } from 'convex/values';
import {
  importDraftPickValidator,
  importLineupSlotValidator,
  importTeamValidator,
} from './nflImportValidators';

export { importDraftPickValidator, importLineupSlotValidator, importTeamValidator };

export const sleeperImportMatchupValidator = v.object({
  week: v.number(),
  phase: v.union(v.literal('regular'), v.literal('playoff')),
  teamAExternalTeamId: v.string(),
  teamBExternalTeamId: v.string(),
  teamAScore: v.number(),
  teamBScore: v.number(),
  winnerExternalTeamId: v.union(v.string(), v.null()),
  slots: v.array(importLineupSlotValidator),
});
