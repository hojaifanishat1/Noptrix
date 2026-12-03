import type { Request, Response } from "express";
import { Types } from "mongoose";

import { ApiError } from "../../utils/ApiError";
import {
  getAuthenticatedAdminId,
  getAuthenticatedAdminRole,
} from "../../middlewares/adminAuth.middleware";
import { Admin, ADMIN_STATUSES } from "../admins/admin.model";
import { Employee, EMPLOYEE_STATUSES } from "../employees/employee.model";
import { Owner, OWNER_STATUSES } from "../owners/owner.model";
import { User, USER_STATUSES } from "../users/user.model";
import type { IUserNotificationPreferences } from "../users/user.model";
import {
  getBrowserPushConfiguration,
  registerBrowserPushSubscription,
  removeBrowserPushSubscription,
  type BrowserPushSubscriptionInput,
} from "./notification-push.service";
import {
  getUserNotification,
  getUserNotificationSummary,
  listUserNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from "./notification.service";
import {
  publishNotificationRead,
  publishNotificationsRead,
  publishNotificationUnreadCount,
} from "./notification.socket";
import type { NotificationListQueryInput } from "./notification.validator";

const getParam = (req: Request, key: string): string => {
  const value = req.params[key];
  if (typeof value !== "string" || !value.trim()) {
    throw ApiError.badRequest(`Invalid ${key}.`);
  }
  return value;
};

export const getAuthenticatedNotificationRecipientId = async (
  req: Request,
): Promise<string> => {
  const subject = getAuthenticatedAdminId(req);
  if (!Types.ObjectId.isValid(subject)) {
    throw ApiError.unauthorized("Invalid authenticated account.");
  }

  const subjectId = new Types.ObjectId(subject);
  const role = getAuthenticatedAdminRole(req)?.trim().toUpperCase();
  let userId: Types.ObjectId | undefined;

  if (role === "OWNER") {
    if (req.adminAuth?.secretVerified !== true) {
      throw ApiError.forbidden("Owner secret verification is required.");
    }
    const owner = await Owner.findOne({
      userId: subjectId,
      status: OWNER_STATUSES.ACTIVE,
    })
      .select("userId")
      .lean();
    if (!owner) throw ApiError.forbidden("Active owner account required.");
    userId = owner.userId;
  } else {
    const admin = await Admin.findOne({
      $or: [{ _id: subjectId }, { userId: subjectId }],
      status: ADMIN_STATUSES.ACTIVE,
    })
      .select("userId")
      .lean();
    if (admin) {
      userId = admin.userId;
    } else {
      const employee = await Employee.findOne({
        $or: [{ _id: subjectId }, { userId: subjectId }],
        status: EMPLOYEE_STATUSES.ACTIVE,
      })
        .select("userId")
        .lean();
      if (!employee) {
        throw ApiError.forbidden("Active administrative account required.");
      }
      userId = employee.userId;
    }
  }

  const activeUser = await User.findOne({
    _id: userId,
    status: USER_STATUSES.ACTIVE,
  })
    .select("_id")
    .lean();
  if (!activeUser) throw ApiError.forbidden("Active user account required.");

  return activeUser._id.toString();
};

export const listNotificationsController = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const recipientId = await getAuthenticatedNotificationRecipientId(req);
  const result = await listUserNotifications(
    recipientId,
    req.query as unknown as NotificationListQueryInput,
  );
  res.status(200).json({
    success: true,
    message: "Notifications retrieved successfully.",
    data: result.notifications,
    pagination: result.pagination,
  });
};

export const getNotificationSummaryController = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const summary = await getUserNotificationSummary(
    await getAuthenticatedNotificationRecipientId(req),
  );
  res.status(200).json({
    success: true,
    message: "Notification summary retrieved successfully.",
    data: summary,
  });
};

export const getNotificationController = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const notification = await getUserNotification(
    await getAuthenticatedNotificationRecipientId(req),
    getParam(req, "notificationId"),
  );
  res.status(200).json({
    success: true,
    message: "Notification retrieved successfully.",
    data: notification,
  });
};

export const markNotificationReadController = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const recipientId = await getAuthenticatedNotificationRecipientId(req);
  const notification = await markNotificationAsRead(
    recipientId,
    getParam(req, "notificationId"),
  );
  publishNotificationRead(
    recipientId,
    notification._id.toString(),
    notification.readAt ?? new Date(),
  );
  await publishNotificationUnreadCount(recipientId);
  res.status(200).json({
    success: true,
    message: "Notification marked as read.",
    data: notification,
  });
};

export const markAllNotificationsReadController = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const recipientId = await getAuthenticatedNotificationRecipientId(req);
  const modifiedCount = await markAllNotificationsAsRead(recipientId);
  publishNotificationsRead(recipientId, new Date());
  await publishNotificationUnreadCount(recipientId);
  res.status(200).json({
    success: true,
    message: "Notifications marked as read.",
    data: { modifiedCount },
  });
};

const DEFAULT_NOTIFICATION_PREFERENCES: IUserNotificationPreferences = {
  inApp: true,
  browserPush: false,
  sound: false,
  orderAlerts: true,
  productAlerts: true,
  messageAlerts: true,
  paymentAlerts: true,
  inventoryAlerts: true,
  systemAlerts: true,
};

export const getNotificationPreferencesController = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const user = await User.findById(
    await getAuthenticatedNotificationRecipientId(req),
  )
    .select("notificationPreferences")
    .lean();
  if (!user) throw ApiError.forbidden("Active user account required.");

  res.status(200).json({
    success: true,
    message: "Notification preferences retrieved successfully.",
    data: {
      ...DEFAULT_NOTIFICATION_PREFERENCES,
      ...user.notificationPreferences,
    },
  });
};

export const updateNotificationPreferencesController = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const recipientId = await getAuthenticatedNotificationRecipientId(req);
  const preferences = req.body as Partial<IUserNotificationPreferences>;
  const updates = Object.fromEntries(
    Object.entries(preferences).map(([key, value]) => [
      `notificationPreferences.${key}`,
      value,
    ]),
  );
  const user = await User.findOneAndUpdate(
    { _id: recipientId, status: USER_STATUSES.ACTIVE },
    { $set: updates },
    { new: true, runValidators: true },
  )
    .select("notificationPreferences")
    .lean();
  if (!user) throw ApiError.forbidden("Active user account required.");

  res.status(200).json({
    success: true,
    message: "Notification preferences updated successfully.",
    data: {
      ...DEFAULT_NOTIFICATION_PREFERENCES,
      ...user.notificationPreferences,
    },
  });
};

export const getBrowserPushConfigurationController = async (
  _req: Request,
  res: Response,
): Promise<void> => {
  res.status(200).json({
    success: true,
    message: "Browser push configuration retrieved successfully.",
    data: getBrowserPushConfiguration(),
  });
};

export const registerBrowserPushSubscriptionController = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const recipientId = await getAuthenticatedNotificationRecipientId(req);
  await registerBrowserPushSubscription(
    recipientId,
    req.body as BrowserPushSubscriptionInput,
  );
  await User.updateOne(
    { _id: recipientId },
    { $set: { "notificationPreferences.browserPush": true } },
  );
  res.status(201).json({
    success: true,
    message: "Browser push subscription registered.",
  });
};

export const removeBrowserPushSubscriptionController = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const recipientId = await getAuthenticatedNotificationRecipientId(req);
  const endpoint = (req.body as { endpoint: string }).endpoint;
  await removeBrowserPushSubscription(recipientId, endpoint);
  res.status(200).json({
    success: true,
    message: "Browser push subscription removed.",
  });
};
