import { describe, expect, it } from "vitest";

import {
  notificationPreferencesSchema,
  pushSubscriptionSchema,
  removePushSubscriptionSchema,
} from "../../src/modules/notifications/notification.validator";

describe("notification preference validator", () => {
  it("accepts a partial preference update", () => {
    expect(
      notificationPreferencesSchema.safeParse({
        paymentAlerts: false,
        sound: true,
      }).success,
    ).toBe(true);
  });

  it("rejects empty and unknown preference updates", () => {
    expect(notificationPreferencesSchema.safeParse({}).success).toBe(false);
    expect(
      notificationPreferencesSchema.safeParse({
        allUsers: true,
      }).success,
    ).toBe(false);
  });
});

describe("browser push subscription validators", () => {
  const validSubscription = {
    endpoint: "https://fcm.googleapis.com/fcm/send/subscription-token",
    expirationTime: null,
    keys: {
      p256dh: Buffer.alloc(65, 1).toString("base64url"),
      auth: Buffer.alloc(16, 1).toString("base64url"),
    },
  };

  it("accepts subscription details and endpoint removal", () => {
    expect(pushSubscriptionSchema.safeParse(validSubscription).success).toBe(
      true,
    );
    expect(
      removePushSubscriptionSchema.safeParse({
        endpoint: validSubscription.endpoint,
      }).success,
    ).toBe(true);
  });

  it("rejects malformed or incomplete subscription input", () => {
    expect(
      pushSubscriptionSchema.safeParse({
        ...validSubscription,
        endpoint: "javascript:alert(1)",
      }).success,
    ).toBe(false);
    expect(
      pushSubscriptionSchema.safeParse({
        ...validSubscription,
        keys: { p256dh: "only-one-key" },
      }).success,
    ).toBe(false);
  });
});
