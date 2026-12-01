import { Router } from "express";
import { ownerOrAdminAuth } from "../../middlewares/ownerOrAdminAuth.middleware";
import { ShippingProviderController } from "./shipping-provider.controller";

const router = Router();

router.use(ownerOrAdminAuth);

router.post("/", ShippingProviderController.create);
router.get("/", ShippingProviderController.list);
router.get("/:id", ShippingProviderController.getById);
router.patch("/:id", ShippingProviderController.update);
router.delete("/:id", ShippingProviderController.remove);

export default router;
