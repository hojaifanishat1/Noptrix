import { Types } from "mongoose";

import { enqueueNotificationCreated } from "../../jobs/notification.job";
import { logger } from "../../utils/logger";
import { Admin, ADMIN_STATUSES } from "../admins/admin.model";
import { Employee, EMPLOYEE_STATUSES } from "../employees/employee.model";
import { Owner, OWNER_STATUSES } from "../owners/owner.model";
import { Permission, PERMISSION_STATUSES } from "../permissions/permission.model";
import { RolePermission } from "../role-permissions/role.permission.model";
import { User, USER_STATUSES } from "../users/user.model";
import { createNotification } from "./notification.service";
import {
  NOTIFICATION_CHANNELS,
  NOTIFICATION_TYPES,
  type CreateNotificationInput,
} from "./notification.types";

type NotificationEventContent = Omit<CreateNotificationInput, "recipientId">;

const notifyRecipient = async (
  recipientId: Types.ObjectId | string,
  content: NotificationEventContent,
): Promise<void> => {
  try {
    const notification = await createNotification({
      ...content,
      recipientId,
      channels: [NOTIFICATION_CHANNELS.IN_APP],
    });
    await enqueueNotificationCreated(
      { userId: notification.recipientId.toString() },
      notification.title,
      notification.message,
      notification.priority,
      notification.metadata,
      notification._id.toString(),
    );
  } catch (error) {
    logger.error(
      {
        error,
        recipientId: String(recipientId),
        type: content.type,
        entityId: content.entityId,
      },
      "Unable to persist or queue a business notification.",
    );
  }
};

export const notifyRecipientOfBusinessEvent = notifyRecipient;

export const notifyPaymentOutcome = async (input: {
  readonly paymentId: Types.ObjectId | string;
  readonly orderId: Types.ObjectId | string;
  readonly customerId?: Types.ObjectId | string;
  readonly transactionId: string;
  readonly amount: number;
  readonly currency: string;
  readonly status: "success" | "failed";
}): Promise<void> => {
  const isSuccessful = input.status === "success";
  const content: NotificationEventContent = {
    type: isSuccessful
      ? NOTIFICATION_TYPES.PAYMENT_SUCCESS
      : NOTIFICATION_TYPES.PAYMENT_FAILED,
    priority: isSuccessful ? "normal" : "high",
    title: isSuccessful ? "Payment successful" : "Payment failed",
    message: isSuccessful
      ? `Payment for order ${String(input.orderId)} was successful.`
      : `Payment for order ${String(input.orderId)} could not be completed.`,
    entityType: "payment",
    entityId: String(input.paymentId),
    targetUrl: "/admin/payments",
    metadata: {
      entityId: String(input.paymentId),
      paymentId: String(input.paymentId),
      orderId: String(input.orderId),
      status: input.status,
      transactionId: input.transactionId,
      amount: input.amount,
      currency: input.currency,
      actionUrl: "/admin/payments",
    },
  };
  const notifications = [
    notifyAuthorizedAdministrators(["payments.read"], content),
  ];
  if (input.customerId) {
    notifications.push(
      notifyRecipient(input.customerId, {
        ...content,
        title: isSuccessful
          ? "Your payment is confirmed"
          : "Your payment failed",
        targetUrl: "/account/orders",
        metadata: {
          ...content.metadata,
          actionUrl: "/account/orders",
        },
      }),
    );
  }
  await Promise.all(notifications);
};

export const notifyAuthorizedAdministrators = async (
  permissionKeys: readonly string[],
  content: NotificationEventContent,
): Promise<void> => {
  try {
    const [owners, permissions] = await Promise.all([
      Owner.find({ status: OWNER_STATUSES.ACTIVE }).select("userId").lean(),
      Permission.find({
        key: { $in: permissionKeys },
        status: PERMISSION_STATUSES.ACTIVE,
      })
        .select("_id")
        .lean(),
    ]);

    const permissionIds = permissions.map((permission) => permission._id);
    const assignments = permissionIds.length
      ? await RolePermission.find({ permissionId: { $in: permissionIds } })
          .select("roleId")
          .lean()
      : [];
    const roleIds = [...new Set(assignments.map((entry) => entry.roleId.toString()))]
      .filter(Types.ObjectId.isValid)
      .map((id) => new Types.ObjectId(id));

    const [admins, employees] = roleIds.length
      ? await Promise.all([
          Admin.find({
            status: ADMIN_STATUSES.ACTIVE,
            roleId: { $in: roleIds },
          })
            .select("userId")
            .lean(),
          Employee.find({
            status: EMPLOYEE_STATUSES.ACTIVE,
            roleId: { $in: roleIds },
          })
            .select("userId")
            .lean(),
        ])
      : [[], []];

    const recipientIds = [
      ...new Set(
        [
          ...owners.map((owner) => owner.userId.toString()),
          ...admins.map((admin) => admin.userId.toString()),
          ...employees.map((employee) => employee.userId.toString()),
        ].filter(Types.ObjectId.isValid),
      ),
    ].map((id) => new Types.ObjectId(id));
    if (recipientIds.length === 0) return;

    const activeUsers = await User.find({
      _id: { $in: recipientIds },
      status: USER_STATUSES.ACTIVE,
    })
      .select("_id")
      .lean();

    await Promise.all(
      activeUsers.map((user) => notifyRecipient(user._id, content)),
    );
  } catch (error) {
    logger.error(
      { error, permissionKeys, type: content.type, entityId: content.entityId },
      "Unable to resolve authorized notification recipients.",
    );
  }
};
