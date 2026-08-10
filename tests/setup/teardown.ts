import { admin } from "../../src/config/firebase";

export default async function teardown(): Promise<void> {
  await Promise.all(admin.apps.map((app) => app?.delete()));
}
