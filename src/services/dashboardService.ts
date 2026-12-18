import Order from "../models/Order";
import Product from "../models/Product";
import Store from "../models/Store";
import { toObjectId } from "../utils/mongo";
import { ObjectId } from "mongodb";

type RevenueCategory = {
  category: string;
  revenue: number;
  orderCount: number;
  percentage: number;
};

type ProductSalesRow = {
  product: { id: ObjectId; name: string; image?: string };
  salesCount: number;
  revenue: number;
  percentage?: number;
};

/** Dashboard service class */
class DashboardService {
  /** Get store dashboard data */
  async getStoreDashboard(params: {
    period?: string;
    storeId: string;
  }): Promise<{
    store: {
      id: string;
      name: string;
    };
    metrics: {
      totalRevenue: number;
      totalOrders: number;
      averageOrderValue: number;
      totalProducts: number;
      activeProducts: number;
      totalCustomers: number;
      newCustomersThisPeriod: number;
    };
    revenueByCategory: Array<{
      category: string;
      revenue: number;
      orderCount: number;
      percentage: number;
    }>;
    revenueByDay: Array<{
      date: string;
      revenue: number;
      orderCount: number;
    }>;
    orderStatusDistribution: Array<{
      status: string;
      count: number;
      percentage: number;
    }>;
    paymentMethodDistribution: Array<{
      method: string;
      count: number;
      revenue: number;
      successRate: number;
    }>;
    topSellingProducts: Array<{
      product: {
        id: string;
        name: string;
        image: string;
      };
      salesCount: number;
      revenue: number;
      percentage: number;
    }>;
  }> {
    const storeId = params.storeId;
    const period = params.period || "30d";

    // Calculate date range based on period
    const now = new Date();
    let dateFrom: Date;
    let dateTo: Date;

    switch (period) {
      case "24h":
        dateFrom = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        break;
      case "7d":
        dateFrom = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case "90d":
        dateFrom = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
        break;
      case "ytd":
        dateFrom = new Date(new Date().getFullYear(), 0, 1);
        break;
      case "custom":
        // Would use params.dateFrom and params.dateTo
        dateFrom = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      default:
        dateFrom = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000); // 30d
    }
    dateTo = now;

    // Get store info
    const store = await Store.findOne({ _id: toObjectId(storeId) });
    if (!store) {
      throw new Error("Store not found");
    }

    // Build date query
    const dateQuery = {
      createdAt: { $gte: dateFrom, $lte: dateTo },
      store: storeId,
    };

    // Get orders for the period
    const orders = await Order.find(dateQuery).toArray();

    // Calculate metrics
    const totalRevenue = orders.reduce(
      (sum, order) => sum + order.total,
      0
    );
    const totalOrders = orders.length;
    const averageOrderValue =
      totalOrders > 0 ? totalRevenue / totalOrders : 0;

    // Count unique customers
    const customerIds = [...new Set(orders.map((order) => order.user.toString()))];
    const totalCustomers = customerIds.length;

    // Count new customers (simplified - would need user creation dates)
    const newCustomersThisPeriod = totalCustomers; // Placeholder

    // Revenue by category
    const revenueByCategory = await Product.aggregate<RevenueCategory>([
      { $match: { store: storeId, isActive: true } },
      {
        $lookup: {
          from: "orders",
          localField: "_id",
          foreignField: "items.product",
          as: "orderItems",
        },
      },
      { $unwind: "$orderItems" },
      {
        $group: {
          _id: "$category",
          revenue: { $sum: "$orderItems.total" },
          orderCount: { $sum: 1 },
        },
      },
      {
        $project: {
          category: "$_id",
          revenue: 1,
          orderCount: 1,
          percentage: {
            $multiply: [
              "$revenue",
              { $divide: [100, totalRevenue] },
            ],
          },
        },
      },
    ]).toArray();

    // Revenue by day
    const revenueByDay = orders
      .filter((order) => order.deliveredAt)
      .reduce((acc, order) => {
        const date = order.deliveredAt
          ? order.deliveredAt.toISOString().split("T")[0]
          : order.createdAt.toISOString().split("T")[0];
        acc[date] = (acc[date] || 0) + order.total;
        return acc;
      }, {} as Record<string, number>);

    const revenueByDayArray = Object.entries(revenueByDay)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, revenue]) => ({
        date,
        revenue,
        orderCount: 1, // Simplified - would count actual orders per day
      }));

    // Order status distribution
    const statusCounts = orders.reduce((acc, order) => {
      const status = order.status || "pending";
      acc[status] = (acc[status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const orderStatusDistribution = Object.entries(statusCounts)
      .map(([status, count]) => ({
        status,
        count,
        percentage: totalOrders > 0 ? (count / totalOrders) * 100 : 0,
      }));

    // Payment method distribution
    const paymentCounts = orders.reduce((acc, order) => {
      const method = order.paymentMethod || "pending";
      acc[method] = (acc[method] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const paymentMethodDistribution = Object.entries(paymentCounts)
      .map(([method, count]) => ({
        method,
        count,
        revenue: orders
          .filter((o) => o.paymentMethod === method)
          .reduce((sum, order) => sum + order.total, 0),
        successRate: 0, // Would calculate from successful vs failed payments
      }));

    // Top selling products
    const productSales = await Product.aggregate<ProductSalesRow>([
      { $match: { store: storeId, isActive: true } },
      {
        $lookup: {
          from: "orders",
          localField: "_id",
          foreignField: "items.product",
          as: "orderItems",
        },
      },
      { $unwind: "$orderItems" },
      {
        $group: {
          _id: "$_id",
          salesCount: { $sum: "$orderItems.quantity" },
          revenue: { $sum: "$orderItems.total" },
        },
      },
      { $sort: { salesCount: -1 } },
      { $limit: 10 },
      {
        $lookup: {
          from: "products",
          localField: "_id",
          foreignField: "_id",
          as: "product",
        },
      },
      { $unwind: "$product" },
      {
        $project: {
          product: {
            id: "$product._id",
            name: "$product.name",
            image: { $arrayElemAt: ["$product.images", 0] },
          },
          salesCount: 1,
          revenue: 1,
          percentage: {
            $multiply: [
              "$revenue",
              { $divide: [100, totalRevenue] },
            ],
          },
        },
      },
    ]).toArray();
    const topSellingProducts = productSales.map((row) => ({
      product: {
        id: row.product.id.toString(),
        name: row.product.name,
        image: row.product.image || "",
      },
      salesCount: row.salesCount,
      revenue: row.revenue,
      percentage: row.percentage || 0,
    }));

    return {
      store: {
        id: store._id.toString(),
        name: store.name,
      },
      metrics: {
        totalRevenue,
        totalOrders,
        averageOrderValue,
        totalProducts: 0, // Would query Product count
        activeProducts: 0, // Would query Product count with isActive: true
        totalCustomers,
        newCustomersThisPeriod,
      },
      revenueByCategory,
      revenueByDay: revenueByDayArray.slice(0, 30), // Limit to 30 days
      orderStatusDistribution,
      paymentMethodDistribution,
      topSellingProducts,
    };
  }

  /** Get user dashboard data */
  async getUserDashboard(params: {
    period?: string;
    userId: string;
  }): Promise<{
    user: {
      id: string;
      name: string;
      email: string;
    };
    metrics: {
      totalOrders: number;
      totalSpent: number;
      averageOrderValue: number;
      favoriteStore: {
        id: string;
        name: string;
      } | null;
      mostPurchasedCategories: Array<{
        category: string;
        orderCount: number;
      }>;
      orderHistory: Array<{
        orderId: string;
        total: number;
        status: string;
        orderDate: string;
      }>;
    };
  }> {
    const userId = params.userId;

    // Get user orders
    const orders = await Order.find({ user: userId }).sort({
      createdAt: -1,
    }).toArray();

    // Calculate metrics
    const totalOrders = orders.length;
    const totalSpent = orders.reduce((sum, order) => sum + order.total, 0);
    const averageOrderValue =
      totalOrders > 0 ? totalSpent / totalOrders : 0;

    // Find favorite store
    const storeCounts = orders.reduce((acc, order) => {
      const storeId = order.store.toString();
      acc[storeId] = (acc[storeId] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const favoriteStoreId = Object.entries(storeCounts).sort((a, b) => b[1] - a[1])[0];
    const favoriteStore = favoriteStoreId
      ? await Store.findOne({ _id: toObjectId(favoriteStoreId[0]) })
      : null;

    // Most purchased categories
    const categoryCounts = orders.reduce((acc) => {
      // Would need to get products from each order to get category
      // Simplified: return generic categories
      acc.dairy = (acc.dairy || 0) + 1;
      acc.grocery = (acc.grocery || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const mostPurchasedCategories = Object.entries(categoryCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([category, count]) => ({
        category,
        orderCount: count,
      }));

    // Order history
    const orderHistory = orders.map((order) => ({
      orderId: order._id.toString(),
      total: order.total,
      status: order.status,
      orderDate: order.createdAt.toISOString().split("T")[0],
    }));

    return {
      user: {
        id: params.userId,
        name: "User", // Would fetch from User model
        email: "user@example.com", // Would fetch from User model
      },
      metrics: {
        totalOrders,
        totalSpent,
        averageOrderValue,
        favoriteStore: favoriteStore
          ? {
              id: favoriteStore._id.toString(),
              name: favoriteStore.name,
            }
          : null,
        mostPurchasedCategories,
        orderHistory,
      },
    };
  }

  /** Get platform dashboard data (admin) */
  async getPlatformDashboard(params: {
    period?: string;
  }): Promise<{
    totalRevenue: number;
    totalOrders: number;
    activeUsers: number;
    newUsersThisPeriod: number;
    revenueByCategory: Array<{
      category: string;
      revenue: number;
      orderCount: number;
    }>;
    revenueByDay: Array<{
      date: string;
      revenue: number;
      orderCount: number;
    }>;
    orderStatusDistribution: Array<{
      status: string;
      count: number;
      percentage: number;
    }>;
    paymentMethodDistribution: Array<{
      method: string;
      count: number;
      revenue: number;
      successRate: number;
    }>;
    topSellingProducts: Array<{
      product: {
        id: string;
        name: string;
        image: string;
      };
      salesCount: number;
      revenue: number;
    }>;
  }> {
    const period = params.period || "30d";

    // Calculate date range
    const now = new Date();
    let dateFrom: Date;

    switch (period) {
      case "24h":
        dateFrom = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        break;
      case "7d":
        dateFrom = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case "30d":
      default:
        dateFrom = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
    }
    const dateTo = now;

    // Get all orders for the period
    const orders = await Order.find({
      createdAt: { $gte: dateFrom, $lte: dateTo },
    }).toArray();

    // Calculate total revenue
    const totalRevenue = orders.reduce(
      (sum, order) => sum + order.total,
      0
    );

    // Total orders
    const totalOrders = orders.length;

    // Active users (unique users who placed orders)
    const activeUsers = new Set(orders.map((order) => order.user.toString()))
      .size;

    // New users this period (simplified - would compare with previous period)
    const newUsersThisPeriod = activeUsers;

    // Revenue by category (aggregate over all stores)
    const revenueByCategory = await Product.aggregate<RevenueCategory>([
      { $match: { isActive: true } },
      {
        $lookup: {
          from: "orders",
          localField: "_id",
          foreignField: "items.product",
          as: "orderItems",
        },
      },
      { $unwind: "$orderItems" },
      {
        $group: {
          _id: "$category",
          revenue: { $sum: "$orderItems.total" },
          orderCount: { $sum: 1 },
        },
      },
      {
        $project: {
          category: "$_id",
          revenue: 1,
          orderCount: 1,
          percentage: {
            $multiply: [
              "$revenue",
              { $divide: [100, totalRevenue] },
            ],
          },
        },
      },
    ]).toArray();

    // Revenue by day
    const revenueByDay = orders
      .filter((order) => order.deliveredAt)
      .reduce((acc, order) => {
        const date = order.deliveredAt
          ? order.deliveredAt.toISOString().split("T")[0]
          : order.createdAt.toISOString().split("T")[0];
        acc[date] = (acc[date] || 0) + order.total;
        return acc;
      }, {} as Record<string, number>);

    const revenueByDayArray = Object.entries(revenueByDay)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, revenue]) => ({
        date,
        revenue,
        orderCount: 1,
      }));

    // Order status distribution
    const statusCounts = orders.reduce((acc, order) => {
      const status = order.status || "pending";
      acc[status] = (acc[status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const orderStatusDistribution = Object.entries(statusCounts)
      .map(([status, count]) => ({
        status,
        count,
        percentage: totalOrders > 0 ? (count / totalOrders) * 100 : 0,
      }));

    // Payment method distribution
    const paymentCounts = orders.reduce((acc, order) => {
      const method = order.paymentMethod || "pending";
      acc[method] = (acc[method] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const paymentMethodDistribution = Object.entries(paymentCounts)
      .map(([method, count]) => ({
        method,
        count,
        revenue: orders
          .filter((o) => o.paymentMethod === method)
          .reduce((sum, order) => sum + order.total, 0),
        successRate: 0, // Would calculate from gateway data
      }));

    // Top selling products
    const productSales = await Product.aggregate<ProductSalesRow>([
      { $match: { isActive: true } },
      {
        $lookup: {
          from: "orders",
          localField: "_id",
          foreignField: "items.product",
          as: "orderItems",
        },
      },
      { $unwind: "$orderItems" },
      {
        $group: {
          _id: "$_id",
          salesCount: { $sum: "$orderItems.quantity" },
          revenue: { $sum: "$orderItems.total" },
        },
      },
      { $sort: { salesCount: -1 } },
      { $limit: 10 },
      {
        $lookup: {
          from: "products",
          localField: "_id",
          foreignField: "_id",
          as: "product",
        },
      },
      { $unwind: "$product" },
      {
        $project: {
          product: {
            id: "$product._id",
            name: "$product.name",
            image: { $arrayElemAt: ["$product.images", 0] },
          },
          salesCount: 1,
          revenue: 1,
        },
      },
    ]).toArray();
    const topSellingProducts = productSales.map((row) => ({
      product: {
        id: row.product.id.toString(),
        name: row.product.name,
        image: row.product.image || "",
      },
      salesCount: row.salesCount,
      revenue: row.revenue,
    }));

    return {
      totalRevenue,
      totalOrders,
      activeUsers,
      newUsersThisPeriod,
      revenueByCategory,
      revenueByDay: revenueByDayArray.slice(0, 30),
      orderStatusDistribution,
      paymentMethodDistribution,
      topSellingProducts,
    };
  }
}

export default new DashboardService();