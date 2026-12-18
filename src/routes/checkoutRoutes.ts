import { Router, Request, Response } from "express";
import checkoutController from "../controllers/checkoutController";
import { authenticate, authorize } from "../middleware/authenticate";

const router = Router();
router.use(authenticate, authorize(["customer", "admin"]));

// @route   POST /api/orders
// @desc    Create new order from cart
// @access  Private (customer)
router.post("/", checkoutController.createOrder);

// @route   GET /api/orders/:id/validate
// @desc    Validate order for payment
// @access  Private (customer)
router.get("/:id/validate", checkoutController.validateOrder);

export default router;