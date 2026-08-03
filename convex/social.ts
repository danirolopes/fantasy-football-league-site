import { ConvexError, v } from 'convex/values';
import type { Id } from './_generated/dataModel';
import { mutation, query, type QueryCtx } from './_generated/server';
import { isPlatformAdmin, requireUserId } from './lib/auth';
import { canDeleteComment } from './lib/claimsRules';
import { canBrowseLeagueArchive, optionalAuthUserId } from './lib/leagueArchiveAccess';
import { isLeagueAdmin, requireLeagueMember } from './lib/leagueMembership';
import { canInteractInLeague } from './lib/socialAccess';

const MAX_COMMENT_LENGTH = 2000;
const ALLOWED_EMOJIS = ['🔥', '😂', '😮', '👏'] as const;

const commentValidator = v.object({
  _id: v.id('comments'),
  body: v.string(),
  createdAt: v.number(),
  authorUserId: v.id('users'),
  authorName: v.union(v.string(), v.null()),
  authorClaimedOwnerName: v.union(v.string(), v.null()),
  canDelete: v.boolean(),
});

async function authorDisplay(ctx: QueryCtx, leagueId: Id<'leagues'>, authorUserId: Id<'users'>) {
  const user = await ctx.db.get(authorUserId);
  const claim = await ctx.db
    .query('claims')
    .withIndex('by_league_and_user', (q) => q.eq('leagueId', leagueId).eq('userId', authorUserId))
    .unique();
  const owner = claim ? await ctx.db.get(claim.ownerId) : null;
  return {
    authorName: user?.name ?? null,
    authorClaimedOwnerName: owner?.displayName ?? null,
  };
}

export const listMatchupComments = query({
  args: {
    slug: v.string(),
    matchupId: v.id('matchups'),
  },
  returns: v.union(
    v.object({
      access: v.literal('full'),
      canComment: v.boolean(),
      comments: v.array(commentValidator),
    }),
    v.object({ access: v.literal('gated') }),
    v.null()
  ),
  handler: async (ctx, args) => {
    const league = await ctx.db
      .query('leagues')
      .withIndex('by_slug', (q) => q.eq('slug', args.slug))
      .unique();
    if (!league) {
      return null;
    }

    const userId = await optionalAuthUserId(ctx);
    if (!(await canBrowseLeagueArchive(ctx, league, userId))) {
      return { access: 'gated' as const };
    }

    const matchup = await ctx.db.get(args.matchupId);
    if (!matchup || matchup.leagueId !== league._id) {
      return null;
    }

    // Public Leagues: anonymous may read comments; private follows archive gate above.
    const comments = (
      await ctx.db
        .query('comments')
        .withIndex('by_matchup', (q) => q.eq('matchupId', args.matchupId))
        .collect()
    ).toSorted((a, b) => a.createdAt - b.createdAt);

    const canComment = await canInteractInLeague(ctx, league.organizationId, userId);
    const actorIsLeagueAdmin = userId
      ? await isLeagueAdmin(ctx, league.organizationId, userId)
      : false;
    const actorIsPlatformAdmin = userId ? await isPlatformAdmin(ctx, userId) : false;

    const enriched = [];
    for (const comment of comments) {
      const display = await authorDisplay(ctx, league._id, comment.authorUserId);
      enriched.push({
        _id: comment._id,
        body: comment.body,
        createdAt: comment.createdAt,
        authorUserId: comment.authorUserId,
        ...display,
        canDelete: userId
          ? canDeleteComment({
              actorUserId: userId,
              authorUserId: comment.authorUserId,
              isLeagueAdmin: actorIsLeagueAdmin,
              isPlatformAdmin: actorIsPlatformAdmin,
            })
          : false,
      });
    }

    return { access: 'full' as const, canComment, comments: enriched };
  },
});

export const listWeekComments = query({
  args: {
    slug: v.string(),
    seasonId: v.id('seasons'),
    week: v.number(),
  },
  returns: v.union(
    v.object({
      access: v.literal('full'),
      canComment: v.boolean(),
      comments: v.array(commentValidator),
    }),
    v.object({ access: v.literal('gated') }),
    v.null()
  ),
  handler: async (ctx, args) => {
    const league = await ctx.db
      .query('leagues')
      .withIndex('by_slug', (q) => q.eq('slug', args.slug))
      .unique();
    if (!league) {
      return null;
    }

    const userId = await optionalAuthUserId(ctx);
    if (!(await canBrowseLeagueArchive(ctx, league, userId))) {
      return { access: 'gated' as const };
    }

    const season = await ctx.db.get(args.seasonId);
    if (!season || season.leagueId !== league._id) {
      return null;
    }

    const comments = (
      await ctx.db
        .query('comments')
        .withIndex('by_season_and_week', (q) =>
          q.eq('seasonId', args.seasonId).eq('week', args.week)
        )
        .collect()
    ).toSorted((a, b) => a.createdAt - b.createdAt);

    const canComment = await canInteractInLeague(ctx, league.organizationId, userId);
    const actorIsLeagueAdmin = userId
      ? await isLeagueAdmin(ctx, league.organizationId, userId)
      : false;
    const actorIsPlatformAdmin = userId ? await isPlatformAdmin(ctx, userId) : false;

    const enriched = [];
    for (const comment of comments) {
      const display = await authorDisplay(ctx, league._id, comment.authorUserId);
      enriched.push({
        _id: comment._id,
        body: comment.body,
        createdAt: comment.createdAt,
        authorUserId: comment.authorUserId,
        ...display,
        canDelete: userId
          ? canDeleteComment({
              actorUserId: userId,
              authorUserId: comment.authorUserId,
              isLeagueAdmin: actorIsLeagueAdmin,
              isPlatformAdmin: actorIsPlatformAdmin,
            })
          : false,
      });
    }

    return { access: 'full' as const, canComment, comments: enriched };
  },
});

export const postMatchupComment = mutation({
  args: {
    leagueId: v.id('leagues'),
    matchupId: v.id('matchups'),
    body: v.string(),
  },
  returns: v.id('comments'),
  handler: async (ctx, args) => {
    const league = await ctx.db.get(args.leagueId);
    if (!league) {
      throw new ConvexError('League not found');
    }
    const { userId } = await requireLeagueMember(ctx, league.organizationId);

    const matchup = await ctx.db.get(args.matchupId);
    if (!matchup || matchup.leagueId !== args.leagueId) {
      throw new ConvexError('Matchup not found');
    }

    const body = args.body.trim();
    if (!body) {
      throw new ConvexError('Comment cannot be empty');
    }
    if (body.length > MAX_COMMENT_LENGTH) {
      throw new ConvexError(`Comment must be at most ${MAX_COMMENT_LENGTH} characters`);
    }

    return await ctx.db.insert('comments', {
      leagueId: args.leagueId,
      authorUserId: userId,
      body,
      createdAt: Date.now(),
      targetType: 'matchup',
      matchupId: args.matchupId,
      seasonId: matchup.seasonId,
      week: matchup.week,
    });
  },
});

export const postWeekComment = mutation({
  args: {
    leagueId: v.id('leagues'),
    seasonId: v.id('seasons'),
    week: v.number(),
    body: v.string(),
  },
  returns: v.id('comments'),
  handler: async (ctx, args) => {
    const league = await ctx.db.get(args.leagueId);
    if (!league) {
      throw new ConvexError('League not found');
    }
    const { userId } = await requireLeagueMember(ctx, league.organizationId);

    const season = await ctx.db.get(args.seasonId);
    if (!season || season.leagueId !== args.leagueId) {
      throw new ConvexError('Season not found');
    }

    const body = args.body.trim();
    if (!body) {
      throw new ConvexError('Comment cannot be empty');
    }
    if (body.length > MAX_COMMENT_LENGTH) {
      throw new ConvexError(`Comment must be at most ${MAX_COMMENT_LENGTH} characters`);
    }

    return await ctx.db.insert('comments', {
      leagueId: args.leagueId,
      authorUserId: userId,
      body,
      createdAt: Date.now(),
      targetType: 'week',
      seasonId: args.seasonId,
      week: args.week,
    });
  },
});

export const deleteComment = mutation({
  args: { commentId: v.id('comments') },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    const comment = await ctx.db.get(args.commentId);
    if (!comment) {
      throw new ConvexError('Comment not found');
    }
    const league = await ctx.db.get(comment.leagueId);
    if (!league) {
      throw new ConvexError('League not found');
    }

    const allowed = canDeleteComment({
      actorUserId: userId,
      authorUserId: comment.authorUserId,
      isLeagueAdmin: await isLeagueAdmin(ctx, league.organizationId, userId),
      isPlatformAdmin: await isPlatformAdmin(ctx, userId),
    });
    if (!allowed) {
      throw new ConvexError('Not allowed to delete this comment');
    }

    await ctx.db.delete(args.commentId);
    return null;
  },
});

export const listReactions = query({
  args: {
    slug: v.string(),
    momentKey: v.string(),
  },
  returns: v.union(
    v.object({
      access: v.literal('full'),
      canReact: v.boolean(),
      counts: v.array(
        v.object({
          emoji: v.string(),
          count: v.number(),
          reactedByMe: v.boolean(),
        })
      ),
    }),
    v.object({ access: v.literal('gated') }),
    v.null()
  ),
  handler: async (ctx, args) => {
    const league = await ctx.db
      .query('leagues')
      .withIndex('by_slug', (q) => q.eq('slug', args.slug))
      .unique();
    if (!league) {
      return null;
    }

    const userId = await optionalAuthUserId(ctx);
    if (!(await canBrowseLeagueArchive(ctx, league, userId))) {
      return { access: 'gated' as const };
    }

    const reactions = await ctx.db
      .query('reactions')
      .withIndex('by_league_and_moment', (q) =>
        q.eq('leagueId', league._id).eq('momentKey', args.momentKey)
      )
      .collect();

    const canReact = await canInteractInLeague(ctx, league.organizationId, userId);

    const byEmoji = new Map<string, { count: number; reactedByMe: boolean }>();
    for (const emoji of ALLOWED_EMOJIS) {
      byEmoji.set(emoji, { count: 0, reactedByMe: false });
    }
    for (const reaction of reactions) {
      const entry = byEmoji.get(reaction.emoji) ?? { count: 0, reactedByMe: false };
      entry.count += 1;
      if (userId && reaction.userId === userId) {
        entry.reactedByMe = true;
      }
      byEmoji.set(reaction.emoji, entry);
    }

    return {
      access: 'full' as const,
      canReact,
      counts: [...byEmoji.entries()].map(([emoji, value]) => ({
        emoji,
        count: value.count,
        reactedByMe: value.reactedByMe,
      })),
    };
  },
});

export const toggleReaction = mutation({
  args: {
    leagueId: v.id('leagues'),
    momentKey: v.string(),
    emoji: v.string(),
  },
  returns: v.object({ reacted: v.boolean() }),
  handler: async (ctx, args) => {
    const league = await ctx.db.get(args.leagueId);
    if (!league) {
      throw new ConvexError('League not found');
    }
    const { userId } = await requireLeagueMember(ctx, league.organizationId);

    if (!(ALLOWED_EMOJIS as readonly string[]).includes(args.emoji)) {
      throw new ConvexError('Unsupported reaction');
    }
    if (!args.momentKey || args.momentKey.length > 200) {
      throw new ConvexError('Invalid moment');
    }

    const existing = await ctx.db
      .query('reactions')
      .withIndex('by_user_moment_emoji', (q) =>
        q.eq('userId', userId).eq('momentKey', args.momentKey).eq('emoji', args.emoji)
      )
      .unique();

    if (existing) {
      await ctx.db.delete(existing._id);
      return { reacted: false };
    }

    await ctx.db.insert('reactions', {
      leagueId: args.leagueId,
      userId,
      createdAt: Date.now(),
      momentKey: args.momentKey,
      emoji: args.emoji,
    });
    return { reacted: true };
  },
});
