
const express = require("express");
const mongoose = require("mongoose");
const Inventory = require("../models/Inventory");
const adminAuth = require("../middleware/adminAuth");

const router = express.Router();

// All inventory routes require an authenticated admin.
router.use(adminAuth);

// GET: Retrieve all inventory items.
router.get("/", async (req, res) => {
  try {
    const items = await Inventory.find().sort({ name: 1 });
    res.json(items);
  } catch (error) {
    console.error("Fetch inventory error:", error.message);
    res.status(500).json({ message: "Failed to fetch inventory." });
  }
});

// POST: Add a new inventory item.
router.post("/", async (req, res) => {
  try {
    const {
      name,
      category,
      quantity,
      unit,
      minimumStock,
      unitCost,
      supplier,
      notes,
    } = req.body;

    if (typeof name !== "string" || !name.trim()) {
      return res.status(400).json({
        message: "Ingredient name is required.",
      });
    }

    const item = await Inventory.create({
      name: name.trim(),
      category,
      quantity,
      unit,
      minimumStock,
      unitCost,
      supplier,
      notes,
    });

    res.status(201).json({
      message: "Inventory item added successfully.",
      item,
    });
  } catch (error) {
    if (error.name === "ValidationError" || error.name === "CastError") {
      return res.status(400).json({
        message: error.message,
      });
    }

    console.error("Create inventory error:", error.message);
    res.status(500).json({ message: "Failed to add inventory item." });
  }
});

// PUT: Update an inventory item.
router.put("/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid inventory item ID.",
      });
    }

    const allowedFields = [
      "name",
      "category",
      "quantity",
      "unit",
      "minimumStock",
      "unitCost",
      "supplier",
      "notes",
    ];

    const updates = {};

    for (const field of allowedFields) {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) {
        updates[field] = req.body[field];
      }
    }

    if (
      Object.prototype.hasOwnProperty.call(updates, "name") &&
      (typeof updates.name !== "string" || !updates.name.trim())
    ) {
      return res.status(400).json({
        message: "Ingredient name cannot be empty.",
      });
    }

    if (typeof updates.name === "string") {
      updates.name = updates.name.trim();
    }

    const item = await Inventory.findByIdAndUpdate(
      req.params.id,
      updates,
      {
        new: true,
        runValidators: true,
      }
    );

    if (!item) {
      return res.status(404).json({
        message: "Inventory item not found.",
      });
    }

    res.json({
      message: "Inventory item updated successfully.",
      item,
    });
  } catch (error) {
    if (error.name === "ValidationError" || error.name === "CastError") {
      return res.status(400).json({
        message: error.message,
      });
    }

    console.error("Update inventory error:", error.message);
    res.status(500).json({ message: "Failed to update inventory item." });
  }
});

// DELETE: Remove an inventory item.
router.delete("/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid inventory item ID.",
      });
    }

    const item = await Inventory.findByIdAndDelete(req.params.id);

    if (!item) {
      return res.status(404).json({
        message: "Inventory item not found.",
      });
    }

    res.json({
      message: "Inventory item deleted successfully.",
    });
  } catch (error) {
    console.error("Delete inventory error:", error.message);
    res.status(500).json({ message: "Failed to delete inventory item." });
  }
});

module.exports = router;
