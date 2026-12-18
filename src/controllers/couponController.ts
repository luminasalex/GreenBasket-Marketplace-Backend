import { Request, Response, NextFunction } from "express";
import couponService from "../services/couponService";

/** Coupon controller class */
export class CouponController {
  /** GET /api/coupons/:code */
  getDetails = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { code } = req.params;

      const result = await couponService.getCouponDetails(code);

      if (!result.valid || !result.coupon) {
        return res.status(400).json({
          success: false,
          error: {
            code: "ERR_COUPON_NOT_FOUND",
            message: result.message,
          },
        });
      }

      res.status(200).json({
        success: true,
        data: {
          coupon: {
            code: result.coupon.code,
            discountType: result.coupon.discountType,
            discountValue: result.coupon.discountValue,
            minOrderValue: result.coupon.minOrderValue,
            maxDiscountValue: result.coupon.maxDiscountValue,
          },
          message: result.message,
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

  /** POST /api/orders/:orderId/coupon */
  apply = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { couponCode } = req.body;

      if (!couponCode) {
        return res.status(400).json({
          success: false,
          error: {
            code: "ERR_VALIDATION_FAILED",
            message: "Coupon code is required",
          },
        });
      }

      const result = await couponService.applyCoupon(req.params.orderId, couponCode);

      if (!result.valid) {
        return res.status(400).json({
          success: false,
          error: {
            code: "ERR_COUPON_INVALID",
            message: result.message,
          },
        });
      }

      res.status(200).json({
        success: true,
        data: {
          discountAmount: result.discount,
          message: result.message,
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

export default new CouponController();