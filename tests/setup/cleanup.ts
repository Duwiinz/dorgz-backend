import { db } from "../../src/config/firebase";
import { clearCollections } from "../helpers/firestore";

export async function cleanFirestore(): Promise<void> {
  await clearCollections(db);
}
