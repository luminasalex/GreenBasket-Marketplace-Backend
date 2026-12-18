import { Router, Request, Response } from "express";
import paymentController from "../controllers/paymentController";
import { authenticate, authorize } from "../middleware/authenticate";

const router = Router();

// @route   POST /api/payments/sslcommerz/initiate
// @desc    Initialize SSLCommerz payment
// @access  Private (customer)
router.post("/sslcommerz/initiate", authenticate, authorize(["customer", "admin"]), paymentController.initialize);

// @route   POST /api/payments/sslcommerz/callback
// @desc    SSLCommerz payment gateway callback
// @access  Public (SSLCommerz callback)
router.post("/sslcommerz/callback", paymentController.callback);

// @route   GET /api/payments/statement
// @desc    Get payment statement (admin)
// @access  Private (admin)
router.get("/statement", authenticate, authorize(["admin"]), paymentController.statement);

// @route   GET /api/payments/order/:orderId
// @desc    Get payment by order ID
// @access  Private (order owner)
router.get("/order/:orderId", authenticate, paymentController.getByOrder);

export default router;