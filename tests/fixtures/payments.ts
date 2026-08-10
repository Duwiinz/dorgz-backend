import { createPendingPayment } from "../helpers/factories";
import { PaymentStatus } from "../../src/types";

export const pendingPaymentFixture = createPendingPayment();

export const successfulPaymentFixture = createPendingPayment({
  id: "pay_success",
  reference: "DORGZ-PAY-success",
  status: PaymentStatus.SUCCESS,
});
