/**
 * src/modules/dashboard/dashboard.service.ts
 *
 * Read-only aggregator service for the member home dashboard.
 *
 * Composes shared domain repositories to return the full home screen
 * payload in a single round trip. Sections backed by modules not yet
 * implemented return stable empty/zero defaults matching the final contract.
 */

import {
  organizationRepository,
  userRepository,
} from "../../shared/container";
import { AppError } from "../../shared/errors/app-error";
import { ErrorCodes } from "../../shared/errors/error-codes";
import type { Membership } from "../memberships/membership.types";
import type { OrganizationRepository } from "../organizations/organization.repository";
import type { UserRepository } from "../users/user.repository";
import type { DashboardData } from "./dashboard.types";

export class DashboardService {
  constructor(
    private readonly users: UserRepository,
    private readonly organizations: OrganizationRepository
  ) {}

  async getDashboard(
    userId: string,
    membership: Membership
  ): Promise<DashboardData> {
    const [user, organization] = await Promise.all([
      this.users.findById(userId),
      this.organizations.findById(membership.organizationId),
    ]);

    if (!user) {
      throw new AppError(
        "User not found",
        404,
        ErrorCodes.USER_NOT_FOUND
      );
    }

    if (!organization) {
      throw new AppError(
        "Organization not found",
        404,
        ErrorCodes.ORGANIZATION_NOT_FOUND
      );
    }

    return {
      user: {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        profilePhotoUrl: user.profilePhoto?.url ?? null,
      },
      activeOrganization: {
        id: organization.id,
        name: organization.name,
        organizationCode: organization.organizationCode,
        isVerified: Boolean(organization.isVerified),
        membershipNumber:
          membership.membershipNumber ?? null,
        membershipStatus: membership.membershipStatus,
        role: membership.role,
        isExecutive: membership.isExecutive,
      },
      notifications: {
        unreadCount: 0,
      },
      attendance: {
        percentage: 0,
        deltaPercent: 0,
        attendedCount: 0,
        totalSessions: 0,
      },
      duesSummary: {
        paidMonths: 0,
        fiscalYear: new Date().getFullYear(),
        pendingAmount: 0,
        currency: "NGN",
        nextDueDate: null,
        dueInDays: null,
      },
      upcomingMeetings: [],
      recentPayments: [],
    };
  }
}

export const dashboardService = new DashboardService(
  userRepository,
  organizationRepository
);
