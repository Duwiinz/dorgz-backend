import { db } from "../../config/firebase";
import { AppError } from "../../shared/errors/app-error";
import { ErrorCodes } from "../../shared/errors/error-codes";
import { MembershipRepository } from "./membership.repository";
import { MembershipStatus } from "./membership.types";

export class MembershipService {
  constructor(
    private readonly membershipRepository: MembershipRepository
  ) {}

  async getPendingMembers(organizationId: string) {
    return this.membershipRepository.findPendingByOrganization(
      organizationId
    );
  }

  async getOrganizationMembers(organizationId: string) {
    return this.membershipRepository.findByOrganization(
      organizationId
    );
  }

  async approveMember(
    membershipId: string,
    approvedBy: string
  ) {
    const membership =
      await this.membershipRepository.findById(
        membershipId
      );

    if (!membership) {
      throw new AppError(
        "Membership not found",
        404,
        ErrorCodes.MEMBERSHIP_NOT_FOUND
      );
    }

    if (
      membership.membershipStatus !==
      MembershipStatus.PENDING
    ) {
      throw new AppError(
        "Membership is not pending approval",
        409,
        ErrorCodes.INVALID_OPERATION
      );
    }

    await this.membershipRepository.approveMembership(
      membershipId,
      approvedBy,
      membership.organizationId
    );

    return {
      success: true,
      message: "Member approved successfully",
    };
  }

  async rejectMember(
    membershipId: string,
    rejectedBy: string,
    reason?: string
  ) {
    const membership =
      await this.membershipRepository.findById(
        membershipId
      );

    if (!membership) {
      throw new AppError(
        "Membership not found",
        404,
        ErrorCodes.MEMBERSHIP_NOT_FOUND
      );
    }

    if (
      membership.membershipStatus !==
      MembershipStatus.PENDING
    ) {
      throw new AppError(
        "Membership is not pending approval",
        409,
        ErrorCodes.INVALID_OPERATION
      );
    }

    await this.membershipRepository.rejectMembership(
      membershipId,
      rejectedBy,
      reason
    );

    return {
      success: true,
      message: "Member rejected successfully",
    };
  }
}

export const membershipService =
  new MembershipService(
    new MembershipRepository(db)
  );
  