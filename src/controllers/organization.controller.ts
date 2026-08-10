import { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";

import { createOrganizationSchema } from "../validators/organization.validator";
import { organizationRegistrationService } from "../services/organization_registration.service";

export const createOrganization = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    // Validate request body
    const data = createOrganizationSchema.parse(req.body);

    // Register organization
    const organization =
      await organizationRegistrationService.createOrganization(data);

    res.status(201).json({
      success: true,
      message: "Organization created successfully.",
      data: organization,
    });
  } catch (error) {
    if (error instanceof ZodError) {
      res.status(400).json({
        success: false,
        message: "Validation failed.",
        errors: error.flatten().fieldErrors,
      });
      return;
    }

    next(error);
  }
};
