import type { Request, Response, NextFunction } from "express";
import { DeliveryReportService } from "./delivery-report.service";

export class DeliveryReportController {
  static async summary(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const fromValue =
        typeof req.query.from === "string" ? req.query.from : "";
      const toValue =
        typeof req.query.to === "string" ? req.query.to : "";

      if (!fromValue || !toValue) {
        return res.status(400).json({
          success: false,
          message: "Both from and to dates are required.",
        });
      }

      if (
        !/^\d{4}-\d{2}-\d{2}$/.test(fromValue) ||
        !/^\d{4}-\d{2}-\d{2}$/.test(toValue)
      ) {
        return res.status(400).json({
          success: false,
          message: "Dates must use YYYY-MM-DD format.",
        });
      }

      const from = new Date(`${fromValue}T00:00:00.000Z`);
      const to = new Date(`${toValue}T00:00:00.000Z`);

      if (
        Number.isNaN(from.getTime()) ||
        Number.isNaN(to.getTime()) ||
        fromValue > toValue
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid date range.",
        });
      }

      // Inclusive end date: query uses an exclusive upper boundary.
      to.setUTCDate(to.getUTCDate() + 1);

      const report = await DeliveryReportService.summary({ from, to });

      return res.status(200).json({
        success: true,
        message: "Delivery report generated successfully.",
        data: report,
      });
    } catch (error) {
      return next(error);
    }
  }
}
