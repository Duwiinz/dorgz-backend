import { Request, Response } from "express";

import { membershipService } from "./membership.service";

export const membershipController = {
  async pending(
    req: Request,
    res: Response
  ): Promise<void> {
    const organizationId = req.query
      .organizationId as string;

    const members =
      await membershipService.getPendingMembers(
        organizationId
      );

    res.status(200).json({
      success: true,
      data: members,
    });
  },

  async organizationMembers(
    req: Request,
    res: Response
  ): Promise<void> {
    const organizationId = req.params
      .organizationId;

    const members =
      await membershipService.getOrganizationMembers(
        organizationId
      );

    res.status(200).json({
      success: true,
      data: members,
    });
  },

  async approve(
    req: Request,
    res: Response
  ): Promise<void> {
    const membershipId = req.params.membershipId;

    // Temporary hardcoded admin user.
    // Replace later with authenticated req.user.id
    const approvedBy = "system-admin";

    const result =
      await membershipService.approveMember(
        membershipId,
        approvedBy
      );

    res.status(200).json(result);
  },

  async reject(
    req: Request,
    res: Response
  ): Promise<void> {
    const membershipId = req.params.membershipId;

    const rejectedBy = "system-admin";

    const reason = req.body.reason as
      | string
      | undefined;

    const result =
      await membershipService.rejectMember(
        membershipId,
        rejectedBy,
        reason
      );

    res.status(200).json(result);
  },
};
