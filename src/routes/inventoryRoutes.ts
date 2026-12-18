import { Router, Request, Response } from "express";
import inventoryController from "../controllers/inventoryController";
import { authenticate, authorize } from "../middleware/authenticate";

const router = Router();
router.use(authenticate, authorize(["admin", "store-manager"]));

// @route   POST /api/inventory/check
// @desc    Check product stock availability
// @access  Private (store owner/customer)
router.post("/check", (req: Request, res: Response) => {
  inventoryController.checkStock(req, res);
});

// @route   POST /api/inventory/decrement
// @desc    Atomic stock decrement for order placement
// @access  Private (order system)
router.post("/decrement", (req: Request, res: Response) => {
  inventoryController.decrementStock(req, res);
});

// @route   POST /api/inventory/increment
// @desc    Increment stock (for returns/refunds)
// @access  Private (order system)
router.post("/increment", (req: Request, res: Response) => {
  inventoryController.incrementStock(req, res);
});

// @route   GET /api/inventory/low-stock
// @desc    Get products with low stock
// @access  Public (admin/store owner)
router.get("/low-stock", (req: Request, res: Response) => {
  inventoryController.getLowStockProducts(req, res);
});

// @route   GET /api/inventory/store/:storeId
// @desc    Get inventory summary for a store
// @access  Private (store owner/admin)
router.get("/store/:storeId", (req: Request, res: Response) => {
  inventoryController.getStoreInventorySummary(req, res);
});

export default router;