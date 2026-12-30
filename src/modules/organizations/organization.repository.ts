/**
 * src/modules/organizations/organization.repository.ts
 *
 * Organization Firestore repository.
 */

import type {
  DocumentData,
  Firestore,
} from "firebase-admin/firestore";

import { Collections } from "../../constants/collections";
import { BaseRepository } from "../../shared/database/base.repository";
import type { PublicOrganizationRecord } from "./organization.types";

export interface Organization {
  id: string;
  organizationCode: string;
  name: string;
  status?: string;
  isVerified?: boolean;
  /**
   * Number of ACTIVE (approved) memberships.
   * Pending and rejected memberships do not count.
   */
  memberCount?: number;
  logoUrl?: string | null;
}

export class OrganizationRepository extends BaseRepository<Organization> {
  constructor(db: Firestore) {
    super(db, Collections.ORGANIZATIONS);
  }

  private mapDocument(
    id: string,
    data: DocumentData
  ): Organization {
    return {
      id,
      organizationCode: data.organizationCode ?? "",
      name: data.organizationName ?? data.name ?? "",
      status: data.status,
      isVerified: Boolean(data.isVerified),
      memberCount: data.memberCount,
      logoUrl: data.logo?.url ?? null,
    };
  }

  /**
   * Find organization by document ID with normalized fields.
   */
  async findById(
    id: string
  ): Promise<Organization | null> {
    const doc = await this.collectionRef.doc(id).get();

    if (!doc.exists) {
      return null;
    }

    const data = doc.data();

    if (!data) {
      return null;
    }

    return this.mapDocument(doc.id, data);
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

    const doc = snapshot.docs[0];

    return this.mapDocument(doc.id, doc.data());
  }

  /**
   * Fetch all active organizations mapped to safe public discovery fields.
   * Never exposes bank details, executive contacts, owner IDs, or emails.
   */
  async findActiveForDiscovery(): Promise<PublicOrganizationRecord[]> {
    const snapshot = await this.collectionRef
      .where("status", "==", "active")
      .get();

    return snapshot.docs.map((doc) => {
      const data = doc.data();

      return {
        id: doc.id,
        name: data.organizationName ?? data.name ?? "",
        shortName: data.organizationShortName ?? "",
        organizationCode: data.organizationCode ?? "",
        category: data.category ?? "",
        description: data.description ?? "",
        logoUrl: data.logo?.url ?? null,
        location: {
          city: data.location?.city ?? "",
          state: data.location?.state ?? "",
          country: data.location?.country ?? "",
        },
        isVerified: Boolean(data.isVerified),
        subscriptionStatus: data.subscriptionStatus ?? null,
        memberCount:
          typeof data.memberCount === "number"
            ? data.memberCount
            : undefined,
      };
    });
  }
}
