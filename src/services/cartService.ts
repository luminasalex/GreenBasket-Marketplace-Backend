import Product from "../models/Product";
import User from "../models/User";
import { toObjectId } from "../utils/mongo";

interface CartItem {
  productId: string;
  quantity: number;
  priceAtAddition: number;
  product: { id: string; name: string; price: number; images: string[] };
  total: number;
}

class CartService {
  private async getStoredCart(userId: string) {
    const user = await User.findOne(
      { _id: toObjectId(userId) },
      { projection: { name: 1, email: 1, cart: 1 } }
    );
    if (!user) throw new Error("User not found");
    return {
      user: { id: user._id.toString(), name: user.name, email: user.email },
      rawItems: user.cart || [],
    };
  }

  async getCart(userId: string) {
    const { user, rawItems } = await this.getStoredCart(userId);
    const items: CartItem[] = [];

    for (const raw of rawItems) {
      const product = await Product.findOne(
        { _id: toObjectId(raw.productId) },
        { projection: { name: 1, price: 1, images: 1 } }
      );
      if (!product) continue;
      items.push({
        productId: raw.productId,
        quantity: raw.quantity,
        priceAtAddition: raw.priceAtAddition,
        product: { id: product._id.toString(), name: product.name, price: product.price, images: product.images },
        total: product.price * raw.quantity,
      });
    }

    return {
      user,
      items,
      subtotal: items.reduce((sum, item) => sum + item.total, 0),
      totalItems: items.reduce((sum, item) => sum + item.quantity, 0),
    };
  }

  async addItem(userId: string, productId: string, quantity: number) {
    if (!Number.isInteger(quantity) || quantity < 1) throw new Error("Quantity must be at least 1");
    const product = await Product.findOne({ _id: toObjectId(productId) });
    if (!product || !product.isActive) throw new Error("Product not found");

    const { rawItems } = await this.getStoredCart(userId);
    const existing = rawItems.find((item) => item.productId === productId);
    const nextQuantity = (existing?.quantity || 0) + quantity;
    if (product.stock < nextQuantity) throw new Error("Insufficient stock");

    const nextItems = existing
      ? rawItems.map((item) => item.productId === productId ? { ...item, quantity: nextQuantity } : item)
      : [...rawItems, { productId, quantity, priceAtAddition: product.price }];

    await User.updateOne({ _id: toObjectId(userId) }, { $set: { cart: nextItems, updatedAt: new Date() } });
    return this.getCart(userId);
  }

  async updateItem(userId: string, productId: string, quantity: number) {
    if (!Number.isInteger(quantity) || quantity < 1) throw new Error("Quantity must be at least 1");
    const product = await Product.findOne({ _id: toObjectId(productId) });
    if (!product) throw new Error("Product not found");
    if (product.stock < quantity) throw new Error("Insufficient stock");

    const { rawItems } = await this.getStoredCart(userId);
    if (!rawItems.some((item) => item.productId === productId)) throw new Error("Item not found in cart");
    await User.updateOne(
      { _id: toObjectId(userId) },
      { $set: { cart: rawItems.map((item) => item.productId === productId ? { ...item, quantity } : item), updatedAt: new Date() } }
    );
    return this.getCart(userId);
  }

  async removeItem(userId: string, productId: string) {
    const { rawItems } = await this.getStoredCart(userId);
    if (!rawItems.some((item) => item.productId === productId)) throw new Error("Item not found in cart");
    await User.updateOne(
      { _id: toObjectId(userId) },
      { $set: { cart: rawItems.filter((item) => item.productId !== productId), updatedAt: new Date() } }
    );
    return this.getCart(userId);
  }

  async clearCart(userId: string) {
    await User.updateOne({ _id: toObjectId(userId) }, { $set: { cart: [], updatedAt: new Date() } });
    return this.getCart(userId);
  }
}

export default new CartService();
