import { Router, Request, Response } from "express";
import couponController from "../controllers/couponController";
import { authenticate } from "../middleware/authenticate";

const router = Router();

// @route   GET /api/coupons/:code
// @desc    Get coupon details
// @access  Public
router.get("/:code", couponController.getDetails);

// @route   POST /api/orders/:orderId/coupon
// @desc    Apply coupon to order
// @access  Private (order owner)
router.post("/:orderId/coupon", authenticate, couponController.apply);

export default router;