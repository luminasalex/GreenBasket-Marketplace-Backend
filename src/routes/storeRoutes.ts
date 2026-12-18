import { Router, Request, Response, NextFunction } from "express";
import storeController from "../controllers/storeController";
import { authenticate, authorize } from "../middleware/authenticate";

const router = Router();

// @route   POST /api/stores
// @desc    Create new store
// @access  Private (store owner)
router.post("/", authenticate, authorize(["admin", "store-manager"]), (req: Request, res: Response, next: NextFunction) => {
  storeController.create(req, res, next);
});

// @route   GET /api/stores
// @desc    Get list of stores with pagination and filters
// @access  Public
router.get("/", (req: Request, res: Response, next: NextFunction) => {
  storeController.getAll(req, res, next);
});

// @route   GET /api/stores/:id
// @desc    Get single store details
// @access  Public
router.get("/:id", (req: Request, res: Response, next: NextFunction) => {
  storeController.getById(req, res, next);
});

// @route   PUT /api/stores/:id
// @desc    Update store
// @access  Private (store owner)
router.put("/:id", authenticate, authorize(["admin", "store-manager"]), (req: Request, res: Response, next: NextFunction) => {
  storeController.update(req, res, next);
});

// @route   DELETE /api/stores/:id
// @desc    Delete store
// @access  Private (admin)
router.delete("/:id", authenticate, authorize(["admin"]), (req: Request, res: Response, next: NextFunction) => {
  storeController.delete(req, res, next);
});

// @route   GET /api/stores/category/:category
// @desc    Get stores by category
// @access  Public
router.get("/category/:category", (req: Request, res: Response, next: NextFunction) => {
  storeController.getByCategory(req, res, next);
});

// @route   GET /api/stores/nearby
// @desc    Get stores near customer location
// @access  Public
router.get("/nearby", (req: Request, res: Response, next: NextFunction) => {
  storeController.getNearby(req, res, next);
});

// @route   PATCH /api/stores/:id/toggle-active
// @desc    Toggle store active status
// @access  Private (admin)
router.patch("/:id/toggle-active", authenticate, authorize(["admin", "store-manager"]), (req: Request, res: Response, next: NextFunction) => {
  storeController.toggleActive(req, res, next);
});

export default router;