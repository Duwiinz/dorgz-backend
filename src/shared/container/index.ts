/**
 * src/shared/container/index.ts
 *
 * Composition Root
 *
 * Shared repository instances wired with the Firestore client.
 */

import { db } from "../../config/firebase";

import { MembershipRepository } from "../../modules/memberships/membership.repository";
import { OrganizationRepository } from "../../modules/organizations/organization.repository";
import { UserRepository } from "../../modules/users/user.repository";

export const userRepository = new UserRepository(db);
export const membershipRepository = new MembershipRepository(db);
export const organizationRepository = new OrganizationRepository(db);
