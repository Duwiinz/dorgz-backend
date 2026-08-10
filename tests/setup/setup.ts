import "../mocks/paystack.mock";
import { cleanFirestore } from "./cleanup";
import { resetPaystackMocks } from "../mocks/paystack.mock";

beforeEach(async () => {
  resetPaystackMocks();
  await cleanFirestore();
});

afterEach(async () => {
  await cleanFirestore();
  jest.restoreAllMocks();
});
