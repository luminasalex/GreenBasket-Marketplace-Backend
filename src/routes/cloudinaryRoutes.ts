import { Router, Request, Response } from "express";
import cloudinaryController from "../controllers/cloudinaryController";
import { authenticate, authorize } from "../middleware/authenticate";

const router = Router();
router.use(authenticate);

// @route   POST /api/cloudinary/upload
// @desc    Upload image to Cloudinary
// @access  Private (authenticated)
router.post("/upload", cloudinaryController.uploadImage);

// @route   POST /api/cloudinary/upload-avatar
// @desc    Upload user avatar to Cloudinary
// @access  Private (authenticated)
router.post("/upload-avatar", cloudinaryController.uploadAvatar);

// @route   POST /api/cloudinary/upload-product-image
// @desc    Upload product image to Cloudinary
// @access  Private (store owner/admin)
router.post("/upload-product-image", cloudinaryController.uploadProductImage);

// @route   DELETE /api/cloudinary/delete
// @desc    Delete image from Cloudinary
// @access  Private (authenticated)
router.delete("/delete", cloudinaryController.deleteImage);

export default router;