import { Router, Request, Response, NextFunction } from "express";
import productController from "../controllers/productController";
import { authenticate, authorize } from "../middleware/authenticate";

const router = Router();

// @route   GET /api/products
// @desc    Get products with pagination and filters
// @access  Public
router.get("/", (req: Request, res: Response, next: NextFunction) => {
  productController.getAll(req, res, next);
});

// @route   GET /api/products/:id
// @desc    Get single product
// @access  Public
router.get("/:id", (req: Request, res: Response, next: NextFunction) => {
  productController.getById(req, res, next);
});

// @route   POST /api/stores/:storeId/products
// @desc    Create product (store owner)
// @access  Private (store owner)
router.post(
  "/:storeId",
  authenticate,
  authorize(["admin", "store-manager"]),
  (req: Request, res: Response, next: NextFunction) => {
    productController.create(req, res, next);
  }
);

// @route   PUT /api/products/:id
// @desc    Update product
// @access  Private (store owner)
router.put("/:id", authenticate, authorize(["admin", "store-manager"]), (req: Request, res: Response, next: NextFunction) => {
  productController.update(req, res, next);
});

// @route   PATCH /api/products/:id/toggle-active
// @desc    Toggle product active status
// @access  Private (store owner)
router.patch("/:id/toggle-active", authenticate, authorize(["admin", "store-manager"]), (req: Request, res: Response, next: NextFunction) => {
  productController.toggleActive(req, res, next);
});

// @route   GET /api/products/featured
// @desc    Get featured products
// @access  Public
router.get("/featured", (req: Request, res: Response, next: NextFunction) => {
  productController.getFeatured(req, res, next);
});

// @route   GET /api/stores/:storeId/products
// @desc    Get products for a specific store
// @access  Public
router.get(
  "/:storeId",
  (req: Request, res: Response, next: NextFunction) => {
    productController.getByStore(req, res, next);
  }
);

// @route   GET /api/products/low-stock
// @desc    Get low stock products
// @access  Public
router.get("/low-stock", (req: Request, res: Response, next: NextFunction) => {
  productController.getLowStock(req, res, next);
});

// @route   POST /api/products/:id/increment-sales
// @desc    Increment product sales count
// @access  Private (admin)
router.post(
  "/:id/increment-sales",
  (req: Request, res: Response, next: NextFunction) => {
    productController.incrementSales(req, res, next);
  }
);

export default router;