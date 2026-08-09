import { convexAuth, type AuthProviderConfig } from '@convex-dev/auth/server';
import type { MutationCtx } from './_generated/server';
import { createOrUpdateOAuthUser } from './lib/auth';
import { createGoogleProvider } from './lib/googleProvider';
import { resolveOAuthRedirectTo } from './lib/oauthRedirect';
import { createTestLoginProvider } from './lib/testLoginProvider';

function createAuthProviders(): AuthProviderConfig[] {
  const providers: AuthProviderConfig[] = [createGoogleProvider()];
  if (process.env.E2E_AUTH_SECRET?.trim()) {
    providers.push(createTestLoginProvider());
  }
  return providers;
}

function requireSiteUrl(): string {
  const siteUrl = process.env.SITE_URL?.trim();
  if (!siteUrl) {
    throw new Error('Missing environment variable `SITE_URL`');
  }
  return siteUrl;
}

export const { auth, signIn, signOut, store } = convexAuth({
  providers: createAuthProviders(),
  callbacks: {
    async createOrUpdateUser(ctx, args) {
      return await createOrUpdateOAuthUser(ctx as MutationCtx, args);
    },
    async redirect({ redirectTo }) {
      return resolveOAuthRedirectTo(requireSiteUrl(), redirectTo);
    },
  },
});
