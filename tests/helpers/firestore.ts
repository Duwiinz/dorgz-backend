import type { Firestore } from "firebase-admin/firestore";
import { Collections } from "../../src/models/collections";

const DEFAULT_COLLECTIONS = Object.values(Collections);
const BATCH_LIMIT = 450;

export async function clearCollections(
  db: Firestore,
  collectionNames: string[] = DEFAULT_COLLECTIONS
): Promise<void> {
  for (const collectionName of collectionNames) {
    await clearCollection(db, collectionName);
  }
}

export async function clearCollection(
  db: Firestore,
  collectionName: string
): Promise<void> {
  let snapshot = await db.collection(collectionName).limit(BATCH_LIMIT).get();

  while (!snapshot.empty) {
    const batch = db.batch();
    snapshot.docs.forEach((doc) => batch.delete(doc.ref));
    await batch.commit();
    snapshot = await db.collection(collectionName).limit(BATCH_LIMIT).get();
  }
}

export async function seedDatabase(
  db: Firestore,
  data: Record<string, Array<{ id: string; data: Record<string, unknown> }>>
): Promise<void> {
  const batch = db.batch();

  Object.entries(data).forEach(([collectionName, documents]) => {
    documents.forEach((document) => {
      batch.set(db.collection(collectionName).doc(document.id), document.data);
    });
  });

  await batch.commit();
}
