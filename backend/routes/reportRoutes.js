
const express = require("express");
const mongoose = require("mongoose");
const Order = require("../models/Order");
const adminAuth = require("../middleware/adminAuth");

const router = express.Router();

// All report endpoints require admin authentication.
router.use(adminAuth);

// GET /api/reports/summary
// Provides overall sales and order statistics.
router.get("/summary", async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    const match = {};

    if (startDate || endDate) {
      match.createdAt = {};

      if (startDate) {
        const start = new Date(startDate);

        if (Number.isNaN(start.getTime())) {
          return res.status(400).json({
            message: "Invalid start date.",
          });
        }

        start.setHours(0, 0, 0, 0);
        match.createdAt.$gte = start;
      }

      if (endDate) {
        const end = new Date(endDate);

        if (Number.isNaN(end.getTime())) {
          return res.status(400).json({
            message: "Invalid end date.",
          });
        }

        end.setHours(23, 59, 59, 999);
        match.createdAt.$lte = end;
      }
    }

    if (
      startDate &&
      endDate &&
      new Date(startDate) > new Date(endDate)
    ) {
      return res.status(400).json({
        message: "Start date cannot be after end date.",
      });
    }

    const [summary] = await Order.aggregate([
      { $match: match },
      {
        $group: {
          _id: null,
          totalOrders: { $sum: 1 },
          completedOrders: {
            $sum: {
              $cond: [{ $eq: ["$status", "Completed"] }, 1, 0],
            },
          },
          pendingOrders: {
            $sum: {
              $cond: [
                {
                  $in: ["$status", ["Pending", "Preparing", "Ready"]],
                },
                1,
                0,
              ],
            },
          },
          cancelledOrders: {
            $sum: {
              $cond: [{ $eq: ["$status", "Cancelled"] }, 1, 0],
            },
          },
          totalRevenue: {
            $sum: {
              $cond: [
                { $eq: ["$status", "Completed"] },
                "$totalAmount",
                0,
              ],
            },
          },
          averageOrderValue: {
            $avg: {
              $cond: [
                { $eq: ["$status", "Completed"] },
                "$totalAmount",
                null,
              ],
            },
          },
        },
      },
      {
        $project: {
          _id: 0,
          totalOrders: 1,
          completedOrders: 1,
          pendingOrders: 1,
          cancelledOrders: 1,
          totalRevenue: { $round: ["$totalRevenue", 2] },
          averageOrderValue: {
            $round: [{ $ifNull: ["$averageOrderValue", 0] }, 2],
          },
        },
      },
    ]);

    return res.status(200).json(
      summary || {
        totalOrders: 0,
        completedOrders: 0,
        pendingOrders: 0,
        cancelledOrders: 0,
        totalRevenue: 0,
        averageOrderValue: 0,
      }
    );
  } catch (error) {
    console.error("Reports summary error:", error.message);

    return res.status(500).json({
      message: "Failed to generate report summary.",
    });
  }
});

// GET /api/reports/sales?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD
// Groups completed-order revenue by day.
router.get("/sales", async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const match = { status: "Completed" };

    if (startDate || endDate) {
      match.createdAt = {};

      if (startDate) {
        const start = new Date(startDate);

        if (Number.isNaN(start.getTime())) {
          return res.status(400).json({
            message: "Invalid start date.",
          });
        }

        start.setHours(0, 0, 0, 0);
        match.createdAt.$gte = start;
      }

      if (endDate) {
        const end = new Date(endDate);

        if (Number.isNaN(end.getTime())) {
          return res.status(400).json({
            message: "Invalid end date.",
          });
        }

        end.setHours(23, 59, 59, 999);
        match.createdAt.$lte = end;
      }
    }

    if (
      startDate &&
      endDate &&
      new Date(startDate) > new Date(endDate)
    ) {
      return res.status(400).json({
        message: "Start date cannot be after end date.",
      });
    }

    const sales = await Order.aggregate([
      { $match: match },
      {
        $group: {
          _id: {
            $dateToString: {
              format: "%Y-%m-%d",
              date: "$createdAt",
            },
          },
          revenue: { $sum: "$totalAmount" },
          orders: { $sum: 1 },
        },
      },
      {
        $project: {
          _id: 0,
          date: "$_id",
          revenue: { $round: ["$revenue", 2] },
          orders: 1,
        },
      },
      { $sort: { date: 1 } },
    ]);

    return res.status(200).json(sales);
  } catch (error) {
    console.error("Reports sales error:", error.message);

    return res.status(500).json({
      message: "Failed to generate sales report.",
    });
  }
});

// GET /api/reports/popular-items
// Finds best-selling items from completed orders.
router.get("/popular-items", async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const match = { status: "Completed" };

    if (startDate || endDate) {
      match.createdAt = {};

      if (startDate) {
        const start = new Date(startDate);

        if (Number.isNaN(start.getTime())) {
          return res.status(400).json({
            message: "Invalid start date.",
          });
        }

        start.setHours(0, 0, 0, 0);
        match.createdAt.$gte = start;
      }

      if (endDate) {
        const end = new Date(endDate);

        if (Number.isNaN(end.getTime())) {
          return res.status(400).json({
            message: "Invalid end date.",
          });
        }

        end.setHours(23, 59, 59, 999);
        match.createdAt.$lte = end;
      }
    }

    if (
      startDate &&
      endDate &&
      new Date(startDate) > new Date(endDate)
    ) {
      return res.status(400).json({
        message: "Start date cannot be after end date.",
      });
    }

    const items = await Order.aggregate([
      { $match: match },
      { $unwind: "$items" },
      {
        $group: {
          _id: "$items.name",
          quantitySold: { $sum: "$items.quantity" },
          revenue: {
            $sum: {
              $multiply: ["$items.price", "$items.quantity"],
            },
          },
        },
      },
      {
        $project: {
          _id: 0,
          name: "$_id",
          quantitySold: 1,
          revenue: { $round: ["$revenue", 2] },
        },
      },
      { $sort: { quantitySold: -1, name: 1 } },
      { $limit: 10 },
    ]);

    return res.status(200).json(items);
  } catch (error) {
    console.error("Popular items report error:", error.message);

    return res.status(500).json({
      message: "Failed to generate popular items report.",
    });
  }
});

module.exports = router;
