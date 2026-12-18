import { Router, Request, Response } from "express";
import dashboardController from "../controllers/dashboardController";
import { authenticate } from "../middleware/authenticate";

const router = Router();
router.use(authenticate);

// @route   GET /api/dashboard/store/:storeId
// @desc    Get store dashboard data
// @access  Private (store admin)
router.get("/store/:storeId", dashboardController.getStoreDashboard);

// @route   GET /api/dashboard/user/:userId
// @desc    Get user dashboard data
// @access  Private (user)
router.get("/user/:userId", dashboardController.getUserDashboard);

// @route   GET /api/dashboard/platform
// @desc    Get platform dashboard data (admin)
// @access  Private (admin)
router.get("/platform", dashboardController.getPlatformDashboard);

export default router;