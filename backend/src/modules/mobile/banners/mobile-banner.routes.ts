import { Router } from "express";
import { MarketingBanner } from "../../marketing/banners/marketing-banner.model";

const router = Router();

/**
 * GET /mobile/banners/home
 *
 * Returns all currently active banners grouped by placement.
 * Supports unlimited dynamic placements.
 */
router.get("/home", async (_req, res, next) => {
  try {
    const now = new Date();

    const banners = await MarketingBanner.find({
      status: "ACTIVE",
      $and: [
        {
          $or: [
            { startsAt: { $exists: false } },
            { startsAt: null },
            { startsAt: { $lte: now } },
          ],
        },
        {
          $or: [
            { endsAt: { $exists: false } },
            { endsAt: null },
            { endsAt: { $gt: now } },
          ],
        },
      ],
    })
      .sort({ placement: 1, sortOrder: 1, createdAt: -1 })
      .select(
        "_id title imageUrl mobileImageUrl altText targetUrl placement sortOrder startsAt endsAt",
      )
      .lean();

    const slots: Record<string, typeof banners> = {};

    for (const banner of banners) {
      const placement = banner.placement?.trim().toLowerCase();

      if (!placement) continue;

      if (!slots[placement]) {
        slots[placement] = [];
      }

      slots[placement].push(banner);
    }

    res.status(200).json({
      success: true,
      message: "Mobile home banners retrieved successfully.",
      data: {
        slots,
        totalBanners: banners.length,
        totalPositions: Object.keys(slots).length,
      },
    });
  } catch (error) {
    next(error);
  }
});

export default router;
