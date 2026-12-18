import { Request, Response, NextFunction } from "express";
import paymentService from "../services/paymentService";

/** Payment controller class */
export class PaymentController {
  /** POST /api/payments/sslcommerz/initiate */
  initialize = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { orderId, amount, currency, paymentMethod } = req.body;

      if (!orderId || !amount) {
        return res.status(400).json({
          success: false,
          error: {
            code: "ERR_VALIDATION_FAILED",
            message: "Order ID and amount are required",
          },
        });
      }

      const result = await paymentService.initializePayment(
        orderId,
        amount,
        currency || "BDT",
        paymentMethod || "sslcommerz"
      );

      res.status(200).json({
        success: true,
        data: {
          paymentId: result.paymentId,
          transactionId: result.transactionId,
          gatewayUrl: result.gatewayUrl,
          status: result.status,
          paymentData: result.paymentData,
        },
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        error: {
          code: error.message || "ERR_PAYMENT_INIT_FAILED",
          message: error.message,
        },
      });
    }
  };

  /** POST /api/payments/sslcommerz/callback */
  callback = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await paymentService.processCallback(req.body);

      res.status(200).json({
        success: result.success,
        data: {
          message: result.message,
          order: result.order
            ? {
                id: result.order._id,
                status: result.order.status,
                paymentStatus: result.order.paymentStatus,
              }
            : null,
          payment: result.payment
            ? {
                id: result.payment._id,
                status: result.payment.status,
                amount: result.payment.amount,
              }
            : null,
        },
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        error: {
          code: error.message || "ERR_PAYMENT_CALLBACK_FAILED",
          message: error.message,
        },
      });
    }
  };

  /** GET /api/payments/statement */
  statement = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { dateFrom, dateTo, storeId, method } = req.query;

      const result = await paymentService.getStatement({
        dateFrom: dateFrom as string,
        dateTo: dateTo as string,
        storeId: storeId as string,
        method: method as string,
      });

      res.status(200).json({
        success: true,
        data: {
          payments: result.payments,
          summary: result.summary,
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

  /** GET /api/payments/order/:orderId */
  getByOrder = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payment = await paymentService.getByOrder(req.params.orderId);

      if (!payment) {
        return res.status(404).json({
          success: false,
          error: {
            code: "ERR_NOT_FOUND_PAYMENT",
            message: "Payment not found",
          },
        });
      }

      res.status(200).json({
        success: true,
        data: {
          payment,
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

export default new PaymentController();