import { Link } from '@tanstack/react-router';
import { useAuthActions } from '@convex-dev/auth/react';
import { usePermission, useTenantsData } from '@djpanda/convex-tenants/react';
import { useQuery } from 'convex/react';
import { LogOut, User, Zap } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { toast } from 'sonner';
import { ThemeToggle } from '@/components/theme-toggle';
import { ImpersonationBanner } from '@/components/impersonation-banner';
import { OrganizationContextControl } from '@/components/organization-context-control';
import { api } from '../../../convex/_generated/api';

export function Dashboard() {
  const { signOut } = useAuthActions();
  const currentUser = useQuery(api.users.current, {});
  const onboardingStatus = useQuery(api.onboarding.getMyOnboardingStatus, {});
  const isPlatformAdmin = useQuery(api.platform.isCurrentUserPlatformAdmin, {});
  const { currentOrganization, isOrganizationsLoading } = useTenantsData();
  const canManageSettings = usePermission({
    organizationId: currentOrganization?._id,
    permission: 'settings:manage',
    checkPermissionQuery: api.tenants.checkPermission,
  });

  const handleSignOut = async () => {
    try {
      await signOut();
      toast.success('You have been signed out successfully.');
    } catch {
      toast.error('Failed to sign out');
    }
  };

  const displayName = currentUser?.name ?? 'User';
  const displayEmail = currentUser?.email ?? 'Signed in with Convex Auth';
  const avatarFallback = displayName.charAt(0).toUpperCase() || 'U';

  return (
    <div className="min-h-screen flex flex-col">
      <ImpersonationBanner />
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-14 items-center justify-between gap-4 px-4 md:px-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-md bg-primary flex items-center justify-center">
              <Zap className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="font-semibold text-lg hidden sm:inline-block">Fantasy HoF</span>
            <div data-testid="org-switcher">
              <OrganizationContextControl isPlatformAdmin={Boolean(isPlatformAdmin)} />
            </div>
          </div>
          <div className="flex items-center gap-2">
            {canManageSettings.allowed ? (
              <Link to="/settings/members">
                <Button variant="ghost" size="sm" data-testid="nav-settings-members">
                  Members
                </Button>
              </Link>
            ) : null}
            {isPlatformAdmin ? (
              <Link to="/admin">
                <Button variant="ghost" size="sm" data-testid="nav-platform-admin">
                  Admin
                </Button>
              </Link>
            ) : null}
            <ThemeToggle />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  className="relative h-9 w-9 rounded-full"
                  data-testid="button-user-menu"
                >
                  <Avatar className="h-9 w-9">
                    <AvatarImage src={currentUser?.image ?? undefined} />
                    <AvatarFallback>{avatarFallback}</AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-medium leading-none">{displayName}</p>
                    <p className="text-xs leading-none text-muted-foreground">{displayEmail}</p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem data-testid="menu-profile">
                  <User className="mr-2 h-4 w-4" />
                  Profile
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleSignOut} data-testid="menu-signout">
                  <LogOut className="mr-2 h-4 w-4" />
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      <main className="flex-1 container px-4 md:px-6 py-6 md:py-8">
        <div className="mx-auto max-w-6xl space-y-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Fantasy HoF</h1>
            <p className="mt-1 text-muted-foreground">
              {currentOrganization
                ? `League: ${currentOrganization.name}.`
                : 'Select a League to get started.'}
            </p>
          </div>

          {currentUser && isOrganizationsLoading ? (
            <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
              Loading your Leagues...
            </div>
          ) : null}

          {currentUser && !isOrganizationsLoading && !currentOrganization && !isPlatformAdmin ? (
            <div
              className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground"
              data-testid="waiting-for-invitation"
            >
              {onboardingStatus?.status === 'invited'
                ? 'Your invitation is ready. Sign in with Google using your invited email to activate access.'
                : 'Waiting for a League Invite Link. Contact your League Admin.'}
            </div>
          ) : null}

          {currentUser && !isOrganizationsLoading && !currentOrganization && isPlatformAdmin ? (
            <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
              Platform admin account detected. Use the{' '}
              <Link to="/admin" className="underline">
                admin panel
              </Link>{' '}
              to provision Leagues and Members.
            </div>
          ) : null}

          {currentUser && currentOrganization ? (
            <div
              className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground"
              data-testid="league-home-placeholder"
            >
              <p className="mb-3">
                League archive home for {currentOrganization.name}
                {currentOrganization.slug ? (
                  <>
                    {' '}
                    —{' '}
                    <Link
                      to="/league/$leagueSlug"
                      params={{ leagueSlug: currentOrganization.slug }}
                      className="underline"
                    >
                      open public archive
                    </Link>
                  </>
                ) : null}
              </p>
            </div>
          ) : null}
        </div>
      </main>

      <footer className="border-t py-4">
        <div className="container px-4 md:px-6">
          <p className="text-center text-sm text-muted-foreground">Fantasy HoF</p>
        </div>
      </footer>
    </div>
  );
}
