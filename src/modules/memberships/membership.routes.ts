import { Router } from "express";

import { membershipController } from "./membership.controller";
import { asyncHandler } from "../../utils/asyncHandler";

const router = Router();

// Get pending members for an organization
router.get(
  "/pending",
  asyncHandler(membershipController.pending)
);

// Get all members for an organization
router.get(
  "/organization/:organizationId",
  asyncHandler(
    membershipController.organizationMembers
  )
);

// Approve a membership
router.patch(
  "/:membershipId/approve",
  asyncHandler(membershipController.approve)
);

// Reject a membership
router.patch(
  "/:membershipId/reject",
  asyncHandler(membershipController.reject)
);

export default router;
