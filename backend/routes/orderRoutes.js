
const express = require("express");
const mongoose = require("mongoose");
const Order = require("../models/Order");
const MenuItem = require("../models/MenuItem");
const adminAuth = require("../middleware/adminAuth");

const router = express.Router();

// Create a new customer order
router.post("/", async (req, res) => {
  try {
    const { customerName, customerPhone, items } = req.body;

    if (
      typeof customerName !== "string" ||
      !customerName.trim()
    ) {
      return res.status(400).json({
        message: "Customer name is required.",
      });
    }

    if (
      customerPhone !== undefined &&
      typeof customerPhone !== "string"
    ) {
      return res.status(400).json({
        message: "Customer phone must be text.",
      });
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        message: "Please add at least one item to the order.",
      });
    }

    const orderItems = [];
    let totalAmount = 0;

    for (const item of items) {
      const quantity = Number(item?.quantity);

      if (
        !item ||
        !mongoose.isValidObjectId(item.menuItem) ||
        !Number.isSafeInteger(quantity) ||
        quantity < 1 ||
        quantity > 100
      ) {
        return res.status(400).json({
          message: "Invalid menu item or quantity.",
        });
      }

      const menuItem = await MenuItem.findById(item.menuItem);

      if (!menuItem) {
        return res.status(404).json({
          message: "A selected menu item was not found.",
        });
      }

      if (menuItem.available === false) {
        return res.status(400).json({
          message: `${menuItem.name} is currently unavailable.`,
        });
      }

      const price = Number(menuItem.price);

      if (!Number.isFinite(price) || price < 0) {
        return res.status(400).json({
          message: "The selected menu item has an invalid price.",
        });
      }

      orderItems.push({
        menuItem: menuItem._id,
        name: menuItem.name,
        quantity,
        price,
      });

      totalAmount += price * quantity;
    }

    if (!Number.isFinite(totalAmount)) {
      return res.status(400).json({
        message: "Unable to calculate the order total.",
      });
    }

    const order = await Order.create({
      customerName: customerName.trim(),
      customerPhone: customerPhone?.trim() || "",
      items: orderItems,
      totalAmount,
    });

    return res.status(201).json({
      message: "Order created successfully.",
      order,
    });
  } catch (error) {
    console.error("Create order error:", error.message);

    return res.status(500).json({
      message: "Failed to create order.",
    });
  }
});

// Get all orders — admin authentication required
router.get("/", adminAuth, async (req, res) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 });

    return res.status(200).json(orders);
  } catch (error) {
    console.error("Get orders error:", error.message);

    return res.status(500).json({
      message: "Failed to fetch orders.",
    });
  }
});

// Update order status — admin authentication required
router.patch("/:id/status", adminAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const allowedStatuses = [
      "Pending",
      "Preparing",
      "Ready",
      "Completed",
      "Cancelled",
    ];

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid order ID.",
      });
    }

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        message: "Invalid order status.",
      });
    }

    const order = await Order.findByIdAndUpdate(
      id,
      { status },
      { new: true, runValidators: true }
    );

    if (!order) {
      return res.status(404).json({
        message: "Order not found.",
      });
    }

    return res.status(200).json({
      message: "Order status updated successfully.",
      order,
    });
  } catch (error) {
    console.error("Update order status error:", error.message);

    return res.status(500).json({
      message: "Failed to update order status.",
    });
  }
});

module.exports = router;
