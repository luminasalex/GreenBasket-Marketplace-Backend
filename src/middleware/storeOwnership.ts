import { Request, Response, NextFunction } from "express";
import Store from "../models/Store";
import { toObjectId } from "../utils/mongo";
import { Request as ExpressRequest } from "express";

export interface AuthRequest extends ExpressRequest {
  user?: {
    _id: string;
    email: string;
    role: string;
  };
  store?: {
    id: string;
    name: string;
    description?: string;
    category: string;
    deliveryFee: number;
    minimumOrder: number;
    rating: number;
    totalReviews: number;
    isActive: boolean;
    isDeliveryAvailable: boolean;
    workingHours: string;
    image?: string;
    coverImage?: string;
    location: { type: "Point"; coordinates: [number, number] };
  };
}

/**
 * Store ownership check middleware
 * Checks if the authenticated user owns the store specified in the params
 */
export const checkStoreOwnership = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        error: {
          code: "ERR_AUTH_NOT_AUTHENTICATED",
          message: "User not authenticated",
        },
      });
      return;
    }

    const storeId = req.params.storeId || req.body.storeId;

    if (!storeId) {
      res.status(400).json({
        success: false,
        error: {
          code: "ERR_VALIDATION_MISSING_FIELD",
          message: "Store ID is required",
        },
      });
      return;
    }

    // Find the store
    const store = await Store.findOne({ _id: toObjectId(storeId) });

    if (!store) {
      res.status(404).json({
        success: false,
        error: {
          code: "ERR_NOT_FOUND_STORE",
          message: "Store not found",
        },
      });
      return;
    }

    // Check if user is admin - admins have access to all stores
    if (req.user.role === "admin") {
      return next();
    }

    // Check if the store owner matches the authenticated user
    // The store schema has an 'owner' field referencing User
    if (store.owner.toString() !== req.user._id) {
      res.status(403).json({
        success: false,
        error: {
          code: "ERR_PERMISSION_DENIED",
          message: "You do not own this store. Only the store owner can perform this action.",
        },
      });
      return;
    }

    next();
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: {
        code: "ERR_SYSTEM_DB_ERROR",
        message: "Failed to verify store ownership",
        details: error.message,
      },
    });
  }
};

/**
 * Check if user is store admin or higher
 * Allows access to store-specific routes for store managers and admins
 */
export const checkStoreAccess = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        error: {
          code: "ERR_AUTH_NOT_AUTHENTICATED",
          message: "User not authenticated",
        },
      });
      return;
    }

    const storeId = req.params.storeId || req.body.storeId;

    if (!storeId) {
      // If no store ID specified, just check role
      if (req.user.role === "admin" || req.user.role === "store-manager") {
        return next();
      }
      res.status(403).json({
        success: false,
        error: {
          code: "ERR_PERMISSION_DENIED",
          message: "Access to store resources requires authentication",
        },
      });
      return;
    }

    // Find the store
    const store = await Store.findOne({ _id: toObjectId(storeId) });

    if (!store) {
      res.status(404).json({
        success: false,
        error: {
          code: "ERR_NOT_FOUND_STORE",
          message: "Store not found",
        },
      });
      return;
    }

    // Allow if user is admin
    if (req.user.role === "admin") {
      return next();
    }

    // Allow if user is store-manager and is the owner of this store
    if (
      req.user.role === "store-manager" &&
      store.owner.toString() === req.user._id
    ) {
      return next();
    }

    // Allow if user is store-manager of any store (they might manage multiple)
    // This would require a different check - for now, check ownership
    if (req.user.role === "store-manager") {
      // Check if user owns this store
      const isOwner = store.owner.toString() === req.user._id;
      if (isOwner) {
        return next();
      }
      res.status(403).json({
        success: false,
        error: {
          code: "ERR_PERMISSION_DENIED",
          message: "You are not the owner of this store. Store managers can only access their own store's resources.",
        },
      });
      return;
    }

    // For customers, deny access to store management routes
    if (req.user.role === "customer") {
      res.status(403).json({
        success: false,
        error: {
          code: "ERR_PERMISSION_DENIED",
          message: "Customers cannot access store management routes",
        },
      });
      return;
    }

    next();
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: {
        code: "ERR_SYSTEM_DB_ERROR",
        message: "Failed to verify store access",
        details: error.message,
      },
    });
  }
};

/**
 * Middleware to attach store info to request for authorized users
 */
export const attachStoreInfo = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      return next();
    }

    const storeId = req.params.storeId || req.body.storeId;

    if (!storeId) {
      return next();
    }

    const store = await Store.findOne(
      { _id: toObjectId(storeId) },
      {
        projection: {
          name: 1, description: 1, category: 1, deliveryFee: 1,
          minimumOrder: 1, rating: 1, isActive: 1, workingHours: 1,
          image: 1, coverImage: 1, location: 1, totalReviews: 1,
          isDeliveryAvailable: 1,
        },
      }
    );

    if (store) {
      req.store = {
        id: store._id.toString(),
        name: store.name,
        description: store.description,
        category: store.category,
        deliveryFee: store.deliveryFee,
        minimumOrder: store.minimumOrder,
        rating: store.rating,
        totalReviews: store.totalReviews,
        isActive: store.isActive,
        isDeliveryAvailable: store.isDeliveryAvailable,
        workingHours: store.workingHours,
        image: store.image,
        coverImage: store.coverImage,
        location: store.location,
      };
    }

    next();
  } catch (error: any) {
    next(error);
  }
};

/**
 * Validate that a store-manager cannot assign themselves admin role
 * This prevents privilege escalation
 */
export const validateRoleAssignment = (req: AuthRequest, res: Response, next: NextFunction) => {
  // Only admins can assign roles
  if (!req.user || req.user.role !== "admin") {
    res.status(403).json({
      success: false,
      error: {
        code: "ERR_PERMISSION_DENIED",
        message: "Only administrators can assign user roles",
      },
    });
    return;
  }
  next();
};

/**
 * Check if attempting to assign admin role to non-admin user (prevent privilege escalation)
 */
export const checkAdminAssignment = (req: AuthRequest, res: Response, next: NextFunction) => {
  const { role } = req.body;

  if (role === "admin" && (!req.user || req.user.role !== "admin")) {
    res.status(403).json({
      success: false,
      error: {
        code: "ERR_PRIVILEGE_ESCALATION",
        message: "Cannot assign admin role. Only existing admins can have admin role.",
      },
    });
    return;
  }

  next();
};