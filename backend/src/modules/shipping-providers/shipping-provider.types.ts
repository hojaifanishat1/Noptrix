export const SHIPPING_PROVIDER_STATUSES = ["active", "inactive"] as const;

export type ShippingProviderStatus =
  (typeof SHIPPING_PROVIDER_STATUSES)[number];

export interface IShippingProvider {
  code: string;
  name: string;
  description?: string;
  website?: string;
  trackingUrlTemplate?: string;
  supportsTracking: boolean;
  status: ShippingProviderStatus;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}
