import { Link } from '@tanstack/react-router';
import { useTenantsData } from '@djpanda/convex-tenants/react';
import { useQuery } from 'convex/react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { OrganizationContextControl } from '@/components/organization-context-control';
import { api } from '../../../convex/_generated/api';

export function DevTenantsPage() {
  const isPlatformAdmin = useQuery(api.platform.isCurrentUserPlatformAdmin, {});
  const { currentOrganization } = useTenantsData();
  const orgId = currentOrganization?._id;

  return (
    <div className="container space-y-6 px-4 py-8 md:px-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Dev tenants</h1>
          <p className="text-sm text-muted-foreground">League / org context probe for e2e.</p>
        </div>
        <Link to="/">
          <Button variant="outline">Home</Button>
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Current League</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div data-testid="tenant-current-org-id">Org ID: {orgId ?? 'none'}</div>
          <div data-testid="tenant-current-org-name">
            Org name: {currentOrganization?.name ?? 'none'}
          </div>
          <div data-testid="tenant-org-switcher">
            <OrganizationContextControl isPlatformAdmin={Boolean(isPlatformAdmin)} />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
