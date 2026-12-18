import { Router, Request, Response } from "express";
import Order from "../models/Order";
import { authenticate, authorize } from "../middleware/authenticate";
import { toObjectId } from "../utils/mongo";

const router = Router();
router.use(authenticate);

// @route   POST /api/orders
// @desc    Create new order
// @access  Private (customer)
router.post(
  "/",
  async (req: Request, res: Response) => {
    // TODO: Implement order creation
    res.status(201).json({
      success: true,
      data: {
        order: {
          id: "order_placeholder",
          status: "pending",
          paymentStatus: "pending",
          subtotal: 0,
          deliveryFee: 0,
          discountAmount: 0,
          total: 0,
          items: [],
          deliveryETA: null,
          createdAt: new Date(),
        },
      },
    });
  }
);

// @route   GET /api/orders
// @desc    Get current user's orders with pagination
// @access  Private (customer)
router.get(
  "/",
  async (req: Request, res: Response) => {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));
    const filter: Record<string, unknown> = req.user?.role === "admin" ? {} : { user: req.user?._id };
    if (req.query.status) filter.status = req.query.status;
    const [orders, totalItems] = await Promise.all([
      Order.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).toArray(),
      Order.countDocuments(filter),
    ]);
    res.status(200).json({
      success: true,
      data: {
        orders,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(totalItems / limit),
          totalItems,
          itemsPerPage: limit,
        },
      },
    });
  }
);

// @route   GET /api/orders/:orderId
// @desc    Get single order details
// @access  Private
router.get("/:orderId", async (req: Request, res: Response) => {
  const order = await Order.findOne({ _id: toObjectId(req.params.orderId) });
  if (!order) return res.status(404).json({ success: false, error: { code: "ERR_NOT_FOUND", message: "Order not found" } });
  if (req.user?.role !== "admin" && order.user !== req.user?._id) {
    return res.status(403).json({ success: false, error: { code: "ERR_PERMISSION_DENIED", message: "Forbidden" } });
  }
  res.status(200).json({
    success: true,
    data: { order },
  });
});

// @route   PUT /api/orders/:orderId/cancel
// @desc    Cancel order
// @access  Private (order owner)
router.put(
  "/:orderId/cancel",
  async (req: Request, res: Response) => {
    const order = await Order.findOne({ _id: toObjectId(req.params.orderId) });
    if (!order) return res.status(404).json({ success: false, error: { code: "ERR_NOT_FOUND", message: "Order not found" } });
    if (req.user?.role !== "admin" && order.user !== req.user?._id) {
      return res.status(403).json({ success: false, error: { code: "ERR_PERMISSION_DENIED", message: "Forbidden" } });
    }
    if (!["pending", "confirmed"].includes(order.status)) {
      return res.status(409).json({ success: false, error: { code: "ERR_ORDER_NOT_CANCELLABLE", message: "Order cannot be cancelled" } });
    }
    const paymentStatus = order.paymentStatus === "paid" ? "refunded" : order.paymentStatus;
    await Order.updateOne(
      { _id: order._id },
      { $set: { status: "cancelled", paymentStatus, updatedAt: new Date() } }
    );
    res.status(200).json({
      success: true,
      data: {
        order: {
          id: req.params.orderId,
          status: "cancelled",
          paymentStatus: "refunded",
        },
      },
    });
  }
);

// @route   PUT /api/orders/:orderId/status
// @desc    Update order status (admin/delivery partner)
// @access  Private (admin/delivery partner)
router.put(
  "/:orderId/status",
  authorize(["admin", "store-manager", "delivery-partner"]),
  async (req: Request, res: Response) => {
    // TODO: Implement order status update
    res.status(200).json({
      success: true,
      data: {
        order: {
          id: req.params.orderId,
          status: req.body.status as string,
        },
      },
    });
  }
);

export default router;