import { Document, ObjectId } from "mongodb";
import { getCollection } from "../database";

export interface IPayment extends Document {
  _id?: ObjectId;
  order: string;
  user: string;
  store: string;
  amount: number;
  currency: string;
  status: "pending" | "completed" | "failed" | "cancelled" | "refunded";
  method: string;
  transactionId: string;
  gatewayResponse?: Record<string, unknown>;
  failureReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

const Payment = getCollection<IPayment>("payments");
export default Payment;
