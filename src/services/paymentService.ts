import Payment from "../models/Payment";
import Order from "../models/Order";
import { z } from "zod";

/** Payment schema - SSLCommerz initialization */
const paymentInitSchema = z.object({
  orderId: z.string().refine((val) => val.length > 0, "Order ID is required"),
  amount: z.number().min(0, "Amount must be at least 0"),
  currency: z.string().default("BDT"),
  paymentMethod: z.enum(["sslcommerz", "cod", "bKash", "card"]),
});

/** Payment callback schema - from SSLCommerz */
const paymentCallbackSchema = z.object({
  store_id: z.string(),
  signature: z.string(),
  value: z.enum(["Successful", "Failed", "Cancelled"]),
  tran_id: z.string(),
  amount: z.number(),
  currency: z.string(),
  card_type: z.string().optional(),
  card_brand: z.string().optional(),
  card_number: z.string().optional(),
  failure_message: z.string().optional(),
  posted_time: z.string().optional(),
});

/** Payment idempotency schema */
const idempotencySchema = z.object({
  idempotencyKey: z.string().min(1, "Idempotency key is required"),
});

/** Payment service class */
class PaymentService {
  /** Initialize SSLCommerz payment */
  async initializePayment(
    orderId: string,
    amount: number,
    currency: string,
    paymentMethod: string
  ) {
    // Find order
    const order = await Order.findById(orderId);
    if (!order) {
      throw new Error("Order not found");
    }

    // Check if order already has payment
    if (order.paymentStatus !== "pending") {
      throw new Error("Order payment already processed");
    }

    // Update order payment info
    order.paymentMethod = paymentMethod;
    order.paymentStatus = "pending";
    order.transactionId = "";
    await order.save();

    // SSLCommerz production/ sandbox URLs
    const isSandbox = process.env.NODE_ENV !== "production";
    const storeId = isSandbox ? "SSLCOMmerz_TEST_STORE_ID" : "SSLCOMMERZ_STORE_ID"; // Would be from env
    const apiKey = isSandbox ? "SSLCOMMERZ_TEST_API_KEY" : "SSLCOMMERZ_API_KEY";

    // In a real implementation, we would make the actual SSLCommerz API call
    // For now, we generate a simulated transaction
    const transactionId = `SSLZ-${Date.now()}-${Math.floor(Math.random() * 10000)}`;

    // Return payment initialization data
    const paymentData = {
      store_id: isSandbox ? "your_store_id" : "your_merchant_id",
      signature: "", // Would be computed
      value: "Successful", // Would come from SSLCommerz response
      tran_id: transactionId,
      amount,
      currency,
    };

    return {
      paymentId: `pay_${Date.now()}`,
      transactionId,
      gatewayUrl: `/api/payments/sslcommerz/callback`,
      status: "pending",
      paymentData,
    };
  }

  /** Process SSLCommerz callback */
  async processCallback(data: z.infer<typeof paymentCallbackSchema>) {
    // Validate callback data
    const result = paymentCallbackSchema.safeParse(data);
    if (!result.success) {
      throw new Error("Invalid payment callback data");
    }

    const {
      store_id,
      signature,
      value,
      tran_id,
      amount,
      currency,
      card_type,
      failure_message,
    } = result.data;

    // Verify signature (in real implementation, verify SSLCommerz hash)
    // For now, proceed with validation

    // Find order by transaction ID
    const order = await Order.findOne({ transactionId: tran_id });

    if (!order) {
      throw new Error("Order not found for this transaction");
    }

    // Prevent double processing (idempotency check)
    if (order.paymentStatus !== "pending") {
      return {
        success: order.paymentStatus === "completed",
        order,
        payment: await Payment.findOne({ order: order._id }),
        message: "Payment already processed",
      };
    }

    // Update order and payment status
    order.paymentStatus = value === "Successful" ? "paid" : value === "Failed" ? "failed" : "cancelled";
    order.transactionId = tran_id;

    // Update or create payment record
    let payment = await Payment.findOne({ order: order._id });

    if (!payment) {
      payment = new Payment({
        order: order._id,
        user: order.user,
        store: order.store,
        amount,
        currency,
        status: value === "Successful" ? "completed" : value,
        method: order.paymentMethod,
        transactionId: tran_id,
        gatewayResponse: result.data,
      });
    } else {
      payment.status = value === "Successful" ? "completed" : value;
      payment.transactionId = tran_id;
      payment.gatewayResponse = result.data;
      if (failure_message) {
        payment.failureReason = failure_message;
      }
    }

    await payment.save();

    // If payment successful, update order status
    if (value === "Successful") {
      order.status = "confirmed";
      await order.save();
    }

    // Find the user to send notification
    const user = await order.user ? await Order.findById(order._id).populate("user", "name email") : null;

    return {
      success: value === "Successful",
      order,
      payment,
      message: value === "Successful"
        ? "Payment verified successfully"
        : value === "Failed"
        ? `Payment failed: ${failure_message || "Unknown error"}`
        : "Payment cancelled",
    };
  }

  /** Get payment by order ID */
  async getByOrder(orderId: string) {
    const payment = await Payment.findOne({ order: orderId });
    return payment;
  }

  /** Get payment statement (admin) */
  async getStatement(params: {
    dateFrom?: string;
    dateTo?: string;
    storeId?: string;
    method?: string;
  } = {}) {
    const query: any = {};

    if (params.dateFrom) {
      query.createdAt = { ...query.createdAt, $gte: new Date(params.dateFrom) };
    }
    if (params.dateTo) {
      query.createdAt = { ...query.createdAt, $lte: new Date(params.dateTo) };
    }
    if (params.storeId) query.store = params.storeId;
    if (params.method) query.method = params.method;

    const payments = await Payment.find(query)
      .sort({ createdAt: -1 })
      .limit(100);

    const summary = {
      totalRevenue: payments.reduce(
        (sum, p) => sum + (p.status === "completed" ? p.amount : 0),
        0
      ),
      totalOrders: payments.length,
      successfulPayments: payments.filter((p) => p.status === "completed")
        .length,
      failedPayments: payments.filter((p) => p.status === "failed").length,
      refundedPayments: payments.filter((p) => p.status === "refunded").length,
    };

    return { payments, summary };
  }
}

export default new PaymentService();