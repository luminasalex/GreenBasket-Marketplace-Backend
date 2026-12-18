import { Document, ObjectId } from "mongodb";
import { getCollection } from "../database";

export interface IOrder extends Document {
  _id?: ObjectId;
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

const Order = getCollection<IOrder>("orders");
export default Order;
