import { Router, Request, Response } from "express";
import deliveryPartnerController from "../controllers/deliveryPartnerController";
import { authenticate, authorize } from "../middleware/authenticate";

const router = Router();
router.use(authenticate, authorize(["delivery-partner", "admin"]));

// @route   GET /api/delivery-partners/me
// @desc    Get current delivery partner profile
// @access  Private (delivery partner)
router.get("/me", deliveryPartnerController.getMe);

// @route   PUT /api/delivery-partners/me/status
// @desc    Update delivery partner status
// @access  Private (delivery partner)
router.put("/me/status", deliveryPartnerController.updateStatus);

// @route   GET /api/delivery-partners/nearby
// @desc    Get nearby available delivery partners
// @access  Public (customer)
router.get("/nearby", deliveryPartnerController.getNearby);

// @route   PUT /api/delivery-partners/me/assign-order
// @desc    Assign order to delivery partner
// @access  Private (delivery partner)
router.put("/me/assign-order", deliveryPartnerController.assignOrder);

// @route   PUT /api/delivery-partners/me/release-order
// @desc    Release order assignment
// @access  Private (delivery partner)
router.put("/me/release-order", deliveryPartnerController.releaseOrder);

export default router;