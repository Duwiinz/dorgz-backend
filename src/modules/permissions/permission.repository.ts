/**
 * src/modules/permissions/permission.repository.ts
 *
 * Permission Firestore repository.
 */

import type { Firestore } from "firebase-admin/firestore";

import { Collections } from "../../constants/collections";
import { BaseRepository } from "../../shared/database/base.repository";

import type { Permission } from "./permission.types";
import { PermissionCategory } from "./permission.types";

export class PermissionRepository extends BaseRepository<Permission> {
  constructor(db: Firestore) {
    super(db, Collections.PERMISSIONS);
  }

  /**
   * Finds a permission by slug.
   */
  async findBySlug(slug: string): Promise<Permission | null> {
    const snapshot = await this.collection
      .where("slug", "==", slug)
      .limit(1)
      .get();

    if (snapshot.empty) {
      return null;
    }

    return snapshot.docs[0].data() as Permission;
  }

  /**
   * Finds permissions by category.
   */
  async findByCategory(
    category: PermissionCategory
  ): Promise<Permission[]> {
    const snapshot = await this.collection
      .where("category", "==", category)
      .get();

    return snapshot.docs.map(
      (doc) => doc.data() as Permission
    );
  }

  /**
   * Returns all system permissions.
   */
  async findSystemPermissions(): Promise<Permission[]> {
    const snapshot = await this.collection
      .where("isSystemPermission", "==", true)
      .get();

    return snapshot.docs.map(
      (doc) => doc.data() as Permission
    );
  }
}
