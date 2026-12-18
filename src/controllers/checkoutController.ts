import { Request, Response, NextFunction } from "express";
import checkoutService from "../services/checkoutService";
import authenticate from "../middleware/authenticate";

/** Checkout controller class */
export class CheckoutController {
  /** POST /api/orders */
  createOrder = async (req: Request, res: Response, next: NextFunction) => {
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

      const result = await checkoutService.createOrder(
        req.user._id,
        req.body
      );

      res.status(201).json({
        success: true,
        data: {
          order: {
            id: result.order._id,
            status: result.order.status,
            paymentStatus: result.order.paymentStatus,
            subtotal: result.order.subtotal,
            deliveryFee: result.order.deliveryFee,
            discountAmount: result.order.discountAmount,
            total: result.order.total,
            items: result.order.items,
            deliveryETA: result.order.deliveryETA,
            createdAt: result.order.createdAt,
          },
          paymentUrl: result.paymentUrl,
        },
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        error: {
          code: error.message || "ERR_ORDER_CREATION_FAILED",
          message: error.message,
        },
      });
    }
  };

  /** GET /api/orders/:id/validate */
  validateOrder = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await checkoutService.validateOrder(req.params.id);

      res.status(200).json({
        success: result.valid,
        data: {
          valid: result.valid,
          message: result.message,
          order: result.order
            ? {
                id: result.order._id,
                status: result.order.status,
                paymentStatus: result.order.paymentStatus,
                subtotal: result.order.subtotal,
                total: result.order.total,
              }
            : null,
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

export default new CheckoutController();