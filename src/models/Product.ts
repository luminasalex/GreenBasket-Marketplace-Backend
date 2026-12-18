import { Document, Schema, model, models } from "mongoose";
import IStore from "./Store";

export interface IProduct extends Document {
  name: string;
  slug: string;
  store: IStore;
  category: string;
  description?: string;
  price: number;
  compareAtPrice?: number; // For discounts
  sku: string; // Stock Keeping Unit
  tags: string[];
  images: string[]; // Cloudinary URLs
  stock: number;
  lowStockThreshold: number; // Alert when stock <= this
  isActive: boolean;
  isFeatured: boolean;
  weight?: number; // in kg
  dimensions?: {
    length: number;
    width: number;
    height: number;
  };
  allergens?: string[]; // e.g., ['nuts', 'dairy', 'gluten']
  nutrition?: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  };
  averageRating: number;
  totalReviews: number;
  salesCount: number; // For ranking/popularity
  createdAt: Date;
  updatedAt: Date;
}

// Schema definition
const productSchema = new Schema<IProduct>(
  {
    name: {
      type: String,
      required: [true, "Product name is required"],
      trim: true,
      maxlength: [200, "Product name must be at most 200 characters"],
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      index: true,
    },
    store: {
      type: Schema.Types.ObjectId,
      ref: "Store",
      required: true,
    },
    category: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, "Description must be at most 1000 characters"],
    },
    price: {
      type: Number,
      required: true,
      min: [0, "Price cannot be negative"],
    },
    compareAtPrice: {
      type: Number,
      min: 0,
      // When set, indicates a discount/comparison price
    },
    sku: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
    },
    tags: {
      type: [String],
      default: [],
    },
    images: {
      type: [String], // Cloudinary URLs
      validate: [val => val.length > 0, "At least one product image required"],
    },
    stock: {
      type: Number,
      required: true,
      min: [0, "Stock cannot be negative"],
      default: 0,
    },
    lowStockThreshold: {
      type: Number,
      required: true,
      min: [0, "Low stock threshold cannot be negative"],
      default: 5,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    weight: {
      type: Number,
      min: 0,
      // in kilograms
    },
    dimensions: {
      length: { type: Number, min: 0 },
      width: { type: Number, min: 0 },
      height: { type: Number, min: 0 },
    },
    allergens: {
      type: [String],
      enum: ["nuts", "dairy", "gluten", "soy", "shellfish", "egg"],
    },
    nutrition: {
      calories: { type: Number, default: 0 },
      protein: { type: Number, default: 0 },
      carbs: { type: Number, default: 0 },
      fat: { type: Number, default: 0 },
    },
    averageRating: {
      type: Number,
      min: [0, "Rating must be at least 0"],
      max: [5, "Rating cannot exceed 5"],
      default: 0,
    },
    totalReviews: {
      type: Number,
      default: 0,
    },
    salesCount: {
      type: Number,
      default: 0,
      // Incremented on each order completion
    },
  },
  { timestamps: true, _id: true }
);

// Indexes
productSchema.index({ store: 1, isActive: 1 });
productSchema.index({ slug: 1, store: 1 }, { unique: true });
productSchema.index({ category: 1, isActive: 1 });
productSchema.index({ averageRating: 1 });
productSchema.index({ salesCount: 1 });

// Method to check if product has sufficient stock
productSchema.methods.hasSufficientStock = function (quantity: number): boolean {
  return this.stock >= quantity;
};

// Method to decrement stock atomically
productSchema.methods.decrementStock = async function (quantity: number): Promise<boolean> {
  if (this.hasSufficientStock(quantity)) {
    this.stock -= quantity;
    await this.save();
    return true;
  }
  return false;
};

// Static method to find active products by store
productSchema.statics.findActiveByStore = function (storeId: string) {
  return this.find({ store: storeId, isActive: true });
};

// Static method to find featured products
productSchema.statics.findFeatured = function () {
  return this.find({ isFeatured: true, isActive: true })
    .limit(8);
};

// Static method to search products
productSchema.statics.search = function (query: string) {
  return this.find({
    $text: { $search: query },
    isActive: true,
  });
};

productSchema.statics.getLowStock = function () {
  return this.find({ $expr: { $lte: ["$stock", "$lowStockThreshold"] }, isActive: true });
};

const Product = models.Product || model<IProduct>("Product", productSchema);

export default Product;
export type { IProduct };