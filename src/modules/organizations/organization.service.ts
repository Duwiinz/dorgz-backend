/**
 * src/modules/organizations/organization.service.ts
 *
 * Organization discovery service.
 */

import {
  membershipRepository,
  organizationRepository,
} from "../../shared/container";
import type { MembershipRepository } from "../memberships/membership.repository";
import type { OrganizationRepository } from "./organization.repository";
import type {
  DiscoverOrganizationsQuery,
  PublicOrganization,
} from "./organization.types";

export class OrganizationModuleService {
  constructor(
    private readonly organizations: OrganizationRepository,
    private readonly memberships: MembershipRepository
  ) {}

  async listPublicOrganizations(
    query: DiscoverOrganizationsQuery
  ): Promise<PublicOrganization[]> {
    const records =
      await this.organizations.findActiveForDiscovery();

    const categoryFilter = query.category
      ? query.category.toLowerCase()
      : undefined;
    const searchFilter = query.search
      ? query.search.toLowerCase()
      : undefined;

    const filtered = records.filter((org) => {
      if (
        categoryFilter &&
        org.category.toLowerCase() !== categoryFilter
      ) {
        return false;
      }

      if (searchFilter) {
        const haystack = [
          org.name,
          org.shortName,
          org.category,
          org.description,
          org.location.city,
          org.location.state,
        ]
          .join(" ")
          .toLowerCase();

        if (!haystack.includes(searchFilter)) {
          return false;
        }
      }

      return true;
    });

    const resolved = await Promise.all(
      filtered.map(async (org): Promise<PublicOrganization> => {
        const memberCount =
          org.memberCount !== undefined
            ? org.memberCount
            : await this.memberships.countActiveByOrganization(
                org.id
              );

        return {
          ...org,
          memberCount,
        };
      })
    );

    return resolved.sort((a, b) => {
      if (b.memberCount !== a.memberCount) {
        return b.memberCount - a.memberCount;
      }

      return a.name.localeCompare(b.name);
    });
  }
}

export const organizationModuleService =
  new OrganizationModuleService(
    organizationRepository,
    membershipRepository
  );
