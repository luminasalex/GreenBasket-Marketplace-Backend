import Product from "../models/Product";
import { IProduct } from "../models/Product";
import { toObjectId } from "../utils/mongo";

/** Inventory service class */
class InventoryService {
  /** Check if product has sufficient stock */
  async checkStock(productId: string, quantity: number): Promise<{
    hasSufficientStock: boolean;
    currentStock: number;
    lowStock: boolean;
  }> {
    const product = await Product.findOne({ _id: toObjectId(productId) });
    if (!product) {
      throw new Error("Product not found");
    }

    const hasSufficientStock = product.stock >= quantity;
    const isLowStock = product.stock <= product.lowStockThreshold;

    return {
      hasSufficientStock,
      currentStock: product.stock,
      lowStock: isLowStock,
    };
  }

  /** Atomic stock decrement for order placement */
  async decrementStock(productId: string, quantity: number): Promise<{
    success: boolean;
    newStock: number;
    message: string;
  }> {
    const product = await Product.findOneAndUpdate(
      { _id: toObjectId(productId), isActive: true, stock: { $gte: quantity } },
      { $inc: { stock: -quantity }, $set: { updatedAt: new Date() } },
      { returnDocument: "after" }
    );
    if (!product) {
      const existing = await Product.findOne({ _id: toObjectId(productId) });
      return {
        success: false,
        newStock: existing?.stock || 0,
        message: existing ? "Insufficient stock" : "Product not found",
      };
    }
    return {
      success: true,
      newStock: product.stock,
      message: "Stock decremented successfully",
    };
  }

  /** Increment stock (for returns/refunds) */
  async incrementStock(productId: string, quantity: number): Promise<{
    success: boolean;
    newStock: number;
    message: string;
  }> {
    const product = await Product.findOneAndUpdate(
      { _id: toObjectId(productId) },
      { $inc: { stock: quantity }, $set: { updatedAt: new Date() } },
      { returnDocument: "after" }
    );
    if (!product) {
      return {
        success: false,
        newStock: 0,
        message: "Product not found",
      };
    }

    return {
      success: true,
      newStock: product.stock,
      message: "Stock incremented successfully",
    };
  }

  /** Get low stock products */
  async getLowStockProducts(): Promise<IProduct[]> {
    return Product.find({
      isActive: true,
      $expr: { $lte: ["$stock", "$lowStockThreshold"] },
    }).toArray();
  }

  /** Get inventory summary for a store */
  async getStoreInventorySummary(storeId: string) {
    const products = await Product.find({ store: storeId, isActive: true }).toArray();

    const totalProducts = products.length;
    const lowStockProducts = products.filter(
      (p) => p.stock <= p.lowStockThreshold
    ).length;
    const outOfStockProducts = products.filter(
      (p) => p.stock <= 0
    ).length;
    const totalStock = products.reduce(
      (sum, p) => sum + p.stock,
      0
    );

    return {
      totalProducts,
      lowStockProducts,
      outOfStockProducts,
      totalStock,
    };
  }
}

export default new InventoryService();