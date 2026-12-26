import { Router } from "express";

import userRoutes from "../modules/users/user.routes";
import roleRoutes from "../modules/roles/role.routes";
import permissionRoutes from "../modules/permissions/permission.routes";
import rolepermissionRoutes from "../modules/role-permissions/role.permission.routes";
import sessionRoutes from "../modules/sessions/session.routes";
import userAuthRoutes from "../modules/user-auth/user-auth.routes";
import mobileAuthRoutes from "../modules/user-auth/mobile-auth.routes";
import verificationRoutes from "../modules/verification/verification.routes";
import customerRoutes from "../modules/customers/customer.routes";
import employeeRoutes from "../modules/employees/employee.routes";
import employeeAuthRoutes from "../modules/employee-auth/employee-auth.routes";
import employeeInvitationRoutes from "../modules/employee-invitations/invitation.routes";
import restrictedApplicationInvitationRoutes from "../modules/restricted-application-invitations/restricted-application-invitation.routes";
import adminAppointmentRoutes from "../modules/admin-appointments/admin-appointment.routes";
import adminInvitationRoutes from "../modules/admin-invitations/admin-invitation.routes";
import userMenuPermissionOverrideRoutes from "../modules/user-permission-overrides/user-menu-permission-override.routes";
import { ownerAuthRouter } from "../modules/owner-auth/owner-auth.routes";
import { ownerRouter } from "../modules/owners/owner.routes";
import adminAuthRouter from "../modules/admin-auth/admin-auth.routes";
import adminRoutes from "../modules/admins/admin.routes";
import vacancyRoutes from "../modules/job-vacancies/vacancy.routes";
import jobApplicationRoutes from "../modules/job-applications/application.routes";
import categoryRoutes from "../modules/categories/category.routes";
import productVariantRoutes from "../modules/product-variants/variant.routes";
import productTagRoutes from "../modules/product-tags/tag.routes";
import productImageRoutes from "../modules/product-images/image.routes";
import productRoutes from "../modules/products/product.routes";
import productFamilyRoutes from "../modules/product-families/product-family.routes";
import searchRoutes from "../modules/search/search.routes";
import subcategoryRoutes from "../modules/subcategories/subcategory.routes";
import sellerApplicationRoutes from "../modules/seller-applications/seller-application.routes";
import sellerOpportunityRoutes from "../modules/seller-opportunities/seller-opportunity.routes";
import sellerInvitationRoutes from "../modules/seller-invitations/seller-invitation.routes";
import sellerRoutes from "../modules/sellers/seller.routes";
import sellerPayoutRoutes from "../modules/seller-payouts/sellerPayout.routes";
import onboardingRoutes from "../modules/onboarding/onboarding.routes";
import sellerProductRoutes from "../modules/seller-products/seller-product.routes";
import sellerOrderRoutes from "../modules/seller-orders/seller-order.routes";
import sellerManagementAdminRoutes from "../modules/seller-management/seller-management.admin.routes";
import riderRoutes from "../modules/riders/rider.routes";
import riderInvitationRoutes from "../modules/rider-invitations/rider-invitation.routes";
import trackingRoutes from "../modules/tracking/tracking.routes";
import riderAuthRoutes from "../modules/rider-auth/rider-auth.routes";
import riderSettingsRoutes from "../modules/rider-settings/rider-settings.routes";
import riderEarningRoutes from "../modules/rider-earnings/riderEarning.routes";
import riderPayoutRoutes from "../modules/rider-payouts/riderPayout.routes";
import sellerAuthRoutes from "../modules/seller-auth/seller-auth.routes";
import {
  customerMobileDeviceRoutes,
  sellerMobileDeviceRoutes,
  riderMobileDeviceRoutes,
} from "../modules/mobile/devices/mobile-device.routes";
import {
  customerMobileNotificationRoutes,
  sellerMobileNotificationRoutes,
  riderMobileNotificationRoutes,
} from "../modules/mobile/notifications/mobile-notification.routes";
import mobileAppConfigRoutes from "../modules/mobile/app-config/mobile-app-config.routes";
import mobileAppVersionRoutes from "../modules/mobile/app-version/mobile-app-version.routes";
import mobileCustomerRoutes from "../modules/mobile/customer/customer-mobile.routes";
import mobileBannerRoutes from "../modules/mobile/banners/mobile-banner.routes";
import communicationRoutes from "../modules/communication/communication.routes";
import liveChatRoutes from "../modules/live-chat/live-chat.routes";
import supportRoutes from "../modules/support/support.routes";
import faqRoutes from "../modules/faq/faq.routes";
import questionRoutes from "../modules/questions/question.routes";
import ticketRoutes from "../modules/tickets/ticket.routes";
import dashboardRoutes from "../modules/dashboard/dashboard.routes";
import notificationTemplateRoutes from "../modules/notifications/notification-template.routes";
import notificationRoutes from "../modules/notifications/notification.routes";
import currencyRoutes from "../modules/currencies/currency.routes";
import settingsRoutes from "../modules/settings/settings.routes";
import codRoutes from "../modules/cod/cod.routes";
import transactionRoutes from "../modules/transactions/transaction.routes";
import paymentRoutes from "../modules/payments/payment.routes";
import paymentAdminRoutes from "../modules/payments/payment.admin.routes";
import paymentMethodRoutes from "../modules/payment-methods/payment-method.routes";
import webhookRoutes from "../modules/webhooks/webhook.routes";
import { auditLogsRoutes } from "../modules/audit-logs/audit-log.routes";
import { activityLogsRoutes } from "../modules/activity-logs/activity-log.routes";
import { systemLogsRoutes } from "../modules/system-logs/system-log.routes";
import { integrationsRoutes } from "../modules/integrations/integration.routes";
import { healthRoutes } from "../modules/health/health.routes";
import systemMonitoringRoutes from "../modules/system-monitoring/system-monitoring.routes";
import securityCenterRoutes from "../modules/security-center/security-center.routes";
import exportJobRoutes from "../modules/export-jobs/export-job.routes";
import automationRoutes from "../modules/automation/automation.routes";
import automationScheduleRoutes from "../modules/automation-schedules/automation-schedule.routes";
import { maintenanceRoutes } from "../modules/maintenance/maintenance.routes";
import attributeRoutes from "../modules/attributes/attribute.routes";
import brandRoutes from "../modules/brands/brand.routes";
import collectionRoutes from "../modules/collections/collection.routes";
import stockMovementRoutes from "../modules/stock-movements/stockMovement.routes";
import inventoryRoutes from "../modules/inventory/inventory.routes";
import warehouseRoutes from "../modules/warehouses/warehouse.routes";

import ordersRoutes from "../modules/orders/order.routes";
import orderAdminRoutes from "../modules/orders/order.admin.routes";
import cartRoutes from "../modules/cart/cart.routes";
import abandonedCartRoutes from "../modules/abandoned-carts/abandonedCart.routes";
import checkoutRoutes from "../modules/checkout/checkout.routes";
import checkoutAdminRoutes from "../modules/checkout/checkout.admin.routes";
import addressesRoutes from "../modules/addresses/address.routes";
import wishlistRoutes from "../modules/wishlist/wishlist.routes";
import cancellationAdminRoutes from "../modules/cancellations/cancellation.admin.routes";
import cancellationsRoutes from "../modules/cancellations/cancellation.routes";
import returnsRoutes from "../modules/returns/return.routes";
import returnAdminRoutes from "../modules/returns/return.admin.routes";
import refundAdminRoutes from "../modules/refunds/refund.admin.routes";
import refundsRoutes from "../modules/refunds/refund.routes";
import shippingRoutes from "../modules/shipping/shipping.routes";
import shippingProviderRoutes from "../modules/shipping-providers/shipping-provider.routes";
import deliveryRoutes from "../modules/delivery/delivery.routes";
import deliveryZoneRoutes from "../modules/delivery-zones/delivery-zone.routes";
import deliveryFeeRoutes from "../modules/delivery-fees/delivery-fee.routes";
import deliveryAreaRoutes from "../modules/delivery-areas/delivery-area.routes";
import deliveryMethodRoutes from "../modules/delivery-methods/delivery-method.routes";
import areaFeeOverrideRoutes from "../modules/area-fee-overrides/area-fee-override.routes";
import stockTransfersRoutes from "../modules/stock-transfers/stockTransfer.routes";
import suppliersRoutes from "../modules/suppliers/supplier.routes";
import purchasesRoutes from "../modules/purchases/purchase.routes";
import purchaseReturnsRoutes from "../modules/purchase-returns/purchaseReturn.routes";
import promotionsRoutes from "../modules/promotions/promotion.routes";
import discountRoutes from "../modules/discounts/discount.routes";
import couponRoutes from "../modules/coupons/coupon.routes";
import reviewRoutes from "../modules/reviews/review.routes";
import ratingRoutes from "../modules/ratings/rating.routes";
import receiptRoutes from "../modules/receipts/receipt.routes";
import lowStockRoutes from "../modules/low-stock/low-stock.routes";
import rewardPointRoutes from "../modules/reward-points/reward-point.routes";
import rewardPointAdminRoutes from "../modules/reward-points/reward-point.admin.routes";
import loyaltyRoutes from "../modules/loyalty/loyalty.routes";
import referralRoutes from "../modules/referrals/referral.routes";
import referralAdminRoutes from "../modules/referrals/referral.admin.routes";
import flashSaleRoutes from "../modules/flash-sales/flash-sale.routes";
import giftCardRoutes from "../modules/gift-cards/gift-card.routes";
import invoiceRoutes from "../modules/invoices/invoice.routes";
import accountingRoutes from "../modules/accounting/accounting.routes";

import { createMarketingCampaignRouter } from "../modules/marketing/campaigns/marketing-campaign.routes";
import marketingBannersRoutes from "../modules/marketing/banners/marketing-banner.routes";
import marketingAnalyticsRoutes from "../modules/marketing/analytics/marketing-analytics.routes";
// import { ro } from "zod/v4/locales"; // Removed unused import

const router = Router();

/*
|--------------------------------------------------------------------------
| Route Registry
|--------------------------------------------------------------------------
|
| Central API route registry.
|
| All feature/module routes will be registered here
| gradually as each module is implemented.
|
|--------------------------------------------------------------------------
*/

/*
|--------------------------------------------------------------------------
| System Routes
|--------------------------------------------------------------------------
*/

/**
 * API health check.
 *
 * This route is intentionally lightweight and should
 * remain available without authentication.
 */

/*
|--------------------------------------------------------------------------
| Authentication Routes
|--------------------------------------------------------------------------
|
| These routes will be connected when the corresponding
| authentication modules are implemented.
|
| Planned:
|
| - /auth
| - /admin/auth
| - /owner/auth
| - /rider/auth
| - /seller/auth
|
|--------------------------------------------------------------------------
*/
router.use("/user-auth", userAuthRoutes);
router.use("/mobile/auth", mobileAuthRoutes);

router.use("/owner-auth", ownerAuthRouter);
router.use("/owners", ownerRouter);

router.use("/verification", verificationRoutes);

router.use("/admin-auth", adminAuthRouter);

router.use("/employee-auth", employeeAuthRoutes);

router.use("/admins", adminRoutes);

router.use("/rider-auth", riderAuthRoutes);
router.use("/rider-settings", riderSettingsRoutes);

router.use("/seller-auth", sellerAuthRoutes);

/*
|--------------------------------------------------------------------------
| Mobile Device Routes
|--------------------------------------------------------------------------
*/

router.use("/mobile/customer/notifications", customerMobileNotificationRoutes);
router.use("/mobile/seller/notifications", sellerMobileNotificationRoutes);
router.use("/mobile/rider/notifications", riderMobileNotificationRoutes);
router.use("/mobile/customer/devices", customerMobileDeviceRoutes);
router.use("/mobile/seller/devices", sellerMobileDeviceRoutes);
router.use("/mobile/rider/devices", riderMobileDeviceRoutes);
router.use("/mobile/config", mobileAppConfigRoutes);
router.use("/mobile/app-version", mobileAppVersionRoutes);
router.use("/mobile/customer", mobileCustomerRoutes);
router.use("/mobile/banners", mobileBannerRoutes);


/*
|--------------------------------------------------------------------------
| User Routes
|--------------------------------------------------------------------------
|
| Planned:
|
| - /users
| - /customers
|
|--------------------------------------------------------------------------
*/
router.use("/users", userRoutes);

router.use("/customers", customerRoutes);

/*
|--------------------------------------------------------------------------
| Role & Permission Routes
|--------------------------------------------------------------------------
|
| Planned:
|
| - /roles
| - /permissions
|
|--------------------------------------------------------------------------
*/
router.use("/roles", roleRoutes);

router.use("/permissions", permissionRoutes);

router.use("/role-permissions", rolepermissionRoutes);
router.use("/user-permissions", userMenuPermissionOverrideRoutes);
/*
|--------------------------------------------------------------------------
| Employee & Hiring Routes
|--------------------------------------------------------------------------
|
| Planned:
|
| - /employees
| - /vacancies
| - /applications
| - /invitations
|
|--------------------------------------------------------------------------
*/

router.use("/employees", employeeRoutes);

router.use("/job-vacancies", vacancyRoutes);

router.use(
  "/job-applications/restricted-invitations",
  restrictedApplicationInvitationRoutes,
);
router.use("/job-applications", jobApplicationRoutes);
router.use("/admin-appointments", adminAppointmentRoutes);

router.use("/employee-invitations", employeeInvitationRoutes);
router.use("/rider-invitations", riderInvitationRoutes);

router.use("/admin-invitations", adminInvitationRoutes);

/*
|--------------------------------------------------------------------------
| Seller Routes
|--------------------------------------------------------------------------
|
| Planned:
|
| - /sellers
| - /seller-applications
| - /seller-orders
| - /seller-earnings
| - /commissions
| - /payouts
|
|--------------------------------------------------------------------------
*/

router.use("/sellers", sellerRoutes);
router.use("/seller-payouts/admin", sellerPayoutRoutes);
router.use("/onboarding", onboardingRoutes);

router.use("/seller-products", sellerProductRoutes);

router.use("/seller-opportunities", sellerOpportunityRoutes);

router.use("/seller-applications", sellerApplicationRoutes);

router.use("/seller-invitations", sellerInvitationRoutes);

router.use("/seller-orders", sellerOrderRoutes);
router.use("/seller-management/admin", sellerManagementAdminRoutes);

/*
|--------------------------------------------------------------------------
| Catalog Routes
|--------------------------------------------------------------------------
|
| Planned:
|
| - /brands
| - /categories
| - /subcategories
| - /attributes
| - /products
| - /product-tags
| - /product-variants
| - /product-images
| - /collections
|
|--------------------------------------------------------------------------
*/

router.use("/attributes", attributeRoutes);

router.use("/brands", brandRoutes);

router.use("/categories", categoryRoutes);

router.use("/products", productRoutes);
router.use("/product-families", productFamilyRoutes);
router.use("/search", searchRoutes);

router.use("/product-images", productImageRoutes);

router.use("/product-tags", productTagRoutes);

router.use("/product-variants", productVariantRoutes);

router.use("/collections", collectionRoutes);

router.use("/subcategories", subcategoryRoutes);

/*
|--------------------------------------------------------------------------
| Inventory Routes
|--------------------------------------------------------------------------
|
| Planned:
|
| - /warehouses
| - /inventory
| - /stock-movements
| - /stock-transfers
| - /suppliers
| - /purchases
| - /purchase-returns
|
|--------------------------------------------------------------------------
*/
router.use("/warehouses", warehouseRoutes);

router.use("/inventory", inventoryRoutes);

router.use("/stock-movements", stockMovementRoutes);

router.use("/suppliers", suppliersRoutes);

router.use("/purchases", purchasesRoutes);

router.use("/purchase-returns", purchaseReturnsRoutes);

router.use("/stock-transfers", stockTransfersRoutes);

/*
|--------------------------------------------------------------------------
| Customer Commerce Routes
|--------------------------------------------------------------------------
|
| Planned:
|
| - /addresses
| - /cart
| - /wishlist
| - /checkout
|
|--------------------------------------------------------------------------
*/

router.use("/addresses", addressesRoutes);

router.use("/cart", cartRoutes);

router.use("/abandoned-carts", abandonedCartRoutes);

router.use("/wishlist", wishlistRoutes);

router.use("/checkout", checkoutAdminRoutes);
router.use("/checkout", checkoutRoutes);

/*
|--------------------------------------------------------------------------
| Order Routes
|--------------------------------------------------------------------------
|
| Planned:
|
| - /orders
| - /cancellations
| - /returns
| - /refunds
|
|--------------------------------------------------------------------------
*/

router.use("/orders", orderAdminRoutes);
router.use("/orders", ordersRoutes);

router.use("/cancellations", cancellationAdminRoutes);
router.use("/cancellations", cancellationsRoutes);

router.use("/returns/admin", returnAdminRoutes);
router.use("/returns", returnsRoutes);

router.use("/refunds/admin", refundAdminRoutes);
router.use("/refunds", refundsRoutes);
/*
|--------------------------------------------------------------------------
| Payment Routes
|--------------------------------------------------------------------------
|
| Planned:
|
| - /payments
| - /payment-methods
| - /transactions
| - /webhooks
|
|--------------------------------------------------------------------------
*/

router.use("/payments", paymentRoutes);
router.use("/payments", paymentAdminRoutes);

router.use("/payment-methods", paymentMethodRoutes);

router.use("/transactions", transactionRoutes);

router.use("/webhooks", webhookRoutes);

/*
|--------------------------------------------------------------------------
| Shipping & Delivery Routes
|--------------------------------------------------------------------------
|
| Planned:
|
| - /shipping
| - /delivery
| - /delivery-zones
| - /riders
| - /tracking
| - /rider-earnings
| - /cod
|
|--------------------------------------------------------------------------
*/
// Register specific provider routes before the generic shipping /:id routes.
router.use("/shipping/providers", shippingProviderRoutes);
router.use("/shipping", shippingRoutes);

router.use("/delivery", deliveryRoutes);

router.use("/delivery-zones", deliveryZoneRoutes);

router.use("/delivery-fees", deliveryFeeRoutes);
router.use("/delivery-areas", deliveryAreaRoutes);
router.use("/delivery-methods", deliveryMethodRoutes);
router.use("/area-fee-overrides", areaFeeOverrideRoutes);

router.use("/riders", riderRoutes);

router.use("/tracking", trackingRoutes);

router.use("/rider-earnings", riderEarningRoutes);
router.use("/rider-payouts/admin", riderPayoutRoutes);

router.use("/cod", codRoutes);
/*
|--------------------------------------------------------------------------
| Marketing Routes
|--------------------------------------------------------------------------
|
| Planned:
|
| - /coupons
| - /promotions
| - /discounts
| - /flash-sales
| - /loyalty
| - /gift-cards
| - /referrals
|
|--------------------------------------------------------------------------
*/

router.use("/marketing/campaigns", createMarketingCampaignRouter("GENERAL"));

router.use(
  "/marketing/email-campaigns",
  createMarketingCampaignRouter("EMAIL"),
);

router.use("/marketing/sms-campaigns", createMarketingCampaignRouter("SMS"));

router.use("/marketing/push-campaigns", createMarketingCampaignRouter("PUSH"));

router.use("/marketing/banners", marketingBannersRoutes);
router.use("/marketing/analytics", marketingAnalyticsRoutes);

/*
|--------------------------------------------------------------------------
| Dashboard Routes
|--------------------------------------------------------------------------
|
| - /dashboard/overview
|
|--------------------------------------------------------------------------
*/

router.use("/dashboard", dashboardRoutes);

router.use("/live-chat", liveChatRoutes);

router.use("/tickets", ticketRoutes);

router.use("/support", supportRoutes);

router.use("/faq", faqRoutes);

router.use("/questions", questionRoutes);

/*
|--------------------------------------------------------------------------
| Communication Routes
|--------------------------------------------------------------------------
|
| Planned:
|
| - /communication/messages
| - /communication/announcements
|
|--------------------------------------------------------------------------
*/

router.use("/communication", communicationRoutes);

router.use("/announcements", communicationRoutes);

/*
|--------------------------------------------------------------------------
| Customer Engagement Routes
|--------------------------------------------------------------------------
|
| Planned:
|
| - /reviews
| - /ratings
| - /questions
| - /notifications
| - /support
| - /tickets
| - /live-chat
| - /complaints
| - /faq
|
|--------------------------------------------------------------------------
*/
router.use("/questions", questionRoutes);

router.use("/notifications", communicationRoutes);
router.use("/notifications/center", notificationRoutes);

router.use("/support", supportRoutes);

router.use("/tickets", ticketRoutes);

router.use("/live-chat", liveChatRoutes);

router.use("/complaints", communicationRoutes);

router.use("/faq", faqRoutes);

/*
|--------------------------------------------------------------------------
| Notification Template Routes
|--------------------------------------------------------------------------
|
| Admin-managed notification templates.
|
| - /notification-templates
|
|--------------------------------------------------------------------------
*/

router.use("/notification-templates", notificationTemplateRoutes);

/*
|--------------------------------------------------------------------------
| Finance & Documents Routes
|--------------------------------------------------------------------------
|
| Planned:
|
| - /invoices
| - /receipts
| - /accounting
|
|--------------------------------------------------------------------------
*/

/*
|--------------------------------------------------------------------------
| Management & Analytics Routes
|--------------------------------------------------------------------------
|
| Planned:
|
| - /dashboard
| - /analytics
| - /reports
| - /marketing
|
|--------------------------------------------------------------------------
*/

router.use("/dashboard", dashboardRoutes);

router.use("/analytics", dashboardRoutes);

router.use("/reports", dashboardRoutes);

/*
|--------------------------------------------------------------------------
| Search & File Routes
|--------------------------------------------------------------------------
|
| Planned:
|
| - /search
| - /files
|
|--------------------------------------------------------------------------
*/

/*
|--------------------------------------------------------------------------
| System Management Routes
|--------------------------------------------------------------------------
|
| Planned:
|
| - /settings
| - /audit-logs
| - /activity-logs
| - /system-logs
| - /integrations
| - /health
| - /maintenance
|
|--------------------------------------------------------------------------
*/
router.use("/settings", settingsRoutes);

router.use("/audit-logs", auditLogsRoutes);

router.use("/security-center", securityCenterRoutes);

router.use("/activity-logs", activityLogsRoutes);

router.use("/system-logs", systemLogsRoutes);

router.use("/integrations", integrationsRoutes);

router.use("/health", healthRoutes);

router.use("/system-monitoring", systemMonitoringRoutes);
router.use("/export-jobs", exportJobRoutes);
// Register the more specific schedules route before the general
// automation router, whose "/:ruleId" route would otherwise intercept it.
router.use("/automation/schedules", automationScheduleRoutes);
router.use("/automation", automationRoutes);

router.use("/maintenance", maintenanceRoutes);

/*
|--------------------------------------------------------------------------
| Settings Routes
|--------------------------------------------------------------------------
|
| Administrative system settings.
|
| - GET /settings
| - GET /settings/:category
| - PATCH /settings/:category
|
|--------------------------------------------------------------------------
*/

router.use("/currencies", currencyRoutes);

router.use("/settings", settingsRoutes);









/*
  sessions
*/

router.use("/sessions", sessionRoutes);

/*
|--------------------------------------------------------------------------
| Route Registry Export
|--------------------------------------------------------------------------
*/

router.use("/promotions", promotionsRoutes);

router.use("/discounts", discountRoutes);
router.use("/coupons", couponRoutes);
router.use("/reviews", reviewRoutes);
router.use("/ratings", ratingRoutes);
router.use("/receipts", receiptRoutes);
router.use("/low-stock", lowStockRoutes);
router.use("/loyalty", loyaltyRoutes);
router.use("/reward-points/admin", rewardPointAdminRoutes);
router.use("/reward-points", rewardPointRoutes);
router.use("/referrals/admin", referralAdminRoutes);
router.use("/referrals", referralRoutes);

router.use("/flash-sales", flashSaleRoutes);

router.use("/gift-cards", giftCardRoutes);

router.use("/invoices", invoiceRoutes);
router.use("/accounting", accountingRoutes);

export default router;
