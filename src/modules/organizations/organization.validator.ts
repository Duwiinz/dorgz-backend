/**
 * src/modules/organizations/organization.validator.ts
 *
 * Organization request validators.
 */

import { z } from "zod";

export const discoverOrganizationsQuerySchema = z.object({
  search: z.string().trim().optional(),
  category: z.string().trim().optional(),
});

export type DiscoverOrganizationsQueryInput = z.infer<
  typeof discoverOrganizationsQuerySchema
>;
