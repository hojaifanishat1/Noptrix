import { Router } from "express";
import { authRateLimiter, otpRateLimiter } from "../../middlewares/rateLimit.middleware";
import { authenticate } from "../../middlewares/auth.middleware";
import { validate } from "../../middlewares/validation.middleware";
import {
  register,
  verifyRegistrationEmail,
  mobileLogin,
  mobileRefreshToken,
  mobileLogout,
} from "./user-auth.controller";
import {
  userRegistrationSchema,
  userLoginSchema,
  mobileUserRefreshTokenSchema,
  userLogoutSchema,
} from "./user-auth.validator";
import { createPasswordRecoveryHandlers } from "../password-recovery/password-recovery.controller";
import {
  forgotPasswordSchema,
  resetPasswordSchema,
} from "../password-recovery/password-recovery.validator";

const router = Router();
const { forgotPasswordController, resetPasswordController } =
  createPasswordRecoveryHandlers("USER");

router.post("/register", authRateLimiter, validate(userRegistrationSchema), register);
router.post("/verify-email", authRateLimiter, verifyRegistrationEmail);
router.post("/login", authRateLimiter, validate(userLoginSchema), mobileLogin);
router.post("/refresh", authRateLimiter, validate(mobileUserRefreshTokenSchema), mobileRefreshToken);
router.post("/logout", authenticate, validate(userLogoutSchema), mobileLogout);
router.post("/forgot-password", otpRateLimiter, validate(forgotPasswordSchema), forgotPasswordController);
router.post("/reset-password", authRateLimiter, validate(resetPasswordSchema), resetPasswordController);

export default router;
