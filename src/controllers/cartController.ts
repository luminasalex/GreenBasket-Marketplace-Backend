import { Request, Response, NextFunction } from "express";
import cartService from "../services/cartService";
import authenticate from "../middleware/authenticate";

/** Cart controller class */
export class CartController {
  /** GET /api/cart */
  getCart = async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: {
            code: "ERR_AUTH_TOKEN_REQUIRED",
            message: "Authentication token is required",
          },
        });
      }

      const cart = await cartService.getCart(req.user._id);

      res.status(200).json({
        success: true,
        data: {
          cart,
        },
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: {
          code: "ERR_SYSTEM_DB_ERROR",
          message: error.message,
        },
      });
    }
  };

  /** POST /api/cart/items */
  addItem = async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: {
            code: "ERR_AUTH_TOKEN_REQUIRED",
            message: "Authentication token is required",
          },
        });
      }

      const { productId, quantity } = req.body;

      if (!productId) {
        return res.status(400).json({
          success: false,
          error: {
            code: "ERR_VALIDATION_FAILED",
            message: "Product ID is required",
          },
        });
      }

      const quantityNum = quantity ? Number(quantity) : 1;

      const cart = await cartService.addItem(
        req.user._id,
        productId,
        quantityNum
      );

      res.status(200).json({
        success: true,
        data: {
          cart,
        },
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        error: {
          code: error.message || "ERR_CART_OPERATION_FAILED",
          message: error.message,
        },
      });
    }
  };

  /** PUT /api/cart/items/:productId */
  updateItem = async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: {
            code: "ERR_AUTH_TOKEN_REQUIRED",
            message: "Authentication token is required",
          },
        });
      }

      const { quantity } = req.body;

      if (quantity === undefined) {
        return res.status(400).json({
          success: false,
          error: {
            code: "ERR_VALIDATION_FAILED",
            message: "Quantity is required",
          },
        });
      }

      const cart = await cartService.updateItem(
        req.user._id,
        req.params.productId,
        quantity
      );

      res.status(200).json({
        success: true,
        data: {
          cart,
        },
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        error: {
          code: error.message || "ERR_CART_OPERATION_FAILED",
          message: error.message,
        },
      });
    }
  };

  /** DELETE /api/cart/items/:productId */
  removeItem = async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: {
            code: "ERR_AUTH_TOKEN_REQUIRED",
            message: "Authentication token is required",
          },
        });
      }

      const cart = await cartService.removeItem(
        req.user._id,
        req.params.productId
      );

      res.status(200).json({
        success: true,
        data: {
          cart,
        },
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: {
          code: "ERR_SYSTEM_DB_ERROR",
          message: error.message,
        },
      });
    }
  };

  /** DELETE /api/cart/clear */
  clearCart = async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: {
            code: "ERR_AUTH_TOKEN_REQUIRED",
            message: "Authentication token is required",
          },
        });
      }

      const cart = await cartService.clearCart(req.user._id);

      res.status(200).json({
        success: true,
        data: {
          cart,
        },
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: {
          code: "ERR_SYSTEM_DB_ERROR",
          message: error.message,
        },
      });
    }
  };
}

export default new CartController();