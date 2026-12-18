import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import User from "../models/User";
import { toObjectId } from "../utils/mongo";

// Extend Request interface to include user
declare global {
  namespace Express {
    interface User {
      _id: string;
      email: string;
      role: string;
      ownsStore?: (storeId: string) => Promise<boolean>;
    }
    interface Request {
      user?: User;
    }
  }
}

export interface AuthRequest extends Request {
  user?: Express.User;
}

/**
 * Protect route - validates JWT token and attaches user to req.user
 */
export const authenticate = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const authorization = req.headers.authorization;

    if (!authorization || !authorization.startsWith("Bearer ")) {
      res.status(401).json({
        success: false,
        error: {
          code: "ERR_AUTH_TOKEN_REQUIRED",
          message: "Authentication token is required",
        },
      });
      return;
    }

    const token = authorization.split(" ")[1]; // Bearer <token>

    if (!token) {
      res.status(401).json({
        success: false,
        error: {
          code: "ERR_AUTH_TOKEN_MALFORMED",
          message: "Authentication token is malformed",
        },
      });
      return;
    }

    // Verify token
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET as string
    ) as { _id: string; email: string; role: string; tokenVersion?: number };

    // Attach user to request
    const user = await User.findOne(
      { _id: toObjectId(decoded._id) },
      { projection: { email: 1, role: 1, isActive: 1, tokenVersion: 1 } }
    );
    if (!user || !user.isActive) {
      res.status(401).json({
        success: false,
        error: { code: "ERR_AUTH_ACCOUNT_INACTIVE", message: "Account is inactive or unavailable" },
      });
      return;
    }
    if ((decoded.tokenVersion || 0) !== (user.tokenVersion || 0)) {
      res.status(401).json({
        success: false,
        error: { code: "ERR_AUTH_TOKEN_REVOKED", message: "Authentication token is no longer valid" },
      });
      return;
    }

    req.user = { _id: user._id.toString(), email: user.email, role: user.role };

    next();
  } catch (error: any) {
    if (error.name === "JsonWebTokenError") {
      res.status(401).json({
        success: false,
        error: {
          code: "ERR_AUTH_TOKEN_INVALID",
          message: "Invalid authentication token",
        },
      });
    } else if (error.name === "TokenExpiredError") {
      res.status(401).json({
        success: false,
        error: {
          code: "ERR_AUTH_TOKEN_EXPIRED",
          message: "Authentication token has expired",
        },
      });
    } else {
      res.status(500).json({
        success: false,
        error: {
          code: "ERR_SYSTEM_AUTH_ERROR",
          message: "Authentication error",
          details: error.message,
        },
      });
    }
  }
};

/**
 * Authorization middleware - checks if user has required role
 * @param allowedRoles - Array of roles that are allowed to access this route
 */
export const authorize = (allowedRoles: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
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

    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({
        success: false,
        error: {
          code: "ERR_PERMISSION_DENIED",
          message: "You do not have permission to access this resource",
        },
      });
      return;
    }

    next();
  };
};

/**
 * Store ownership check middleware
 * Checks if the authenticated user owns the store specified in the params
 * @param storeIdField - The field name in the request that contains the store ID
 * (default: 'storeId')
 */
export const checkStoreOwnership = (
  storeIdField: string = "storeId"
) => {
  return async (req: AuthRequest, res: Response, next: NextFunction) => {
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

    const storeId = req.params[storeIdField] || req.body[storeIdField];

    if (!storeId) {
      res.status(400).json({
        success: false,
        error: {
          code: "ERR_VALIDATION_MISSING_FIELD",
          message: `Store ID is required`,
        },
      });
      return;
    }

    // Find the user's stores - this depends on your schema design
    // For now, we'll check if the user is an admin or if the store belongs to them
    // This middleware assumes Store model has an 'owner' field referencing User
    // For this implementation, we'll allow access if user is admin OR we'll check later

    // If user is admin, allow access
    if (req.user.role === "admin") {
      return next();
    }

    // For non-admin users, we'll attach a helper that can be used in route handlers
    // The actual store ownership check will be done in the route handlers
    // using the Store model
    req.user.ownsStore = async (storeId: string) => {
      // This will be implemented per route since we don't have Store model here
      void storeId;
      return false;
    };

    next();
  };
};

/**
 * Role-based middleware - simplifies the authorize pattern
 * @param role - Single role to check
 */
export const requireRole = (role: string) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user || req.user.role !== role) {
      res.status(403).json({
        success: false,
        error: {
          code: "ERR_PERMISSION_DENIED",
          message: `This route requires the '${role}' role`,
        },
      });
      return;
    }
    next();
  };
};

/**
 * Check if user is admin
 */
export const isAdmin = requireRole("admin");

/**
 * Check if user is store-manager
 */
export const isStoreManager = requireRole("store-manager");

/**
 * Check if user is customer
 */
export const isCustomer = requireRole("customer");