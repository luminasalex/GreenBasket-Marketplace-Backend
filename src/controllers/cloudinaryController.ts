import { Request, Response, NextFunction } from "express";
import cloudinaryService from "../services/cloudinaryService";

/** Cloudinary controller class */
export class CloudinaryController {
  /** POST /api/cloudinary/upload */
  uploadImage = async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          error: {
            code: "ERR_VALIDATION_FAILED",
            message: "No file uploaded",
          },
        });
      }

      const { folder } = req.body;
      const result = await cloudinaryService.uploadImage(
        req.file.buffer,
        folder || "general"
      );

      res.status(200).json({
        success: true,
        data: {
          url: result.url,
          publicId: result.publicId,
          width: result.width,
          height: result.height,
          format: result.format,
          size: result.size,
        },
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: {
          code: "ERR_CLOUDINARY_UPLOAD_FAILED",
          message: error.message,
        },
      });
    }
  };

  /** POST /api/cloudinary/upload-avatar */
  uploadAvatar = async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          error: {
            code: "ERR_VALIDATION_FAILED",
            message: "No file uploaded",
          },
        });
      }

      const userId = req.user?.id || req.body.userId;

      if (!userId) {
        return res.status(400).json({
          success: false,
          error: {
            code: "ERR_VALIDATION_FAILED",
            message: "User ID is required",
          },
        });
      }

      const result = await cloudinaryService.uploadAvatar(req.file.buffer, userId);

      res.status(200).json({
        success: true,
        data: {
          url: result.url,
          publicId: result.publicId,
          transformation: result.transformation,
        },
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: {
          code: "ERR_CLOUDINARY_UPLOAD_FAILED",
          message: error.message,
        },
      });
    }
  };

  /** POST /api/cloudinary/upload-product-image */
  uploadProductImage = async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          error: {
            code: "ERR_VALIDATION_FAILED",
            message: "No file uploaded",
          },
        });
      }

      const { productId, variant } = req.body;

      if (!productId) {
        return res.status(400).json({
          success: false,
          error: {
            code: "ERR_VALIDATION_FAILED",
            message: "Product ID is required",
          },
        });
      }

      const result = await cloudinaryService.uploadProductImage(
        req.file.buffer,
        productId,
        variant as "main" | "gallery" | "thumbnail" | undefined
      );

      res.status(200).json({
        success: true,
        data: {
          url: result.url,
          publicId: result.publicId,
          transformation: result.transformation,
        },
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: {
          code: "ERR_CLOUDINARY_UPLOAD_FAILED",
          message: error.message,
        },
      });
    }
  };

  /** DELETE /api/cloudinary/delete */
  deleteImage = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { publicId } = req.body;

      if (!publicId) {
        return res.status(400).json({
          success: false,
          error: {
            code: "ERR_VALIDATION_FAILED",
            message: "Public ID is required",
          },
        });
      }

      const result = await cloudinaryService.deleteImage(publicId);

      res.status(200).json({
        success: result,
        data: {
          message: result ? "Image deleted successfully" : "Failed to delete image",
        },
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: {
          code: "ERR_CLOUDINARY_DELETE_FAILED",
          message: error.message,
        },
      });
    }
  };
}

export default new CloudinaryController();