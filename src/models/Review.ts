import { Document, Schema, model, models } from "mongoose";

export interface IReview extends Document {
  product: string;
  user: string;
  rating: number;
  title?: string;
  content: string;
  verifiedPurchase: boolean;
  helpfulVotes: number;
  reported: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const reviewSchema = new Schema<IReview>({
  product: { type: String, required: true, index: true },
  user: { type: String, required: true, index: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  title: { type: String, trim: true, maxlength: 100 },
  content: { type: String, required: true, trim: true, maxlength: 1000 },
  verifiedPurchase: { type: Boolean, default: false },
  helpfulVotes: { type: Number, default: 0, min: 0 },
  reported: { type: Boolean, default: false },
}, { timestamps: true });

reviewSchema.index({ product: 1, user: 1 }, { unique: true });

export default models.Review || model<IReview>("Review", reviewSchema);
