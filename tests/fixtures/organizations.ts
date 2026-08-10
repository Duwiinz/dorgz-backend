import { createOrganization } from "../helpers/factories";

export const pendingOrganizationFixture = createOrganization();

export const activeOrganizationFixture = createOrganization({
  id: "org_active",
  organizationCode: "ORG-ACTIVE",
  organizationName: "Active Test Organization",
  organizationSlug: "active-test-organization",
  isActive: true,
  isVerified: true,
});
