/**
 * src/modules/organizations/organization.types.ts
 *
 * Public organization discovery types.
 */

export interface PublicOrganizationLocation {
  city: string;
  state: string;
  country: string;
}

export interface PublicOrganization {
  id: string;
  name: string;
  shortName: string;
  organizationCode: string;
  category: string;
  description: string;
  logoUrl: string | null;
  location: PublicOrganizationLocation;
  isVerified: boolean;
  subscriptionStatus: string | null;
  memberCount: number;
}

export interface PublicOrganizationRecord
  extends Omit<PublicOrganization, "memberCount"> {
  memberCount: number | undefined;
}

export interface DiscoverOrganizationsQuery {
  search?: string;
  category?: string;
}
