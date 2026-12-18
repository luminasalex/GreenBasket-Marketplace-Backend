import { Request, Response, NextFunction } from "express";
import dashboardService from "../services/dashboardService";

/** Dashboard controller class */
export class DashboardController {
  /** GET /api/dashboard/store/:storeId */
  getStoreDashboard = async (req: Request, res: Response, next: NextFunction) => {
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

      const { storeId } = req.params;
      const { period } = req.query;

      const dashboard = await dashboardService.getStoreDashboard({
        storeId,
        period: period as string,
      });

      res.status(200).json({
        success: true,
        data: dashboard,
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

  /** GET /api/dashboard/user/:userId */
  getUserDashboard = async (req: Request, res: Response, next: NextFunction) => {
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

      const { userId } = req.params;
      const { period } = req.query;

      const dashboard = await dashboardService.getUserDashboard({
        userId,
        period: period as string,
      });

      res.status(200).json({
        success: true,
        data: dashboard,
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

  /** GET /api/dashboard/platform */
  getPlatformDashboard = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { period } = req.query;

      const dashboard = await dashboardService.getPlatformDashboard({
        period: period as string,
      });

      res.status(200).json({
        success: true,
        data: dashboard,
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

export default new DashboardController();