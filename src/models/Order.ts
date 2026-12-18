import { Document, Schema, model, models } from "mongoose";

export interface IOrder extends Document {
  user: string;
  store: string;
  status: "pending" | "confirmed" | "preparing" | "out_for_delivery" | "delivered" | "cancelled";
  paymentStatus: "pending" | "paid" | "failed" | "cancelled" | "refunded";
  paymentMethod: string;
  transactionId?: string;
  subtotal: number;
  deliveryFee: number;
  discountAmount: number;
  total: number;
  items: Array<{ product: string; productName: string; productSlug: string; priceAtPurchase: number; quantity: number; total: number }>;
  deliveryAddress: { street: string; area: string; city: string; postalCode: string; coordinates: [number, number] };
  notes?: string;
  specialInstructions?: string;
  deliveryETA?: Date;
  deliveredAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const orderSchema = new Schema<IOrder>({
  user: { type: String, required: true, index: true },
  store: { type: String, required: true, index: true },
  status: { type: String, enum: ["pending", "confirmed", "preparing", "out_for_delivery", "delivered", "cancelled"], default: "pending", index: true },
  paymentStatus: { type: String, enum: ["pending", "paid", "failed", "cancelled", "refunded"], default: "pending", index: true },
  paymentMethod: { type: String, required: true },
  transactionId: { type: String, index: true },
  subtotal: { type: Number, required: true, min: 0 },
  deliveryFee: { type: Number, required: true, min: 0 },
  discountAmount: { type: Number, required: true, min: 0 },
  total: { type: Number, required: true, min: 0 },
  items: [{
    product: { type: String, required: true },
    productName: { type: String, required: true },
    productSlug: { type: String, required: true },
    priceAtPurchase: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1 },
    total: { type: Number, required: true, min: 0 },
  }],
  deliveryAddress: {
    street: { type: String, required: true },
    area: { type: String, required: true },
    city: { type: String, required: true },
    postalCode: { type: String, required: true },
    coordinates: { type: [Number], required: true },
  },
  notes: String,
  specialInstructions: String,
  deliveryETA: Date,
  deliveredAt: Date,
}, { timestamps: true });

export default models.Order || model<IOrder>("Order", orderSchema);
