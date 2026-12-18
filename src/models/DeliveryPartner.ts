import { Document, Schema, model, models } from "mongoose";

export interface IDeliveryPartner extends Document {
  user: string; // Reference to User ID
  status: "available" | "busy" | "offline" | "on-trip";
  currentOrder?: string; // Order ID
  location: {
    type: {
      type: String;
      enum: ["Point"],
      default: "Point",
    };
    coordinates: [number, number]; // [longitude, latitude]
  };
  maxDeliveryDistance: number; // in km
  averageRating: number;
  totalDeliveries: number;
  earnings: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// Schema definition
const deliveryPartnerSchema = new Schema<IDeliveryPartner>(
  {
    user: {
      type: String,
      required: [true, "Delivery partner user is required"],
      unique: true,
    },
    status: {
      type: String,
      required: true,
      enum: ["available", "busy", "offline", "on-trip"],
      default: "offline",
    },
    currentOrder: {
      type: String,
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
    maxDeliveryDistance: {
      type: Number,
      required: true,
      min: [0, "Max delivery distance cannot be negative"],
      default: 5,
    },
    averageRating: {
      type: Number,
      min: [0, "Rating must be at least 0"],
      max: [5, "Rating cannot exceed 5"],
      default: 0,
    },
    totalDeliveries: {
      type: Number,
      default: 0,
    },
    earnings: {
      type: Number,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

// Index for geospatial queries
deliveryPartnerSchema.index({ location: "2d" });
deliveryPartnerSchema.index({ user: 1 }, { unique: true });

// Static method to find available partners nearby
deliveryPartnerSchema.statics.findAvailableNearby = function (
  longitude: number,
  latitude: number,
  maxDistance: number
) {
  return this.aggregate([
    {
      $geoNear: {
        near: { type: "Point", coordinates: [longitude, latitude] },
        distanceField: "dist.calculated",
        maxDistance: maxDistance * 1000,
        spherical: true,
      },
    },
    { $match: { status: "available", isActive: true } },
  ]);
};

// Static method to find partner by user ID
deliveryPartnerSchema.statics.findByUser = function (userId: string) {
  return this.findOne({ user: userId });
};

const DeliveryPartner = models.DeliveryPartner ||
  model<IDeliveryPartner>("DeliveryPartner", deliveryPartnerSchema);

export default DeliveryPartner;
export type { IDeliveryPartner };