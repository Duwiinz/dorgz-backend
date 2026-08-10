/**
 * src/modules/roles/role.repository.ts
 *
 * Role Firestore repository.
 */

import type { Firestore } from "firebase-admin/firestore";

import { Collections } from "../../constants/collections";
import { BaseRepository } from "../../shared/database/base.repository";

import type { Role } from "./role.types";
import { RoleType } from "./role.types";

export class RoleRepository extends BaseRepository<Role> {
  constructor(db: Firestore) {
    super(db, Collections.ROLES);
  }

  /**
   * Finds a role by slug.
   */
  async findBySlug(slug: string): Promise<Role | null> {
    const snapshot = await this.collection
      .where("slug", "==", slug)
      .limit(1)
      .get();

    if (snapshot.empty) {
      return null;
    }

    return snapshot.docs[0].data() as Role;
  }

  /**
   * Finds all roles belonging to an organization.
   */
  async findByOrganization(
    organizationId: string
  ): Promise<Role[]> {
    const snapshot = await this.collection
      .where("organizationId", "==", organizationId)
      .get();

    return snapshot.docs.map(
      (doc) => doc.data() as Role
    );
  }

  /**
   * Finds all system roles.
   */
  async findSystemRoles(): Promise<Role[]> {
    const snapshot = await this.collection
      .where("type", "==", RoleType.SYSTEM)
      .get();

    return snapshot.docs.map(
      (doc) => doc.data() as Role
    );
  }

  /**
   * Finds all custom roles.
   */
  async findCustomRoles(
    organizationId: string
  ): Promise<Role[]> {
    const snapshot = await this.collection
      .where("organizationId", "==", organizationId)
      .where("type", "==", RoleType.CUSTOM)
      .get();

    return snapshot.docs.map(
      (doc) => doc.data() as Role
    );
  }
}
