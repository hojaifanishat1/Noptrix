import { Router, type Request, type Response, type NextFunction } from "express";
import { z } from "zod";

import {
  ownerAuth,
  ownerSecretVerified,
} from "../../../middlewares/ownerAuth.middleware";

import { MarketingCampaign } from "../campaigns/marketing-campaign.model";
import { MarketingDelivery } from "../deliveries/marketing-delivery.model";
import { MarketingBanner } from "../banners/marketing-banner.model";

const router = Router();

const querySchema = z.object({
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});

router.use(ownerAuth, ownerSecretVerified);

router.get(
  "/overview",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = querySchema.safeParse(req.query);

      if (!parsed.success) {
        res.status(400).json({
          success: false,
          message: "Invalid analytics date filters.",
        });
        return;
      }

      const { startDate, endDate } = parsed.data;
      const now = new Date();

      const start = startDate
        ? new Date(`${startDate}T00:00:00.000Z`)
        : new Date(now.getTime() - 29 * 86400000);

      const end = endDate
        ? new Date(`${endDate}T23:59:59.999Z`)
        : now;

      if (
        Number.isNaN(start.getTime()) ||
        Number.isNaN(end.getTime()) ||
        start > end
      ) {
        res.status(400).json({
          success: false,
          message: "Invalid date range.",
        });
        return;
      }

      const dateFilter = {
        createdAt: { $gte: start, $lte: end },
      };

      const [
        campaignSummary,
        campaignStatuses,
        campaignChannels,
        dailyCampaigns,
        deliverySummary,
        deliveryStatuses,
        deliveryChannels,
        bannerSummary,
        bannerStatuses,
      ] = await Promise.all([
        MarketingCampaign.aggregate([
          { $match: dateFilter },
          {
            $group: {
              _id: null,
              total: { $sum: 1 },
              recipients: { $sum: "$stats.recipients" },
              successful: { $sum: "$stats.successful" },
              failed: { $sum: "$stats.failed" },
              skipped: { $sum: "$stats.skipped" },
            },
          },
        ]),

        MarketingCampaign.aggregate([
          { $match: dateFilter },
          { $group: { _id: "$status", total: { $sum: 1 } } },
          { $sort: { total: -1 } },
        ]),

        MarketingCampaign.aggregate([
          { $match: dateFilter },
          { $group: { _id: "$channel", total: { $sum: 1 } } },
          { $sort: { total: -1 } },
        ]),

        MarketingCampaign.aggregate([
          { $match: dateFilter },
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
            },
          },
          { $sort: { _id: 1 } },
        ]),

        MarketingDelivery.aggregate([
          { $match: dateFilter },
          {
            $group: {
              _id: null,
              total: { $sum: 1 },
              accepted: {
                $sum: {
                  $cond: [
                    { $in: ["$status", ["QUEUED", "SENT"]] },
                    1,
                    0,
                  ],
                },
              },
            },
          },
        ]),

        MarketingDelivery.aggregate([
          { $match: dateFilter },
          { $group: { _id: "$status", total: { $sum: 1 } } },
          { $sort: { total: -1 } },
        ]),

        MarketingDelivery.aggregate([
          { $match: dateFilter },
          { $group: { _id: "$channel", total: { $sum: 1 } } },
          { $sort: { total: -1 } },
        ]),

        MarketingBanner.aggregate([
          { $match: dateFilter },
          { $group: { _id: null, total: { $sum: 1 } } },
        ]),

        MarketingBanner.aggregate([
          { $match: dateFilter },
          { $group: { _id: "$status", total: { $sum: 1 } } },
          { $sort: { total: -1 } },
        ]),
      ]);

      const campaign = campaignSummary[0] ?? {};
      const delivery = deliverySummary[0] ?? {};
      const banner = bannerSummary[0] ?? {};

      res.status(200).json({
        success: true,
        message: "Marketing analytics retrieved successfully.",
        data: {
          campaigns: {
            total: campaign.total ?? 0,
            byStatus: campaignStatuses.map((item) => ({
              status: item._id,
              total: item.total,
            })),
            byChannel: campaignChannels.map((item) => ({
              channel: item._id,
              total: item.total,
            })),
            daily: dailyCampaigns.map((item) => ({
              date: item._id,
              total: item.total,
            })),
            stats: {
              recipients: campaign.recipients ?? 0,
              successful: campaign.successful ?? 0,
              failed: campaign.failed ?? 0,
              skipped: campaign.skipped ?? 0,
            },
          },
          deliveries: {
            total: delivery.total ?? 0,
            accepted: delivery.accepted ?? 0,
            byStatus: deliveryStatuses.map((item) => ({
              status: item._id,
              total: item.total,
            })),
            byChannel: deliveryChannels.map((item) => ({
              channel: item._id,
              total: item.total,
            })),
          },
          banners: {
            total: banner.total ?? 0,
            byStatus: bannerStatuses.map((item) => ({
              status: item._id,
              total: item.total,
            })),
          },
        },
      });
    } catch (error) {
      next(error);
    }
  },
);

export default router;
