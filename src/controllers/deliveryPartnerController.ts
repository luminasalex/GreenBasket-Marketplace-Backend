import { Request, Response, NextFunction } from "express";
import deliveryPartnerService from "../services/deliveryPartnerService";

/** Delivery partner controller class */
export class DeliveryPartnerController {
  /** GET /api/delivery-partners/me */
  getMe = async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: {
            code: "ERR_AUTH_TOKEN_REQUIRED",
            message: "Authentication token is required",
          },
        });
      }

      const partner = await deliveryPartnerService.getByUser(req.user._id);

      if (!partner) {
        return res.status(404).json({
          success: false,
          error: {
            code: "ERR_NOT_FOUND_DELIVERY_PARTNER",
            message: "Delivery partner profile not found",
          },
        });
      }

      res.status(200).json({
        success: true,
        data: {
          deliveryPartner: {
            id: partner._id,
            status: partner.status,
            currentOrder: partner.currentOrder,
            location: partner.location,
            maxDeliveryDistance: partner.maxDeliveryDistance,
            averageRating: partner.averageRating,
            totalDeliveries: partner.totalDeliveries,
            earnings: partner.earnings,
          },
        },
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: {
          code: "ERR_SYSTEM_DB_ERROR",
          message: error.message,
        },
      });
    }
  };

  /** PUT /api/delivery-partners/me/status */
  updateStatus = async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: {
            code: "ERR_AUTH_TOKEN_REQUIRED",
            message: "Authentication token is required",
          },
        });
      }

      const { status } = req.body;

      if (!status || !["available", "busy", "offline", "on-trip"].includes(status)) {
        return res.status(400).json({
          success: false,
          error: {
            code: "ERR_VALIDATION_FAILED",
            message: "Invalid status value",
          },
        });
      }

      const partner = await deliveryPartnerService.updateStatus(
        req.user._id,
        status
      );

      if (!partner) {
        return res.status(404).json({
          success: false,
          error: {
            code: "ERR_NOT_FOUND_DELIVERY_PARTNER",
            message: "Delivery partner profile not found",
          },
        });
      }

      res.status(200).json({
        success: true,
        data: {
          deliveryPartner: {
            id: partner._id,
            status: partner.status,
          },
        },
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: {
          code: "ERR_SYSTEM_DB_ERROR",
          message: error.message,
        },
      });
    }
  };

  /** GET /api/delivery-partners/nearby */
  getNearby = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { longitude, latitude } = req.query;
      const maxDistanceParam = req.query.maxDistance;

      if (typeof longitude !== "string" || typeof latitude !== "string") {
        return res.status(400).json({
          success: false,
          error: {
            code: "ERR_VALIDATION_FAILED",
            message: "Longitude and latitude are required",
          },
        });
      }

      const maxDistance = typeof maxDistanceParam === "string" ? Number(maxDistanceParam) : 5;

      const partners = await deliveryPartnerService.findAvailableNearby(
        Number(longitude),
        Number(latitude),
        maxDistance
      );

      res.status(200).json({
        success: true,
        data: {
          partners,
        },
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: {
          code: "ERR_SYSTEM_DB_ERROR",
          message: error.message,
        },
      });
    }
  };

  /** PUT /api/delivery-partners/me/assign-order */
  assignOrder = async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: {
            code: "ERR_AUTH_TOKEN_REQUIRED",
            message: "Authentication token is required",
          },
        });
      }

      const { orderId } = req.body;

      if (!orderId) {
        return res.status(400).json({
          success: false,
          error: {
            code: "ERR_VALIDATION_FAILED",
            message: "Order ID is required",
          },
        });
      }

      const partner = await deliveryPartnerService.assignOrder(
        req.user._id,
        orderId
      );

      if (!partner) {
        return res.status(404).json({
          success: false,
          error: {
            code: "ERR_NOT_FOUND_DELIVERY_PARTNER",
            message: "Delivery partner profile not found",
          },
        });
      }

      res.status(200).json({
        success: true,
        data: {
          deliveryPartner: {
            id: partner._id,
            status: partner.status,
            currentOrder: partner.currentOrder,
          },
        },
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: {
          code: "ERR_SYSTEM_DB_ERROR",
          message: error.message,
        },
      });
    }
  };

  /** PUT /api/delivery-partners/me/release-order */
  releaseOrder = async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: {
            code: "ERR_AUTH_TOKEN_REQUIRED",
            message: "Authentication token is required",
          },
        });
      }

      const partner = await deliveryPartnerService.releaseOrder(req.user._id);

      if (!partner) {
        return res.status(404).json({
          success: false,
          error: {
            code: "ERR_NOT_FOUND_DELIVERY_PARTNER",
            message: "Delivery partner profile not found",
          },
        });
      }

      res.status(200).json({
        success: true,
        data: {
          deliveryPartner: {
            id: partner._id,
            status: partner.status,
          },
        },
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: {
          code: "ERR_SYSTEM_DB_ERROR",
          message: error.message,
        },
      });
    }
  };
}

export default new DeliveryPartnerController();