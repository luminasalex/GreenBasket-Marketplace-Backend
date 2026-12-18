import Coupon from "../models/Coupon";
import Order from "../models/Order";
import Product from "../models/Product";
import { z } from "zod";
import { toObjectId } from "../utils/mongo";

/** Coupon service class */
class CouponService {
  /** Validate coupon for order */
  async validateCoupon(
    code: string,
    orderValue: number,
    userId: string
  ) {
    const coupon = await Coupon.findOne({ code: code.toUpperCase(), isActive: true, expiryDate: { $gt: new Date() } });
    if (!coupon) {
      return { valid: false, discount: 0, message: "Coupon not found or expired" };
    }

    // Check if coupon can be used
    const canUse = orderValue >= coupon.minOrderValue &&
      (coupon.usageLimit === 0 || coupon.usageCount < coupon.usageLimit);
    if (!canUse) {
      return { valid: false, discount: 0, message: "Coupon cannot be used" };
    }

    // Calculate discount
    let discount = 0;
    if (coupon.discountType === "percentage") {
      discount = (orderValue * coupon.discountValue) / 100;
    } else if (coupon.discountType === "fixed_amount") {
      discount = coupon.discountValue;
    }

    // Apply max discount limit
    if (coupon.maxDiscountValue && discount > coupon.maxDiscountValue) {
      discount = coupon.maxDiscountValue;
    }

    // Make sure discount doesn't exceed order value
    if (discount > orderValue) {
      discount = orderValue;
    }

    return {
      valid: true,
      discount,
      coupon,
      message: "Coupon applied successfully",
    };
  }

  /** Apply coupon to order */
  async applyCoupon(orderId: string, couponCode: string) {
    // Validate coupon
    const order = await Order.findOne({ _id: toObjectId(orderId) });
    if (!order) {
      throw new Error("Order not found");
    }

    const validation = await this.validateCoupon(
      couponCode,
      order.total,
      order.user.toString()
    );

    if (!validation.valid) {
      return { valid: false, discount: 0, message: validation.message };
    }

    // Update order with coupon
    await Order.updateOne(
      { _id: order._id },
      { $set: { couponCode, discountAmount: validation.discount, updatedAt: new Date() } }
    );

    // Increment coupon usage count
    await Coupon.updateOne(
      { code: couponCode.toUpperCase() },
      { $inc: { usageCount: 1 }, $set: { updatedAt: new Date() } }
    );

    return {
      valid: true,
      discount: validation.discount,
      message: "Coupon applied successfully",
    };
  }

  /** Get coupon details */
  async getCouponDetails(code: string) {
    const coupon = await Coupon.findOne({ code: code.toUpperCase(), isActive: true, expiryDate: { $gt: new Date() } });
    if (!coupon) {
      return { valid: false, discount: 0, message: "Coupon not found or expired" };
    }

    return {
      valid: true,
      coupon,
      discount: 0,
      message: "Coupon details retrieved",
    };
  }
}

export default new CouponService();