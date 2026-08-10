import { createSubscription } from "../helpers/factories";
import { SubscriptionStatus } from "../../src/types";

export const activeSubscriptionFixture = createSubscription();

export const expiredSubscriptionFixture = createSubscription({
  id: "sub_expired",
  status: SubscriptionStatus.EXPIRED,
});
