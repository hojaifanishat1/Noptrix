import webpush from "web-push";

import { env } from "../../config/env";
import { logger } from "../../utils/logger";
import {
  decryptJson,
  encryptJson,
  encryptionKeyFromBase64,
  sha256,
} from "../../utils/encryption";
import { ApiError } from "../../utils/ApiError";
import { NotificationPushSubscription } from "./notification-push-subscription.model";

export interface BrowserPushSubscriptionInput {
  readonly endpoint: string;
  readonly expirationTime?: number | null;
  readonly keys: {
    readonly p256dh: string;
    readonly auth: string;
  };
}

export interface BrowserPushNotification {
  readonly id: string;
  readonly title: string;
  readonly message: string;
  readonly targetUrl?: string;
  readonly priority: string;
}

interface StoredWebPushSubscription {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
}

const MAX_SUBSCRIPTIONS_PER_USER = 10;
const allowedPushHosts = [
  "fcm.googleapis.com",
  "fcmregistrations.googleapis.com",
  "updates.push.services.mozilla.com",
  "push.services.mozilla.com",
  "web.push.apple.com",
  "notify.windows.com",
];

const isConfigured =
  Boolean(env.VAPID_PUBLIC_KEY) &&
  Boolean(env.VAPID_PRIVATE_KEY) &&
  Boolean(env.VAPID_SUBJECT) &&
  Boolean(env.PUSH_SUBSCRIPTION_ENCRYPTION_KEY);

if (isConfigured) {
  webpush.setVapidDetails(
    env.VAPID_SUBJECT!,
    env.VAPID_PUBLIC_KEY!,
    env.VAPID_PRIVATE_KEY!,
  );
}

const getEncryptionKey = (): Buffer => {
  if (!env.PUSH_SUBSCRIPTION_ENCRYPTION_KEY) {
    throw ApiError.internal(
      "Browser push subscription encryption is not configured.",
    );
  }
  return encryptionKeyFromBase64(env.PUSH_SUBSCRIPTION_ENCRYPTION_KEY);
};

const normalizeEndpoint = (endpoint: string): URL => {
  let url: URL;
  try {
    url = new URL(endpoint);
  } catch {
    throw ApiError.badRequest("Invalid push subscription endpoint.");
  }

  const allowedHost = allowedPushHosts.some(
    (host) => url.hostname === host || url.hostname.endsWith(`.${host}`),
  );
  if (
    url.protocol !== "https:" ||
    !allowedHost ||
    url.username ||
    url.password ||
    url.port
  ) {
    throw ApiError.badRequest("Unsupported push subscription endpoint.");
  }
  return url;
};

const validateKey = (key: string, expectedBytes: number): boolean => {
  if (!/^[A-Za-z0-9_-]+$/.test(key)) return false;
  return Buffer.from(key, "base64url").length === expectedBytes;
};

export const getBrowserPushConfiguration = (): {
  readonly configured: boolean;
  readonly publicKey: string | null;
} => ({
  configured: isConfigured,
  publicKey: isConfigured ? env.VAPID_PUBLIC_KEY! : null,
});

export const registerBrowserPushSubscription = async (
  userId: string,
  subscription: BrowserPushSubscriptionInput,
): Promise<void> => {
  if (!isConfigured) {
    throw new ApiError("Browser push is not configured.", {
      statusCode: 503,
      code: "BROWSER_PUSH_UNAVAILABLE",
    });
  }

  normalizeEndpoint(subscription.endpoint);
  if (
    !validateKey(subscription.keys.p256dh, 65) ||
    !validateKey(subscription.keys.auth, 16)
  ) {
    throw ApiError.badRequest("Invalid push subscription keys.");
  }

  const endpointHash = sha256(subscription.endpoint);
  const existing = await NotificationPushSubscription.findOne({
    endpointHash,
  })
    .select("userId +endpointHash")
    .lean();
  if (existing && existing.userId.toString() !== userId) {
    throw ApiError.conflict(
      "This browser push subscription is already associated with another account.",
    );
  }

  if (!existing) {
    const subscriptionCount = await NotificationPushSubscription.countDocuments(
      {
        userId,
      },
    );
    if (subscriptionCount >= MAX_SUBSCRIPTIONS_PER_USER) {
      throw ApiError.badRequest(
        `A maximum of ${MAX_SUBSCRIPTIONS_PER_USER} browser subscriptions is allowed.`,
      );
    }
  }

  const encryptedSubscription = encryptJson<StoredWebPushSubscription>(
    {
      endpoint: subscription.endpoint,
      keys: { ...subscription.keys },
    },
    { key: getEncryptionKey() },
  );

  await NotificationPushSubscription.findOneAndUpdate(
    { endpointHash, userId },
    {
      $set: {
        userId,
        endpointHash,
        encryptedSubscription,
        expirationTime: subscription.expirationTime
          ? new Date(subscription.expirationTime)
          : undefined,
      },
    },
    { upsert: true, new: true, runValidators: true },
  );
};

export const removeBrowserPushSubscription = async (
  userId: string,
  endpoint: string,
): Promise<void> => {
  normalizeEndpoint(endpoint);
  await NotificationPushSubscription.deleteOne({
    userId,
    endpointHash: sha256(endpoint),
  });
};

export const sendBrowserPushNotification = async (
  userId: string,
  notification: BrowserPushNotification,
): Promise<{
  readonly sent: number;
  readonly failed: number;
  readonly expired: number;
}> => {
  if (!isConfigured) {
    return { sent: 0, failed: 0, expired: 0 };
  }

  const subscriptions = await NotificationPushSubscription.find({ userId })
    .select("+encryptedSubscription")
    .lean();

  let sent = 0;
  let failed = 0;
  let expired = 0;

  const payload = JSON.stringify({
    id: notification.id,
    title: notification.title,
    message: notification.message,
    targetUrl: notification.targetUrl,
    priority: notification.priority,
  });

  await Promise.all(
    subscriptions.map(async (storedSubscription) => {
      const subscription = decryptJson<StoredWebPushSubscription>(
        storedSubscription.encryptedSubscription,
        { key: getEncryptionKey() },
      );
      try {
        await webpush.sendNotification(subscription, payload, {
          TTL: 3600,
          urgency: notification.priority === "critical" ? "high" : "normal",
          topic: notification.id.slice(-32),
        });
        sent += 1;
        await NotificationPushSubscription.updateOne(
          { _id: storedSubscription._id },
          { $set: { lastUsedAt: new Date() } },
        );
      } catch (error) {
        const statusCode =
          typeof error === "object" &&
          error !== null &&
          "statusCode" in error &&
          typeof error.statusCode === "number"
            ? error.statusCode
            : undefined;
        if (statusCode === 404 || statusCode === 410) {
          expired += 1;
          await NotificationPushSubscription.deleteOne({
            _id: storedSubscription._id,
          });
          return;
        }
        failed += 1;
        logger.warn(
          { error, subscriptionId: storedSubscription._id.toString() },
          "Browser push delivery failed.",
        );
      }
    }),
  );

  return { sent, failed, expired };
};
