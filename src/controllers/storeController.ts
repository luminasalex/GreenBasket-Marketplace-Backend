import { Request, Response, NextFunction } from "express";
import storeService from "../services/storeService";
import { z } from "zod";

/** Validation schemas for controller middleware */
const createStoreSchema = z.object({
  name: z.string().min(1, "Store name is required"),
  description: z.string().optional(),
  category: z.enum(["grocery", "fresh-food", "bakery", "dairy", "organic", "other"]),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  image: z.string().url("Image must be a valid URL").optional(),
  coverImage: z.string().url("Cover image must be a valid URL").optional(),
});

/** Store controller class */
export class StoreController {
  /** CREATE: POST /api/stores */
  create = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = createStoreSchema.safeParse(req.body);

      if (!result.success) {
        return res.status(400).json({
          success: false,
          error: {
            code: "ERR_VALIDATION_FAILED",
            message: "Invalid input data",
            details: result.error.format(),
          },
        });
      }

      const ownerId = req.user?._id;
      if (!ownerId) {
        return res.status(401).json({
          success: false,
          error: { code: "ERR_AUTH_NOT_AUTHENTICATED", message: "User not authenticated" },
        });
      }

      const {
        name,
        description,
        category,
        latitude,
        longitude,
        image,
        coverImage,
      } = result.data;

      // Store owner is set from authenticated user
      const store = await storeService.create(
        ownerId,
        name,
        description,
        category,
        latitude,
        longitude,
        image,
        coverImage
      );

      res.status(201).json({
        success: true,
        data: {
          store: {
            id: store._id,
            name: store.name,
            description: store.description,
            category: store.category,
            deliveryFee: store.deliveryFee,
            minimumOrder: store.minimumOrder,
            isActive: store.isActive,
            rating: store.rating,
            totalReviews: store.totalReviews,
            isDeliveryAvailable: store.isDeliveryAvailable,
            workingHours: store.workingHours,
            image: store.image,
            coverImage: store.coverImage,
          },
        },
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        error: {
          code: error.message || "ERR_STORE_CREATION_FAILED",
          message: error.message,
        },
      });
    }
  };

  /** GET ALL: GET /api/stores */
  getAll = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { page, limit, category, search, isActive } = req.query;

      const stores = await storeService.getAll({
        page: page ? Number(page) : undefined,
        limit: limit ? Number(limit) : undefined,
        category: category as string,
        search: search as string,
        isActive: isActive === "true",
      });

      res.status(200).json({
        success: true,
        data: {
          stores: stores.stores,
          pagination: {
            currentPage: stores.pagination.currentPage,
            totalPages: stores.pagination.totalPages,
            totalItems: stores.pagination.totalItems,
            itemsPerPage: stores.pagination.itemsPerPage,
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

  /** GET BY ID: GET /api/stores/:id */
  getById = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const store = await storeService.getById(req.params.id);

      if (!store) {
        return res.status(404).json({
          success: false,
          error: {
            code: "ERR_NOT_FOUND_STORE",
            message: "Store not found",
          },
        });
      }

      res.status(200).json({
        success: true,
        data: {
          store: {
            id: store._id,
            name: store.name,
            description: store.description,
            category: store.category,
            owner: store.owner,
            deliveryFee: store.deliveryFee,
            minimumOrder: store.minimumOrder,
            isActive: store.isActive,
            rating: store.rating,
            totalReviews: store.totalReviews,
            isDeliveryAvailable: store.isDeliveryAvailable,
            workingHours: store.workingHours,
            image: store.image,
            coverImage: store.coverImage,
            location: store.location,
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

  /** UPDATE: PUT /api/stores/:id */
  update = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const store = await storeService.update(req.params.id, req.body);

      if (!store) {
        return res.status(404).json({
          success: false,
          error: {
            code: "ERR_NOT_FOUND_STORE",
            message: "Store not found",
          },
        });
      }

      res.status(200).json({
        success: true,
        data: {
          store: {
            id: store._id,
            name: store.name,
            description: store.description,
            category: store.category,
            deliveryFee: store.deliveryFee,
            minimumOrder: store.minimumOrder,
            isActive: store.isActive,
            rating: store.rating,
            totalReviews: store.totalReviews,
          },
        },
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        error: {
          code: "ERR_VALIDATION_FAILED",
          message: error.message,
        },
      });
    }
  };

  /** DELETE: DELETE /api/stores/:id (admin only) */
  delete = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const deleted = await storeService.delete(req.params.id);

      if (!deleted) {
        return res.status(404).json({
          success: false,
          error: {
            code: "ERR_NOT_FOUND_STORE",
            message: "Store not found",
          },
        });
      }

      res.status(200).json({
        success: true,
        data: {
          message: "Store deleted successfully",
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

  /** FIND BY CATEGORY: GET /api/stores/category/:category */
  getByCategory = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const stores = await storeService.findByCategory(req.params.category);

      res.status(200).json({
        success: true,
        data: {
          stores,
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

  /** NEARBY: GET /api/stores/nearby */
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

      const stores = await storeService.findNearby(
        Number(longitude),
        Number(latitude),
        maxDistance
      );

      res.status(200).json({
        success: true,
        data: {
          stores,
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

  /** TOGGLE ACTIVE: PATCH /api/stores/:id/toggle-active */
  toggleActive = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const store = await storeService.toggleActive(req.params.id);

      if (!store) {
        return res.status(404).json({
          success: false,
          error: {
            code: "ERR_NOT_FOUND_STORE",
            message: "Store not found",
          },
        });
      }

      res.status(200).json({
        success: true,
        data: {
          store: {
            id: store._id,
            name: store.name,
            isActive: store.isActive,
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

export default new StoreController();