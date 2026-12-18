import { Document, Schema, model, models } from "mongoose";

export interface IPayment extends Document {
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

const paymentSchema = new Schema<IPayment>({
  order: { type: String, required: true, index: true },
  user: { type: String, required: true, index: true },
  store: { type: String, required: true, index: true },
  amount: { type: Number, required: true, min: 0 },
  currency: { type: String, required: true },
  status: { type: String, enum: ["pending", "completed", "failed", "cancelled", "refunded"], default: "pending" },
  method: { type: String, required: true },
  transactionId: { type: String, required: true, unique: true },
  gatewayResponse: { type: Schema.Types.Mixed },
  failureReason: String,
}, { timestamps: true });

export default models.Payment || model<IPayment>("Payment", paymentSchema);
