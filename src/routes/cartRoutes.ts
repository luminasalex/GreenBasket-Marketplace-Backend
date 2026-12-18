import { Router, Request, Response } from "express";
import cartController from "../controllers/cartController";
import { authenticate } from "../middleware/authenticate";

const router = Router();
router.use(authenticate);

// @route   GET /api/cart
// @desc    Get current user's cart
// @access  Private
router.get("/", cartController.getCart);

// @route   POST /api/cart/items
// @desc    Add item to cart
// @access  Private
router.post("/items", cartController.addItem);

// @route   PUT /api/cart/items/:productId
// @desc    Update cart item quantity
// @access  Private
router.put("/items/:productId", cartController.updateItem);

// @route   DELETE /api/cart/items/:productId
// @desc    Remove item from cart
// @access  Private
router.delete("/items/:productId", cartController.removeItem);

// @route   DELETE /api/cart/clear
// @desc    Clear cart
// @access  Private
router.delete("/clear", cartController.clearCart);

export default router;