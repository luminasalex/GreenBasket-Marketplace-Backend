import { Document, ObjectId } from "mongodb";
import { getCollection } from "../database";

export interface IProduct extends Document {
  _id?: ObjectId;
  name: string;
  slug: string;
  store: string;
  category: string;
  description?: string;
  price: number;
  compareAtPrice?: number;
  sku: string;
  tags: string[];
  images: string[];
  stock: number;
  lowStockThreshold: number;
  isActive: boolean;
  isFeatured: boolean;
  weight?: number;
  dimensions?: { length: number; width: number; height: number };
  allergens?: string[];
  nutrition?: { calories: number; protein: number; carbs: number; fat: number };
  averageRating: number;
  totalReviews: number;
  salesCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const Product = getCollection<IProduct>("products");
export default Product;
