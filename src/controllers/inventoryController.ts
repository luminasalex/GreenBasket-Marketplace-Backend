import { Request, Response, NextFunction } from "express";
import inventoryService from "../services/inventoryService";

/** Inventory controller class */
export class InventoryController {
  /** CHECK STOCK: POST /api/inventory/check */
  checkStock = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { productId, quantity } = req.body;

      if (!productId || !quantity) {
        return res.status(400).json({
          success: false,
          error: {
            code: "ERR_VALIDATION_FAILED",
            message: "Product ID and quantity are required",
          },
        });
      }

      const result = await inventoryService.checkStock(productId, quantity);

      res.status(200).json({
        success: true,
        data: {
          hasSufficientStock: result.hasSufficientStock,
          currentStock: result.currentStock,
          lowStock: result.lowStock,
        },
      });
    } catch (error: any) {
      res.status(404).json({
        success: false,
        error: {
          code: error.message === "Product not found"
            ? "ERR_NOT_FOUND_PRODUCT"
            : "ERR_SYSTEM_DB_ERROR",
          message: error.message,
        },
      });
    }
  };

  /** DECREMENT STOCK: POST /api/inventory/decrement */
  decrementStock = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { productId, quantity } = req.body;

      if (!productId || !quantity) {
        return res.status(400).json({
          success: false,
          error: {
            code: "ERR_VALIDATION_FAILED",
            message: "Product ID and quantity are required",
          },
        });
      }

      const result = await inventoryService.decrementStock(productId, quantity);

      res.status(200).json({
        success: result.success,
        data: {
          newStock: result.newStock,
          message: result.message,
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

  /** INCREMENT STOCK: POST /api/inventory/increment (for returns) */
  incrementStock = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { productId, quantity } = req.body;

      if (!productId || !quantity) {
        return res.status(400).json({
          success: false,
          error: {
            code: "ERR_VALIDATION_FAILED",
            message: "Product ID and quantity are required",
          },
        });
      }

      const result = await inventoryService.incrementStock(productId, quantity);

      res.status(200).json({
        success: result.success,
        data: {
          newStock: result.newStock,
          message: result.message,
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

  /** GET LOW STOCK PRODUCTS: GET /api/inventory/low-stock */
  getLowStockProducts = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const products = await inventoryService.getLowStockProducts();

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

  /** GET STORE INVENTORY SUMMARY: GET /api/inventory/store/:storeId */
  getStoreInventorySummary = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const summary = await inventoryService.getStoreInventorySummary(
        req.params.storeId
      );

      res.status(200).json({
        success: true,
        data: {
          summary,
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

export default new InventoryController();