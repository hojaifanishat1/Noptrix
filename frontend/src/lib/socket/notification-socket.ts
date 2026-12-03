"use client";

import { io, type Socket } from "socket.io-client";
import { tokenStorage } from "@/lib/auth/token-storage";

let notificationSocket: Socket | null = null;
let socketToken: string | null = null;

export function getNotificationSocket(): Socket | null {
  const token = tokenStorage.get();
  if (!token) return null;

  if (notificationSocket && socketToken === token) return notificationSocket;

  notificationSocket?.disconnect();
  const configuredUrl = process.env.NEXT_PUBLIC_API_URL?.trim();
  let origin: string;
  try {
    origin = new URL(
      configuredUrl || window.location.origin,
      window.location.origin,
    ).origin;
  } catch {
    origin = window.location.origin;
  }

  socketToken = token;
  notificationSocket = io(`${origin}/notifications`, {
    auth: { token },
    withCredentials: true,
    transports: ["websocket", "polling"],
    reconnection: true,
    reconnectionAttempts: 8,
    reconnectionDelay: 1000,
  });
  notificationSocket.on("connect_error", () => {
    const latestToken = tokenStorage.get();
    if (latestToken && latestToken !== socketToken && notificationSocket) {
      socketToken = latestToken;
      notificationSocket.auth = { token: latestToken };
    }
  });
  return notificationSocket;
}

export function disconnectNotificationSocket(): void {
  notificationSocket?.disconnect();
  notificationSocket = null;
  socketToken = null;
}

if (typeof window !== "undefined") {
  window.addEventListener("noptrix:auth-token-changed", () => {
    const token = tokenStorage.get();
    if (!token) {
      disconnectNotificationSocket();
      return;
    }
    if (notificationSocket && socketToken !== token) {
      getNotificationSocket();
    }
  });
}
