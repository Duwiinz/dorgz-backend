import dotenv from "dotenv";
import path from "path";

dotenv.config({
  path: path.resolve(__dirname, "../../.env.test"),
  override: true,
});

process.env.NODE_ENV = "test";
process.env.FIREBASE_PROJECT_ID =
  process.env.FIREBASE_PROJECT_ID ?? "dorgz-test";
process.env.GCLOUD_PROJECT =
  process.env.GCLOUD_PROJECT ?? process.env.FIREBASE_PROJECT_ID;
process.env.FIRESTORE_EMULATOR_HOST =
  process.env.FIRESTORE_EMULATOR_HOST ?? "127.0.0.1:8080";
process.env.PAYSTACK_SECRET_KEY =
  process.env.PAYSTACK_SECRET_KEY ?? "test_paystack_secret_key";
process.env.PAYSTACK_WEBHOOK_SECRET =
  process.env.PAYSTACK_WEBHOOK_SECRET ?? "test_paystack_webhook_secret";
process.env.JWT_SECRET = process.env.JWT_SECRET ?? "test_jwt_secret";
