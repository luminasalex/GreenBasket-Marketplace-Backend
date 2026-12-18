import { Request, Response, NextFunction } from "express";
import productService from "../services/productService";
import { z } from "zod";
import Store from "../models/Store";
import { toObjectId } from "../utils/mongo";

/** Validation schemas for controller middleware */
const getProductsSchema = z.object({
  page: z.number().optional(),
  limit: z.number().optional(),
  storeId: z.string().optional(),
  category: z.string().optional(),
  search: z.string().optional(),
  minPrice: z.number().optional(),
  maxPrice: z.number().optional(),
  rating: z.number().optional(),
  inStockOnly: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  sortBy: z.string().optional(),
});

const createProductSchema = z.object({
  name: z.string().min(1, "Product name is required"),
  slug: z.string().min(1, "Product slug is required"),
  store: z.string().refine((val) => val.length > 0, "Store ID is required"),
  category: z.string().min(1, "Category is required"),
  price: z.number().min(0, "Price must be at least 0"),
  compareAtPrice: z.number().optional(),
  sku: z.string().min(1, "SKU is required"),
  tags: z.array(z.string()).default([]),
  images: z.array(z.string().url("Each image must be a valid URL")).min(1, "At least one image is required"),
  stock: z.number().min(0).default(5),
  lowStockThreshold: z.number().min(0).default(5),
  isActive: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  weight: z.number().optional(),
  dimensions: z
    .object({
      length: z.number().min(0),
      width: z.number().min(0),
      height: z.number().min(0),
    })
    .optional(),
  allergens: z
    .array(z.enum(["nuts", "dairy", "gluten", "soy", "shellfish", "egg"]))
    .optional(),
  nutrition: z
    .object({
      calories: z.number().default(0),
      protein: z.number().default(0),
      carbs: z.number().default(0),
      fat: z.number().default(0),
    })
    .optional(),
});

/** Product controller class */
export class ProductController {
  /** GET ALL: GET /api/products */
  getAll = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = getProductsSchema.safeParse(req.query);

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

      const products = await productService.getAll(result.data);

      res.status(200).json({
        success: true,
        data: {
          products: products.products,
          pagination: {
            currentPage: products.pagination.currentPage,
            totalPages: products.pagination.totalPages,
            totalItems: products.pagination.totalItems,
            itemsPerPage: products.pagination.itemsPerPage,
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

  /** GET BY ID: GET /api/products/:id */
  getById = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const product = await productService.getById(req.params.id);

      if (!product) {
        return res.status(404).json({
          success: false,
          error: {
            code: "ERR_NOT_FOUND_PRODUCT",
            message: "Product not found",
          },
        });
      }

      res.status(200).json({
        success: true,
        data: {
          product,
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

  /** CREATE: POST /api/stores/:storeId/products */
  create = async (req: Request, res: Response, next: NextFunction) => {
    try {
      // Verify store exists
      const store = await Store.findOne({ _id: toObjectId(req.params.storeId) });
      if (!store) {
        return res.status(404).json({
          success: false,
          error: {
            code: "ERR_NOT_FOUND_STORE",
            message: "Store not found",
          },
        });
      }

      // Validate and create product
      const result = createProductSchema.safeParse({
        ...req.body,
        store: req.params.storeId,
      });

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

      const product = await productService.create(req.params.storeId, result.data);

      res.status(201).json({
        success: true,
        data: {
          product,
        },
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        error: {
          code: error.message || "ERR_PRODUCT_CREATION_FAILED",
          message: error.message,
        },
      });
    }
  };

  /** UPDATE: PUT /api/products/:id */
  update = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const product = await productService.update(req.params.id, req.body);

      if (!product) {
        return res.status(404).json({
          success: false,
          error: {
            code: "ERR_NOT_FOUND_PRODUCT",
            message: "Product not found",
          },
        });
      }

      res.status(200).json({
        success: true,
        data: {
          product,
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

  /** TOGGLE ACTIVE: PATCH /api/products/:id/toggle-active */
  toggleActive = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const product = await productService.toggleActive(req.params.id);

      if (!product) {
        return res.status(404).json({
          success: false,
          error: {
            code: "ERR_NOT_FOUND_PRODUCT",
            message: "Product not found",
          },
        });
      }

      res.status(200).json({
        success: true,
        data: {
          product: {
            id: product._id,
            isActive: product.isActive,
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

  /** GET FEATURED: GET /api/products/featured */
  getFeatured = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const products = await productService.getFeatured();

      res.status(200).json({
        success: true,
        data: {
          products,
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

  /** GET BY STORE: GET /api/stores/:storeId/products */
  getByStore = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await productService.getByStore(
        req.params.storeId,
        {
          page: req.query.page ? Number(req.query.page) : 1,
          limit: req.query.limit ? Number(req.query.limit) : 10,
          category: req.query.category as string,
          minPrice: req.query.minPrice ? Number(req.query.minPrice) : undefined,
          maxPrice: req.query.maxPrice ? Number(req.query.maxPrice) : undefined,
          inStockOnly: req.query.inStockOnly === "true",
        }
      );

      res.status(200).json({
        success: true,
        data: {
          products: result.products,
          pagination: {
            currentPage: result.pagination.currentPage,
            totalPages: result.pagination.totalPages,
            totalItems: result.pagination.totalItems,
            itemsPerPage: result.pagination.itemsPerPage,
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

  /** GET LOW STOCK: GET /api/products/low-stock */
  getLowStock = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const products = await productService.getLowStock();

      res.status(200).json({
        success: true,
        data: {
          products,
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

  /** INCREMENT SALES: POST /api/products/:id/increment-sales */
  incrementSales = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const product = await productService.incrementSales(req.params.id);

      if (!product) {
        return res.status(404).json({
          success: false,
          error: {
            code: "ERR_NOT_FOUND_PRODUCT",
            message: "Product not found",
          },
        });
      }

      res.status(200).json({
        success: true,
        data: {
          product: {
            id: product._id,
            salesCount: product.salesCount,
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

export default new ProductController();