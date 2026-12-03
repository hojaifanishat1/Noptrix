import {
  Schema,
  model,
  type HydratedDocument,
  type Model,
  Types,
} from "mongoose";

export interface INotificationPushSubscription {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  endpointHash: string;
  encryptedSubscription: string;
  expirationTime?: Date;
  lastUsedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const notificationPushSubscriptionSchema =
  new Schema<INotificationPushSubscription>(
    {
      userId: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true,
      },
      endpointHash: {
        type: String,
        required: true,
        select: false,
      },
      encryptedSubscription: {
        type: String,
        required: true,
        select: false,
      },
      expirationTime: Date,
      lastUsedAt: Date,
    },
    {
      timestamps: true,
      versionKey: false,
    },
  );

notificationPushSubscriptionSchema.index(
  { endpointHash: 1 },
  { unique: true, name: "notification_push_endpoint_unique" },
);
notificationPushSubscriptionSchema.index(
  { userId: 1, createdAt: -1 },
  { name: "notification_push_user_createdAt" },
);

export type NotificationPushSubscriptionDocument =
  HydratedDocument<INotificationPushSubscription>;

export const NotificationPushSubscription: Model<INotificationPushSubscription> =
  model<INotificationPushSubscription>(
    "NotificationPushSubscription",
    notificationPushSubscriptionSchema,
  );
