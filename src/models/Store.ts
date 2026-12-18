import { Document, ObjectId } from "mongodb";
import { getCollection } from "../database";

export interface IStore extends Document {
  _id?: ObjectId;
  name: string;
  description?: string;
  owner: string;
  category: string;
  location: { type: "Point"; coordinates: [number, number] };
  deliveryFee: number;
  minimumOrder: number;
  isActive: boolean;
  rating: number;
  totalReviews: number;
  image?: string;
  coverImage?: string;
  isDeliveryAvailable: boolean;
  workingHours: string;
  createdAt: Date;
  updatedAt: Date;
}

const Store = getCollection<IStore>("stores");
export default Store;
