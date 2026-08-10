/**
 * src/shared/database/base.repository.ts
 *
 * Base Firestore repository.
 *
 * Shared CRUD operations used across all repositories.
 */

import {
  CollectionReference,
  DocumentData,
  Firestore,
} from "firebase-admin/firestore";

export abstract class BaseRepository<T extends { id: string }> {
  protected readonly collection: CollectionReference<DocumentData>;

  protected constructor(
    protected readonly db: Firestore,
    collectionName: string
  ) {
    this.collection = db.collection(collectionName);
  }

  public get collectionRef(): CollectionReference {
    return this.collection;
  }

  /**
   * Create a document.
   */
  async create(entity: T): Promise<void> {
    await this.collection.doc(entity.id).set(entity);
  }

  /**
   * Find a document by ID.
   */
  async findById(id: string): Promise<T | null> {
    const snapshot = await this.collection.doc(id).get();

    if (!snapshot.exists) {
      return null;
    }

    return snapshot.data() as T;
  }

  /**
   * Update a document.
   */
  async update(
    id: string,
    data: Partial<T>
  ): Promise<void> {
    await this.collection.doc(id).update(data);
  }

  /**
   * Delete a document.
   */
  async deleteById(id: string): Promise<void> {
    await this.collection.doc(id).delete();
  }

  /**
   * Check whether a document exists.
   */
  async existsById(id: string): Promise<boolean> {
    const snapshot = await this.collection.doc(id).get();

    return snapshot.exists;
  }
}
