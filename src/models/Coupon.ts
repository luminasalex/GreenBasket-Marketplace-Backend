import { Document, ObjectId } from "mongodb";
import { getCollection } from "../database";

export interface ICoupon extends Document {
  _id?: ObjectId;
  code: string;
  description?: string;
  discountType: "percentage" | "fixed_amount";
  discountValue: number;
  minOrderValue: number;
  maxDiscountValue?: number;
  usageLimit: number;
  usageCount: number;
  expiryDate: Date;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const Coupon = getCollection<ICoupon>("coupons");
export default Coupon;
