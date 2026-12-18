import Order from "../models/Order";
import Product from "../models/Product";
import CartService from "./cartService";
import userService from "./userService";
import inventoryService from "./inventoryService";
import { z } from "zod";
import { toObjectId, withTimestamps } from "../utils/mongo";

/** Checkout schema */
const checkoutSchema = z.object({
  storeId: z.string().refine((val) => val.length > 0, "Store ID is required"),
  deliveryAddress: z.object({
    street: z.string().min(1, "Street is required"),
    area: z.string().min(1, "Area is required"),
    city: z.string().min(1, "City is required"),
    postalCode: z.string().min(1, "Postal code is required"),
    coordinates: z.tuple([z.number(), z.number()]).refine(
      (coords) => coords.length === 2,
      "Coordinates must be [longitude, latitude]"
    ),
  }),
  notes: z.string().optional(),
  specialInstructions: z.string().optional(),
  paymentMethod: z.enum(["sslcommerz", "cod", "bKash", "card"]),
});

/** Checkout service class */
class CheckoutService {
  /** Create order from cart */
  async createOrder(
    userId: string,
    data: z.infer<typeof checkoutSchema>
  ): Promise<{
    order: any;
    cart: any;
    paymentUrl?: string;
  }> {
    // Validate checkout data
    const result = checkoutSchema.safeParse(data);
    if (!result.success) {
      throw new Error(result.error.message);
    }

    // Get user's cart
    const cartServiceInstance = new (await import("../services/cartService"))
      .default;
    const cart = await cartServiceInstance.getCart(userId);

    if (!cart || cart.items.length === 0) {
      throw new Error("Cart is empty");
    }

    // Get store from first item
    const firstProduct = await Product.findOne({ _id: toObjectId(cart.items[0]?.productId) });
    if (!firstProduct) {
      throw new Error("Product not found");
    }

    const storeId = firstProduct.store.toString();

    // Validate store matches
    if (data.storeId !== firstProduct.store.toString()) {
      throw new Error("Cart items belong to different store");
    }

    // Validate stock for all items
    for (const item of cart.items) {
      const hasStock = await inventoryService.checkStock(
        item.productId,
        item.quantity
      );
      if (!hasStock.hasSufficientStock) {
        throw new Error(
          `Insufficient stock for ${item.productId}: only ${hasStock.currentStock} available`
        );
      }
    }

    // Calculate order totals
    const subtotal = cart.items.reduce(
      (sum, item) => sum + item.total,
      0
    );

    const deliveryFee = 50; // Default, would come from store config

    const discountAmount = 0; // Would apply coupon if provided
    const total = subtotal + deliveryFee - discountAmount;

    // Create order
    const orderData = withTimestamps({
      user: userId,
      store: data.storeId,
      status: "pending",
      paymentStatus: "pending",
      subtotal,
      deliveryFee,
      discountAmount,
      total,
      items: cart.items.map((item) => ({
        product: item.productId,
        productName: item.product.name,
        productSlug: item.product.name,
        priceAtPurchase: item.priceAtAddition,
        quantity: item.quantity,
        total: item.total,
      })),
      deliveryAddress: data.deliveryAddress,
      notes: data.notes,
      specialInstructions: data.specialInstructions,
      paymentMethod: data.paymentMethod,
    });

    const { insertedId } = await Order.insertOne(orderData);
    const order = { ...orderData, _id: insertedId };

    // Decrement stock for all items
    for (const item of cart.items) {
      await inventoryService.decrementStock(item.productId, item.quantity);
    }

    // Clear cart
    await cartServiceInstance.clearCart(userId);

    // Generate payment URL for SSLCommerz if needed
    let paymentUrl: string | undefined;
    if (data.paymentMethod === "sslcommerz") {
      // In a real implementation, this would call SSLCommerz API
      paymentUrl = `/api/payments/sslcommerz/initiate?orderId=${order._id}&amount=${total}`;
    }

    return {
      order,
      cart: { ...cart, items: [] },
      paymentUrl,
    };
  }

  /** Validate order before payment */
  async validateOrder(orderId: string): Promise<{
    valid: boolean;
    message: string;
    order: any;
  }> {
    const order = await Order.findOne({ _id: toObjectId(orderId) });

    if (!order) {
      return { valid: false, message: "Order not found", order: null };
    }

    // Check if order is still pending
    if (order.paymentStatus !== "pending") {
      return {
        valid: false,
        message: "Order payment already processed",
        order: null,
      };
    }

    // Check if items still have sufficient stock (in case of race condition)
    for (const item of order.items) {
      const product = await Product.findOne({ _id: toObjectId(item.product) });
      if (!product || product.stock < item.quantity) {
        return {
          valid: false,
          message: `Product ${item.product} stock insufficient`,
          order: null,
        };
      }
    }

    return {
      valid: true,
      message: "Order is valid for payment",
      order,
    };
  }
}

export default new CheckoutService();