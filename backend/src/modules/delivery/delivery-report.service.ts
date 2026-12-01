import { Delivery } from "./delivery.model";

type ReportRange = {
  from: Date;
  to: Date;
};

export class DeliveryReportService {
  static async summary(range: ReportRange) {
    const match = {
      createdAt: {
        $gte: range.from,
        $lt: range.to,
      },
    };

    const [
      totalsResult,
      statuses,
      fees,
      dailyTrend,
      riderPerformance,
      failureReasons,
    ] = await Promise.all([
      Delivery.aggregate([
        { $match: match },
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            delivered: {
              $sum: { $cond: [{ $eq: ["$status", "delivered"] }, 1, 0] },
            },
            failed: {
              $sum: { $cond: [{ $eq: ["$status", "failed"] }, 1, 0] },
            },
            cancelled: {
              $sum: { $cond: [{ $eq: ["$status", "cancelled"] }, 1, 0] },
            },
            returned: {
              $sum: { $cond: [{ $eq: ["$status", "returned"] }, 1, 0] },
            },
            active: {
              $sum: {
                $cond: [
                  {
                    $in: [
                      "$status",
                      ["assigned", "accepted", "picked_up", "in_transit", "arriving"],
                    ],
                  },
                  1,
                  0,
                ],
              },
            },
          },
        },
      ]),

      Delivery.aggregate([
        { $match: match },
        { $group: { _id: "$status", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),

      Delivery.aggregate([
        { $match: match },
        {
          $group: {
            _id: "$currency",
            deliveryCount: { $sum: 1 },
            totalFees: { $sum: "$deliveryFee" },
            deliveredFees: {
              $sum: {
                $cond: [
                  { $eq: ["$status", "delivered"] },
                  "$deliveryFee",
                  0,
                ],
              },
            },
          },
        },
        { $sort: { _id: 1 } },
      ]),

      Delivery.aggregate([
        { $match: match },
        {
          $group: {
            _id: {
              $dateToString: {
                format: "%Y-%m-%d",
                date: "$createdAt",
                timezone: "UTC",
              },
            },
            total: { $sum: 1 },
            delivered: {
              $sum: { $cond: [{ $eq: ["$status", "delivered"] }, 1, 0] },
            },
            failed: {
              $sum: { $cond: [{ $eq: ["$status", "failed"] }, 1, 0] },
            },
          },
        },
        { $sort: { _id: 1 } },
      ]),

      Delivery.aggregate([
        {
          $match: {
            ...match,
            riderId: { $exists: true, $ne: null },
          },
        },
        {
          $group: {
            _id: "$riderId",
            total: { $sum: 1 },
            delivered: {
              $sum: { $cond: [{ $eq: ["$status", "delivered"] }, 1, 0] },
            },
            failed: {
              $sum: { $cond: [{ $eq: ["$status", "failed"] }, 1, 0] },
            },
          },
        },
        {
          $lookup: {
            from: "riders",
            localField: "_id",
            foreignField: "_id",
            as: "rider",
          },
        },
        {
          $unwind: {
            path: "$rider",
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $project: {
            _id: 0,
            riderId: { $toString: "$_id" },
            riderName: { $ifNull: ["$rider.name", "Unknown rider"] },
            riderCode: { $ifNull: ["$rider.riderCode", ""] },
            total: 1,
            delivered: 1,
            failed: 1,
            successRate: {
              $cond: [
                { $gt: ["$total", 0] },
                {
                  $round: [
                    { $multiply: [{ $divide: ["$delivered", "$total"] }, 100] },
                    1,
                  ],
                },
                0,
              ],
            },
          },
        },
        { $sort: { total: -1 } },
        { $limit: 50 },
      ]),

      Delivery.aggregate([
        {
          $match: {
            ...match,
            status: "failed",
            failureReason: { $exists: true, $ne: "" },
          },
        },
        {
          $group: {
            _id: "$failureReason",
            count: { $sum: 1 },
          },
        },
        { $sort: { count: -1 } },
        { $limit: 20 },
      ]),
    ]);

    const totals = totalsResult[0] ?? {
      total: 0,
      delivered: 0,
      failed: 0,
      cancelled: 0,
      returned: 0,
      active: 0,
    };

    const averageResult = await Delivery.aggregate([
      {
        $match: {
          ...match,
          status: "delivered",
          deliveredAt: { $exists: true, $ne: null },
        },
      },
      {
        $project: {
          duration: { $subtract: ["$deliveredAt", "$createdAt"] },
        },
      },
      {
        $match: {
          duration: { $gte: 0 },
        },
      },
      {
        $group: {
          _id: null,
          averageMilliseconds: { $avg: "$duration" },
        },
      },
    ]);

    const averageMilliseconds =
      averageResult[0]?.averageMilliseconds ?? null;

    return {
      range: {
        from: range.from.toISOString(),
        to: range.to.toISOString(),
      },
      totals: {
        total: totals.total,
        delivered: totals.delivered,
        failed: totals.failed,
        cancelled: totals.cancelled,
        returned: totals.returned,
        active: totals.active,
        successRate:
          totals.total > 0
            ? Number(((totals.delivered / totals.total) * 100).toFixed(1))
            : 0,
        averageDeliveryMinutes:
          averageMilliseconds === null
            ? null
            : Math.round(averageMilliseconds / 60000),
      },
      statusBreakdown: statuses.map((item) => ({
        status: item._id,
        count: item.count,
      })),
      feeTotals: fees.map((item) => ({
        currency: item._id,
        deliveryCount: item.deliveryCount,
        totalFees: item.totalFees,
        deliveredFees: item.deliveredFees,
      })),
      dailyTrend: dailyTrend.map((item) => ({
        date: item._id,
        total: item.total,
        delivered: item.delivered,
        failed: item.failed,
      })),
      riderPerformance,
      failureReasons: failureReasons.map((item) => ({
        reason: item._id,
        count: item.count,
      })),
    };
  }
}
