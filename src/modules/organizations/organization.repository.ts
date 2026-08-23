/**
 * src/modules/organizations/organization.repository.ts
 *
 * Organization Firestore repository.
 */

import type { Firestore } from "firebase-admin/firestore";

import { Collections } from "../../constants/collections";
import { BaseRepository } from "../../shared/database/base.repository";

export interface Organization {
  id: string;
  organizationCode: string;
  name: string;
  status?: string;
  /**
   * Number of ACTIVE (approved) memberships.
   * Pending and rejected memberships do not count.
   */
  memberCount?: number;
}

export class OrganizationRepository extends BaseRepository<Organization> {
  constructor(db: Firestore) {
    super(db, Collections.ORGANIZATIONS);
  }

  /**
   * Find organization by public join code.
   */
  async findByCode(
    code: string
  ): Promise<Organization | null> {
    const snapshot = await this.collectionRef
      .where("organizationCode", "==", code)
      .limit(1)
      .get();

    if (snapshot.empty) {
      return null;
    }

    const data = snapshot.docs[0].data();

    return {
      id: snapshot.docs[0].id,
      organizationCode: data.organizationCode,
      name: data.organizationName,
      status: data.status,
    };
  }
}
