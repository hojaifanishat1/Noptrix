import { Types } from "mongoose";
import type { Namespace, Socket } from "socket.io";

import { getLiveChatSocketServer } from "../live-chat/live-chat.socket";
import { Admin, ADMIN_STATUSES } from "../admins/admin.model";
import { Employee, EMPLOYEE_STATUSES } from "../employees/employee.model";
import { Owner, OWNER_STATUSES } from "../owners/owner.model";
import { Rider } from "../riders/rider.model";
import { Seller } from "../sellers/seller.model";
import { User, USER_STATUSES } from "../users/user.model";
import { verifyAccessToken } from "../../utils/token";
import { Notification } from "./notification.model";
import type { INotification } from "./notification.types";

interface NotificationSocket extends Socket {
  data: {
    recipientIds?: string[];
  };
}

let notificationNamespace: Namespace | null = null;

const userRoom = (userId: string): string => `notifications:user:${userId}`;

const resolveSocketRecipientIds = async (
  socket: NotificationSocket,
): Promise<string[]> => {
  const authToken = socket.handshake.auth?.token;
  const authorization = socket.handshake.headers.authorization;
  const token =
    typeof authToken === "string"
      ? authToken
      : typeof authorization === "string" && authorization.startsWith("Bearer ")
        ? authorization.slice(7)
        : "";

  if (!token) throw new Error("Authentication required.");

  const payload = verifyAccessToken(token);
  if (payload.tokenType !== "access" || !Types.ObjectId.isValid(payload.sub)) {
    throw new Error("Invalid access token.");
  }

  const subject = new Types.ObjectId(payload.sub);
  const role =
    typeof payload.role === "string" ? payload.role.toUpperCase() : "";

  if (role === "OWNER") {
    if (payload.secretVerified !== true)
      throw new Error("Owner verification required.");
    const owner = await Owner.findOne({
      userId: subject,
      status: OWNER_STATUSES.ACTIVE,
    })
      .select("userId")
      .lean();
    const user = await User.findOne({
      _id: subject,
      status: USER_STATUSES.ACTIVE,
    })
      .select("_id")
      .lean();
    if (!owner || !user) throw new Error("Active owner account required.");
    return [subject.toString()];
  }

  if (role !== "SELLER" && role !== "RIDER") {
    const admin =
      (await Admin.findOne({
        $or: [{ _id: subject }, { userId: subject }],
        status: ADMIN_STATUSES.ACTIVE,
      })
        .select("_id userId")
        .lean()) ?? null;
    if (admin) {
      const user = await User.findOne({
        _id: admin.userId,
        status: USER_STATUSES.ACTIVE,
      })
        .select("_id")
        .lean();
      if (!user) throw new Error("Active admin user required.");
      return [...new Set([subject.toString(), admin.userId.toString()])];
    }

    const employee = await Employee.findOne({
      $or: [{ _id: subject }, { userId: subject }],
      status: EMPLOYEE_STATUSES.ACTIVE,
    })
      .select("_id userId")
      .lean();
    if (!employee) throw new Error("Active employee account required.");
    const user = await User.findOne({
      _id: employee.userId,
      status: USER_STATUSES.ACTIVE,
    })
      .select("_id")
      .lean();
    if (!user) throw new Error("Active employee user required.");
    return [...new Set([subject.toString(), employee.userId.toString()])];
  }

  if (role === "SELLER") {
    const seller = await Seller.findOne({
      _id: subject,
      status: "ACTIVE",
    })
      .select("_id")
      .lean();
    if (!seller) throw new Error("Active seller account required.");
    return [subject.toString()];
  }

  if (role === "RIDER") {
    const rider = await Rider.findOne({
      _id: subject,
      status: "ACTIVE",
    })
      .select("_id userId")
      .lean();
    if (!rider) throw new Error("Active rider account required.");
    return [
      ...new Set([
        subject.toString(),
        ...(rider.userId ? [rider.userId.toString()] : []),
      ]),
    ];
  }

  const user = await User.findOne({
    _id: subject,
    status: USER_STATUSES.ACTIVE,
  })
    .select("_id")
    .lean();
  if (!user) throw new Error("Active user account required.");
  return [subject.toString()];
};

export const initializeNotificationSocket = (): void => {
  if (notificationNamespace) return;

  const io = getLiveChatSocketServer();
  if (!io) throw new Error("The shared Socket.IO server is not initialized.");
  notificationNamespace = io.of("/notifications");

  notificationNamespace.use((rawSocket, next) => {
    const socket = rawSocket as NotificationSocket;
    void resolveSocketRecipientIds(socket)
      .then((recipientIds) => {
        socket.data.recipientIds = recipientIds;
        next();
      })
      .catch(() => next(new Error("Notification authentication failed.")));
  });

  notificationNamespace.on("connection", (rawSocket) => {
    const socket = rawSocket as NotificationSocket;
    for (const recipientId of socket.data.recipientIds ?? []) {
      void socket.join(userRoom(recipientId));
    }
    socket.emit("notifications:ready");
  });
};

export const publishNotificationCreated = async (
  notification: Pick<
    INotification,
    | "_id"
    | "recipientId"
    | "type"
    | "priority"
    | "title"
    | "message"
    | "entityType"
    | "entityId"
    | "targetUrl"
    | "metadata"
    | "readAt"
    | "createdAt"
  >,
): Promise<void> => {
  if (!notificationNamespace) return;
  const recipientId = notification.recipientId.toString();
  const unreadCount = await Notification.countDocuments({
    recipientId: notification.recipientId,
    readAt: null,
    $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }],
  });

  const payload = {
    id: notification._id.toString(),
    type: notification.type,
    priority: notification.priority,
    title: notification.title,
    message: notification.message,
    entityType: notification.entityType,
    entityId: notification.entityId,
    targetUrl:
      notification.targetUrl ??
      (typeof notification.metadata?.actionUrl === "string"
        ? notification.metadata.actionUrl
        : undefined),
    readAt: notification.readAt ?? null,
    createdAt: notification.createdAt,
  };
  notificationNamespace
    .to(userRoom(recipientId))
    .emit("notification:new", payload);
  notificationNamespace
    .to(userRoom(recipientId))
    .emit("notification:unread-count", { unreadCount });
};

export const publishNotificationUnreadCount = async (
  recipientId: string,
): Promise<void> => {
  if (!notificationNamespace || !Types.ObjectId.isValid(recipientId)) return;
  const id = new Types.ObjectId(recipientId);
  const unreadCount = await Notification.countDocuments({
    recipientId: id,
    readAt: null,
    $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }],
  });
  notificationNamespace
    .to(userRoom(recipientId))
    .emit("notification:unread-count", { unreadCount });
};

export const publishNotificationRead = (
  recipientId: string,
  notificationId: string,
  readAt: Date,
): void => {
  if (!notificationNamespace) return;
  notificationNamespace.to(userRoom(recipientId)).emit("notification:read", {
    notificationId,
    readAt: readAt.toISOString(),
  });
};

export const publishNotificationsRead = (
  recipientId: string,
  readAt: Date,
): void => {
  if (!notificationNamespace) return;
  notificationNamespace
    .to(userRoom(recipientId))
    .emit("notification:read-all", {
      readAt: readAt.toISOString(),
    });
};

export const disconnectNotificationSockets = (): void => {
  notificationNamespace?.disconnectSockets(true);
  notificationNamespace = null;
};
