import { Document, Schema, model, models } from "mongoose";

export interface ICoupon extends Document {
  code: string;
  description?: string;
  discountType: "percentage" | "fixed_amount";
  discountValue: number;
  minOrderValue: number;
  maxDiscountValue?: number;
  usageLimit: number; // Total usage limit (0 = unlimited)
  usageCount: number; // Current usage count
  expiryDate: Date;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// Schema definition
const couponSchema = new Schema<ICoupon>(
  {
    code: {
      type: String,
      required: [true, "Coupon code is required"],
      unique: true,
      uppercase: true,
    },
    description: {
      type: String,
      trim: true,
    },
    discountType: {
      type: String,
      enum: ["percentage", "fixed_amount"],
      required: true,
    },
    discountValue: {
      type: Number,
      required: true,
      min: 0,
    },
    minOrderValue: {
      type: Number,
      required: true,
      min: 0,
    },
    maxDiscountValue: {
      type: Number,
      min: 0,
    },
    usageLimit: {
      type: Number,
      default: 0, // 0 means unlimited
    },
    usageCount: {
      type: Number,
      default: 0,
    },
    expiryDate: {
      type: Date,
      required: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

// Index for code lookup
couponSchema.index({ code: 1 }, { unique: true });

// Static method to find active coupon by code
couponSchema.statics.findActiveByCode = function (code: string) {
  return this.findOne({ code: code.toUpperCase(), isActive: true, expiryDate: { $gt: new Date() } });
};

// Static method to check if coupon can be used
couponSchema.statics.canUse = function (code: string, orderValue: number) {
  return this.findActiveByCode(code).then((coupon) => {
    if (!coupon) return false;
    if (orderValue < coupon.minOrderValue) return false;
    if (coupon.usageLimit > 0 && coupon.usageCount >= coupon.usageLimit) return false;
    return true;
  });
};

const Coupon = models.Coupon || model<ICoupon>("Coupon", couponSchema);

export default Coupon;
export type { ICoupon };