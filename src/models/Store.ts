import { Document, Schema, model, models } from "mongoose";

export interface IStore extends Document {
  name: string;
  description?: string;
  owner: string; // Reference to User ID
  category: string;
  location: {
    type: {
      type: String;
      enum: ["Point"],
      default: "Point",
    };
    coordinates: [number, number]; // [longitude, latitude]
  };
  deliveryFee: number;
  minimumOrder: number;
  isActive: boolean;
  rating: number;
  totalReviews: number;
  image?: string; // Cloudinary URL
  coverImage?: string; // Cloudinary URL
  isDeliveryAvailable: boolean;
  workingHours: string;
  createdAt: Date;
  updatedAt: Date;
}

// Schema definition
const storeSchema = new Schema<IStore>(
  {
    name: {
      type: String,
      required: [true, "Store name is required"],
      trim: true,
      maxlength: [100, "Store name must be at most 100 characters"],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, "Description must be at most 500 characters"],
    },
    owner: {
      type: String,
      required: [true, "Store owner is required"],
    },
    category: {
      type: String,
      required: [true, "Category is required"],
      enum: ["grocery", "fresh-food", "bakery", "dairy", "organic", "other"],
    },
    location: {
      type: {
        type: String,
        enum: ["Point"],
        default: "Point",
      },
      coordinates: {
        type: [Number],
        validate: [val => val.length === 2, "Coordinates must be [lon, lat]"],
      },
    },
    deliveryFee: {
      type: Number,
      required: true,
      min: [0, "Delivery fee cannot be negative"],
      default: 0,
    },
    minimumOrder: {
      type: Number,
      required: true,
      min: [0, "Minimum order cannot be negative"],
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    rating: {
      type: Number,
      min: [0, "Rating must be at least 0"],
      max: [5, "Rating cannot exceed 5"],
      default: 0,
    },
    totalReviews: {
      type: Number,
      default: 0,
    },
    image: {
      type: String,
      // Cloudinary URL
    },
    coverImage: {
      type: String,
      // Cloudinary URL
    },
    isDeliveryAvailable: {
      type: Boolean,
      default: true,
    },
    workingHours: {
      type: String,
      default: "09:00-21:00",
    },
  },
  { timestamps: true }
);

// Index for geospatial queries
storeSchema.index({ location: "2d" });

// Static method to find stores by category
storeSchema.statics.findByCategory = function (category: string) {
  return this.find({ category, isActive: true });
};

// Static method to find stores within radius
storeSchema.statics.findNearby = function (lon: number, lat: number, maxDistance: number) {
  return this.aggregate([
    {
      $geoNear: {
        near: { type: "Point", coordinates: [lon, lat] },
        distanceField: "dist.calculated",
        maxDistance: maxDistance * 1000, // Convert km to meters
        spherical: true,
      },
    },
    { $match: { isActive: true } },
  ]);
};

const Store = models.Store || model<IStore>("Store", storeSchema);

export default Store;
export type { IStore };