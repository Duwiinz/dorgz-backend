/**
 * src/modules/organizations/organization.controller.ts
 *
 * Organization HTTP controller.
 */

import type { Request, Response } from "express";

import { organizationModuleService } from "./organization.service";
import { discoverOrganizationsQuerySchema } from "./organization.validator";

export const organizationModuleController = {
  async listPublic(
    req: Request,
    res: Response
  ): Promise<void> {
    const query = discoverOrganizationsQuerySchema.parse(
      req.query
    );

    const organizations =
      await organizationModuleService.listPublicOrganizations(
        query
      );

    res.status(200).json({
      success: true,
      message: "Organizations retrieved successfully",
      data: organizations,
    });
  },
};
