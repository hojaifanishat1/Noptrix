"use client";

import { RiderChatWorkspace } from "@/features/communication/rider-chat-workspace";

export default function SellerMessagesPage() {
  return <RiderChatWorkspace mode="admin" participantTypeFilter="SELLER" />;
}
