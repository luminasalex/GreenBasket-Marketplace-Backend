import DeliveryPartner from "../models/DeliveryPartner";
import User from "../models/User";
import { z } from "zod";
import { toObjectId, withTimestamps } from "../utils/mongo";

/** Delivery partner service class */
class DeliveryPartnerService {
  /** Create or update delivery partner profile */
  async createOrUpdate(
    userId: string,
    status: "available" | "busy" | "offline" | "on-trip",
    longitude?: number,
    latitude?: number
  ): Promise<{
    deliveryPartner: any;
    wasCreated: boolean;
  }> {
    // Check if partner profile exists
    let partner = await DeliveryPartner.findOne({ user: userId });

    if (partner) {
      // Update existing
      partner.status = status;
      if (longitude && latitude) {
        partner.location = {
          type: "Point",
          coordinates: [longitude, latitude],
        };
      }
      const result = await DeliveryPartner.findOneAndUpdate(
        { _id: partner._id },
        { $set: { status, ...(longitude !== undefined && latitude !== undefined ? { location: { type: "Point", coordinates: [longitude, latitude] } } : {}), updatedAt: new Date() } },
        { returnDocument: "after" }
      );
      return { deliveryPartner: result, wasCreated: false };
    } else {
      // Create new
      const partnerData = withTimestamps({
        user: userId,
        status,
        ...(longitude && latitude && {
          location: {
            type: "Point",
            coordinates: [longitude, latitude],
          },
        }),
        isActive: true,
        maxDeliveryDistance: 5,
        averageRating: 0,
        totalDeliveries: 0,
        earnings: 0,
      });
      const { insertedId } = await DeliveryPartner.insertOne(partnerData);
      partner = { ...partnerData, _id: insertedId };
      return { deliveryPartner: partner, wasCreated: true };
    }
  }

  /** Get partner by user ID */
  async getByUser(userId: string) {
    return DeliveryPartner.findOne({ user: userId });
  }

  /** Find available partners nearby */
  async findAvailableNearby(
    longitude: number,
    latitude: number,
    maxDistance: number
  ) {
    return DeliveryPartner.aggregate([
      {
        $geoNear: {
          near: { type: "Point", coordinates: [longitude, latitude] },
          distanceField: "dist.calculated",
          maxDistance: maxDistance * 1000,
          spherical: true,
        },
      },
      { $match: { status: "available", isActive: true } },
    ]).toArray();
  }

  /** Update partner status */
  async updateStatus(userId: string, status: "available" | "busy" | "offline" | "on-trip") {
    const partner = await DeliveryPartner.findOne({ user: userId });
    if (partner) {
      return DeliveryPartner.findOneAndUpdate(
        { _id: partner._id },
        { $set: { status, updatedAt: new Date() } },
        { returnDocument: "after" }
      );
    }
    return null;
  }

  /** Assign order to partner */
  async assignOrder(partnerId: string, orderId: string) {
    const partner = await DeliveryPartner.findOne({ _id: toObjectId(partnerId) });
    if (partner) {
      return DeliveryPartner.findOneAndUpdate(
        { _id: partner._id },
        { $set: { currentOrder: orderId, status: "on-trip", updatedAt: new Date() } },
        { returnDocument: "after" }
      );
    }
    return null;
  }

  /** Release order assignment */
  async releaseOrder(partnerId: string) {
    const partner = await DeliveryPartner.findOne({ _id: toObjectId(partnerId) });
    if (partner) {
      return DeliveryPartner.findOneAndUpdate(
        { _id: partner._id },
        { $set: { currentOrder: null, status: "available", updatedAt: new Date() } },
        { returnDocument: "after" }
      );
    }
    return null;
  }

  /** Get partner earnings summary */
  async getEarningsSummary(userId: string) {
    const partner = await DeliveryPartner.findOne({ user: userId });
    if (!partner) return { totalDeliveries: 0, totalEarnings: 0 };

    return {
      totalDeliveries: partner.totalDeliveries,
      totalEarnings: partner.earnings,
    };
  }
}

export default new DeliveryPartnerService();