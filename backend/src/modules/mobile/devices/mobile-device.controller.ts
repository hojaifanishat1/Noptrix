import type {
  Request,
  RequestHandler,
  Response,
  NextFunction,
} from "express";

import { Types } from "mongoose";

import { getAuthenticatedUserId } from "../../../middlewares/auth.middleware";
import { getAuthenticatedSellerId } from "../../../middlewares/sellerAuth.middleware";
import { getAuthenticatedRiderId } from "../../../middlewares/riderAuth.middleware";

import { MOBILE_ACTOR_TYPES } from "./mobile-device.model";

import {
  mobileDeviceService,
  MobileDeviceServiceError,
} from "./mobile-device.service";

import type {
  RegisterMobileDeviceInput,
} from "./mobile-device.validation";

type ActorResolver = (req: Request) => {
  actorId: Types.ObjectId;
  actorType: typeof MOBILE_ACTOR_TYPES[keyof typeof MOBILE_ACTOR_TYPES];
};

/**
 * Authenticated actor identity resolvers.
 * Never accept actorId or actorType from request body.
 */
const resolveCustomer: ActorResolver = (req) => ({
  actorId: new Types.ObjectId(getAuthenticatedUserId(req)),
  actorType: MOBILE_ACTOR_TYPES.CUSTOMER,
});

const resolveSeller: ActorResolver = (req) => ({
  actorId: new Types.ObjectId(getAuthenticatedSellerId(req)),
  actorType: MOBILE_ACTOR_TYPES.SELLER,
});

const resolveRider: ActorResolver = (req) => ({
  actorId: new Types.ObjectId(getAuthenticatedRiderId(req)),
  actorType: MOBILE_ACTOR_TYPES.RIDER,
});

/**
 * Centralized service error handling.
 */
const handleControllerError = (
  error: unknown,
  res: Response,
  next: NextFunction,
): void => {
  if (error instanceof MobileDeviceServiceError) {
    res.status(error.statusCode).json({
      success: false,
      message: error.message,
      code: error.code,
    });
    return;
  }

  next(error);
};

/**
 * Async controller wrapper.
 */
const controller = (
  handler: (
    req: Request,
    res: Response,
    actor: ReturnType<ActorResolver>,
  ) => Promise<void>,
  resolveActor: ActorResolver,
): RequestHandler => {
  return (req, res, next) => {
    void (async () => {
      try {
        const actor = resolveActor(req);
        await handler(req, res, actor);
      } catch (error) {
        handleControllerError(error, res, next);
      }
    })();
  };
};

/**
 * Register or refresh a device.
 */
const registerHandler = (
  resolveActor: ActorResolver,
): RequestHandler =>
  controller(
    async (req, res, actor) => {
      const device = await mobileDeviceService.register(
        actor,
        req.body as RegisterMobileDeviceInput,
      );

      res.status(200).json({
        success: true,
        message: "Mobile device registered successfully.",
        data: { device },
      });
    },
    resolveActor,
  );

/**
 * List active devices owned by the authenticated actor.
 */
const listHandler = (
  resolveActor: ActorResolver,
): RequestHandler =>
  controller(
    async (_req, res, actor) => {
      const devices = await mobileDeviceService.list(actor);

      res.status(200).json({
        success: true,
        data: {
          devices,
          total: devices.length,
        },
      });
    },
    resolveActor,
  );

/**
 * Deactivate one device owned by the authenticated actor.
 */
const deactivateHandler = (
  resolveActor: ActorResolver,
): RequestHandler =>
  controller(
    async (req, res, actor) => {
      const device = await mobileDeviceService.deactivate(
        actor,
        String(req.params.deviceId),
      );

      res.status(200).json({
        success: true,
        message: "Mobile device deactivated successfully.",
        data: { device },
      });
    },
    resolveActor,
  );

/**
 * Deactivate push registrations for all actor devices.
 * This does NOT revoke authentication sessions.
 */
const deactivateAllHandler = (
  resolveActor: ActorResolver,
): RequestHandler =>
  controller(
    async (_req, res, actor) => {
      const result = await mobileDeviceService.deactivateAll(actor);

      res.status(200).json({
        success: true,
        message: "All mobile devices deactivated successfully.",
        data: result,
      });
    },
    resolveActor,
  );

/**
 * Customer device controllers.
 */
export const customerMobileDeviceController = {
  register: registerHandler(resolveCustomer),
  list: listHandler(resolveCustomer),
  deactivate: deactivateHandler(resolveCustomer),
  deactivateAll: deactivateAllHandler(resolveCustomer),
};

/**
 * Seller device controllers.
 */
export const sellerMobileDeviceController = {
  register: registerHandler(resolveSeller),
  list: listHandler(resolveSeller),
  deactivate: deactivateHandler(resolveSeller),
  deactivateAll: deactivateAllHandler(resolveSeller),
};

/**
 * Rider device controllers.
 */
export const riderMobileDeviceController = {
  register: registerHandler(resolveRider),
  list: listHandler(resolveRider),
  deactivate: deactivateHandler(resolveRider),
  deactivateAll: deactivateAllHandler(resolveRider),
};
