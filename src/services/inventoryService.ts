import Product from "../models/Product";
import { IProduct } from "../models/Product";

/** Inventory service class */
class InventoryService {
  /** Check if product has sufficient stock */
  async checkStock(productId: string, quantity: number): Promise<{
    hasSufficientStock: boolean;
    currentStock: number;
    lowStock: boolean;
  }> {
    const product = await Product.findById(productId);
    if (!product) {
      throw new Error("Product not found");
    }

    const hasSufficientStock = product.hasSufficientStock(quantity);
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
      { _id: productId, isActive: true, stock: { $gte: quantity } },
      { $inc: { stock: -quantity } },
      { new: true }
    );
    if (!product) {
      const existing = await Product.findById(productId);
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
    const product = await Product.findByIdAndUpdate(
      productId,
      { $inc: { stock: quantity } },
      { new: true, runValidators: true }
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
    return Product.getLowStock();
  }

  /** Get inventory summary for a store */
  async getStoreInventorySummary(storeId: string) {
    const products = await Product.find({ store: storeId, isActive: true });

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