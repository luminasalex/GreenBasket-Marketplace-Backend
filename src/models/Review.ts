import { Document, ObjectId } from "mongodb";
import { getCollection } from "../database";

export interface IReview extends Document {
  _id?: ObjectId;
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

const Review = getCollection<IReview>("reviews");
export default Review;
