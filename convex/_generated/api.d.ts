/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as analytics from "../analytics.js";
import type * as archiveBootstrap from "../archiveBootstrap.js";
import type * as auth from "../auth.js";
import type * as authz from "../authz.js";
import type * as claims from "../claims.js";
import type * as collab from "../collab.js";
import type * as crons from "../crons.js";
import type * as emails from "../emails.js";
import type * as espnImport from "../espnImport.js";
import type * as espnImportActions from "../espnImportActions.js";
import type * as files from "../files.js";
import type * as http from "../http.js";
import type * as inviteLinks from "../inviteLinks.js";
import type * as leagueMembers from "../leagueMembers.js";
import type * as leagues from "../leagues.js";
import type * as lib_analyticsMetrics from "../lib/analyticsMetrics.js";
import type * as lib_archiveSeasonWriter from "../lib/archiveSeasonWriter.js";
import type * as lib_auth from "../lib/auth.js";
import type * as lib_claimsRules from "../lib/claimsRules.js";
import type * as lib_clearSeasonHistory from "../lib/clearSeasonHistory.js";
import type * as lib_collabAccess from "../lib/collabAccess.js";
import type * as lib_collabIds from "../lib/collabIds.js";
import type * as lib_espnApi from "../lib/espnApi.js";
import type * as lib_espnImport from "../lib/espnImport.js";
import type * as lib_espnImportValidators from "../lib/espnImportValidators.js";
import type * as lib_finalRanks from "../lib/finalRanks.js";
import type * as lib_forms from "../lib/forms.js";
import type * as lib_googleProvider from "../lib/googleProvider.js";
import type * as lib_invitations from "../lib/invitations.js";
import type * as lib_inviteToken from "../lib/inviteToken.js";
import type * as lib_leagueAdminRules from "../lib/leagueAdminRules.js";
import type * as lib_leagueArchiveAccess from "../lib/leagueArchiveAccess.js";
import type * as lib_leagueMemberAdmin from "../lib/leagueMemberAdmin.js";
import type * as lib_leagueMembership from "../lib/leagueMembership.js";
import type * as lib_matchupOutcome from "../lib/matchupOutcome.js";
import type * as lib_nflFantasyImport from "../lib/nflFantasyImport.js";
import type * as lib_nflImportValidators from "../lib/nflImportValidators.js";
import type * as lib_oauthRedirect from "../lib/oauthRedirect.js";
import type * as lib_onboarding from "../lib/onboarding.js";
import type * as lib_ownerMergeRules from "../lib/ownerMergeRules.js";
import type * as lib_ownerSlugs from "../lib/ownerSlugs.js";
import type * as lib_seasonStatus from "../lib/seasonStatus.js";
import type * as lib_seasonTeardown from "../lib/seasonTeardown.js";
import type * as lib_sleeperApi from "../lib/sleeperApi.js";
import type * as lib_sleeperImport from "../lib/sleeperImport.js";
import type * as lib_sleeperImportValidators from "../lib/sleeperImportValidators.js";
import type * as lib_sleeperSchedule from "../lib/sleeperSchedule.js";
import type * as lib_socialAccess from "../lib/socialAccess.js";
import type * as lib_succession from "../lib/succession.js";
import type * as lib_tenantsClient from "../lib/tenantsClient.js";
import type * as lib_testLoginProvider from "../lib/testLoginProvider.js";
import type * as lib_users from "../lib/users.js";
import type * as nflImport from "../nflImport.js";
import type * as onboarding from "../onboarding.js";
import type * as owners from "../owners.js";
import type * as platform from "../platform.js";
import type * as sleeperImport from "../sleeperImport.js";
import type * as sleeperSync from "../sleeperSync.js";
import type * as social from "../social.js";
import type * as teamFinalRanks from "../teamFinalRanks.js";
import type * as tenants from "../tenants.js";
import type * as testing_e2e from "../testing/e2e.js";
import type * as users from "../users.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  analytics: typeof analytics;
  archiveBootstrap: typeof archiveBootstrap;
  auth: typeof auth;
  authz: typeof authz;
  claims: typeof claims;
  collab: typeof collab;
  crons: typeof crons;
  emails: typeof emails;
  espnImport: typeof espnImport;
  espnImportActions: typeof espnImportActions;
  files: typeof files;
  http: typeof http;
  inviteLinks: typeof inviteLinks;
  leagueMembers: typeof leagueMembers;
  leagues: typeof leagues;
  "lib/analyticsMetrics": typeof lib_analyticsMetrics;
  "lib/archiveSeasonWriter": typeof lib_archiveSeasonWriter;
  "lib/auth": typeof lib_auth;
  "lib/claimsRules": typeof lib_claimsRules;
  "lib/clearSeasonHistory": typeof lib_clearSeasonHistory;
  "lib/collabAccess": typeof lib_collabAccess;
  "lib/collabIds": typeof lib_collabIds;
  "lib/espnApi": typeof lib_espnApi;
  "lib/espnImport": typeof lib_espnImport;
  "lib/espnImportValidators": typeof lib_espnImportValidators;
  "lib/finalRanks": typeof lib_finalRanks;
  "lib/forms": typeof lib_forms;
  "lib/googleProvider": typeof lib_googleProvider;
  "lib/invitations": typeof lib_invitations;
  "lib/inviteToken": typeof lib_inviteToken;
  "lib/leagueAdminRules": typeof lib_leagueAdminRules;
  "lib/leagueArchiveAccess": typeof lib_leagueArchiveAccess;
  "lib/leagueMemberAdmin": typeof lib_leagueMemberAdmin;
  "lib/leagueMembership": typeof lib_leagueMembership;
  "lib/matchupOutcome": typeof lib_matchupOutcome;
  "lib/nflFantasyImport": typeof lib_nflFantasyImport;
  "lib/nflImportValidators": typeof lib_nflImportValidators;
  "lib/oauthRedirect": typeof lib_oauthRedirect;
  "lib/onboarding": typeof lib_onboarding;
  "lib/ownerMergeRules": typeof lib_ownerMergeRules;
  "lib/ownerSlugs": typeof lib_ownerSlugs;
  "lib/seasonStatus": typeof lib_seasonStatus;
  "lib/seasonTeardown": typeof lib_seasonTeardown;
  "lib/sleeperApi": typeof lib_sleeperApi;
  "lib/sleeperImport": typeof lib_sleeperImport;
  "lib/sleeperImportValidators": typeof lib_sleeperImportValidators;
  "lib/sleeperSchedule": typeof lib_sleeperSchedule;
  "lib/socialAccess": typeof lib_socialAccess;
  "lib/succession": typeof lib_succession;
  "lib/tenantsClient": typeof lib_tenantsClient;
  "lib/testLoginProvider": typeof lib_testLoginProvider;
  "lib/users": typeof lib_users;
  nflImport: typeof nflImport;
  onboarding: typeof onboarding;
  owners: typeof owners;
  platform: typeof platform;
  sleeperImport: typeof sleeperImport;
  sleeperSync: typeof sleeperSync;
  social: typeof social;
  teamFinalRanks: typeof teamFinalRanks;
  tenants: typeof tenants;
  "testing/e2e": typeof testing_e2e;
  users: typeof users;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  authz: import("@djpanda/convex-authz/_generated/component.js").ComponentApi<"authz">;
  tenants: import("@djpanda/convex-tenants/_generated/component.js").ComponentApi<"tenants">;
  convexPresence: import("@talentum-ventures/convex-presence/_generated/component.js").ComponentApi<"convexPresence">;
};
