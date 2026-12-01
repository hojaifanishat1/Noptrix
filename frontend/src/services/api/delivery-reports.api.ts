import apiClient from "@/services/api/client";
import type { ApiResponse } from "@/types/api";

export interface DeliveryReportSummary {
  range: {
    from: string;
    to: string;
  };
  totals: {
    total: number;
    delivered: number;
    failed: number;
    cancelled: number;
    returned: number;
    active: number;
    successRate: number;
    averageDeliveryMinutes: number | null;
  };
  statusBreakdown: {
    status: string;
    count: number;
  }[];
  feeTotals: {
    currency: string;
    deliveryCount: number;
    totalFees: number;
    deliveredFees: number;
  }[];
  dailyTrend: {
    date: string;
    total: number;
    delivered: number;
    failed: number;
  }[];
  riderPerformance: {
    riderId: string;
    riderName: string;
    riderCode: string;
    total: number;
    delivered: number;
    failed: number;
    successRate: number;
  }[];
  failureReasons: {
    reason: string;
    count: number;
  }[];
}

export async function getDeliveryReportSummary(
  from: string,
  to: string,
): Promise<DeliveryReportSummary> {
  const response = await apiClient.get<ApiResponse<DeliveryReportSummary>>(
    "/delivery/reports/summary",
    { params: { from, to } },
  );

  return response.data.data;
}
