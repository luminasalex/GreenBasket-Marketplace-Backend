import DeliveryPartner from "../models/DeliveryPartner";
import User from "../models/User";
import { z } from "zod";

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
    let partner = await DeliveryPartner.findByUser(userId);

    if (partner) {
      // Update existing
      partner.status = status;
      if (longitude && latitude) {
        partner.location = {
          type: "Point",
          coordinates: [longitude, latitude],
        };
      }
      await partner.save();
      return { deliveryPartner: partner, wasCreated: false };
    } else {
      // Create new
      partner = new DeliveryPartner({
        user: userId,
        status,
        ...(longitude && latitude && {
          location: {
            type: "Point",
            coordinates: [longitude, latitude],
          },
        }),
      });
      await partner.save();
      return { deliveryPartner: partner, wasCreated: true };
    }
  }

  /** Get partner by user ID */
  async getByUser(userId: string) {
    return DeliveryPartner.findByUser(userId);
  }

  /** Find available partners nearby */
  async findAvailableNearby(
    longitude: number,
    latitude: number,
    maxDistance: number
  ) {
    return DeliveryPartner.findAvailableNearby(longitude, latitude, maxDistance);
  }

  /** Update partner status */
  async updateStatus(userId: string, status: "available" | "busy" | "offline" | "on-trip") {
    const partner = await DeliveryPartner.findByUser(userId);
    if (partner) {
      partner.status = status;
      await partner.save();
      return partner;
    }
    return null;
  }

  /** Assign order to partner */
  async assignOrder(partnerId: string, orderId: string) {
    const partner = await DeliveryPartner.findById(partnerId);
    if (partner) {
      partner.currentOrder = orderId;
      partner.status = "on-trip";
      await partner.save();
      return partner;
    }
    return null;
  }

  /** Release order assignment */
  async releaseOrder(partnerId: string) {
    const partner = await DeliveryPartner.findById(partnerId);
    if (partner) {
      partner.currentOrder = null;
      partner.status = "available";
      await partner.save();
      return partner;
    }
    return null;
  }

  /** Get partner earnings summary */
  async getEarningsSummary(userId: string) {
    const partner = await DeliveryPartner.findByUser(userId);
    if (!partner) return { totalDeliveries: 0, totalEarnings: 0 };

    return {
      totalDeliveries: partner.totalDeliveries,
      totalEarnings: partner.earnings,
    };
  }
}

export default new DeliveryPartnerService();