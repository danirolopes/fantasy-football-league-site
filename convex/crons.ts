import { cronJobs } from 'convex/server';
import { internal } from './_generated/api';

/**
 * Tuesday ~6am ET weekly Sleeper sync.
 * Cron is UTC; we fire at 10:00 and 11:00 UTC so EST/EDT both hit local 6am,
 * then `runWeeklySyncWindow` gates on America/New_York.
 */
const crons = cronJobs();

crons.cron(
  'sleeper weekly sync window (10 UTC)',
  '0 10 * * 2',
  internal.sleeperSync.runWeeklySyncWindow
);

crons.cron(
  'sleeper weekly sync window (11 UTC)',
  '0 11 * * 2',
  internal.sleeperSync.runWeeklySyncWindow
);

export default crons;
