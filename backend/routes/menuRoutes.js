
const express = require("express");
const mongoose = require("mongoose");
const MenuItem = require("../models/MenuItem");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

// PUBLIC: Retrieve all menu items
router.get("/", async (req, res) => {
     console.log("MENU API REQUEST RECEIVED");
  try {
    const menuItems = await MenuItem.find();
     console.log("MENU ITEMS:", menuItems);
    res.status(200).json(menuItems);
  } catch (error) {
    console.error("Error fetching menu items:", error.message);
    res.status(500).json({
      success: false,
      message: "Failed to fetch menu items",
    });
  }
});

// PUBLIC: Retrieve one menu item
router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid menu item ID",
      });
    }

    const menuItem = await MenuItem.findById(id);

    if (!menuItem) {
      return res.status(404).json({
        success: false,
        message: "Menu item not found",
      });
    }

    res.status(200).json(menuItem);
  } catch (error) {
    console.error("Error fetching menu item:", error.message);
    res.status(500).json({
      success: false,
      message: "Failed to fetch menu item",
    });
  }
});

// ADMIN ONLY: Add a menu item
router.post("/", authMiddleware, async (req, res) => {
  try {
    const { name, description, price, category, available } = req.body;

    if (
      typeof name !== "string" ||
      !name.trim() ||
      price === undefined ||
      price === null ||
      price === "" ||
      !Number.isFinite(Number(price)) ||
      Number(price) < 0 ||
      typeof category !== "string" ||
      !category.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Name, valid non-negative price, and category are required",
      });
    }

    const menuItem = await MenuItem.create({
      name: name.trim(),
      description: typeof description === "string" ? description : "",
      price: Number(price),
      category: category.trim(),
      available: typeof available === "boolean" ? available : true,
    });

    res.status(201).json({
      success: true,
      message: "Menu item added successfully",
      data: menuItem,
    });
  } catch (error) {
    console.error("Error adding menu item:", error.message);
    res.status(500).json({
      success: false,
      message: "Failed to add menu item",
    });
  }
});

// ADMIN ONLY: Update a menu item
router.put("/:id", authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, price, category, available } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid menu item ID",
      });
    }

    if (
      typeof name !== "string" ||
      !name.trim() ||
      price === undefined ||
      price === null ||
      price === "" ||
      !Number.isFinite(Number(price)) ||
      Number(price) < 0 ||
      typeof category !== "string" ||
      !category.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Name, valid non-negative price, and category are required",
      });
    }

    const updatedItem = await MenuItem.findByIdAndUpdate(
      id,
      {
        name: name.trim(),
        description: typeof description === "string" ? description : "",
        price: Number(price),
        category: category.trim(),
        ...(typeof available === "boolean" ? { available } : {}),
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!updatedItem) {
      return res.status(404).json({
        success: false,
        message: "Menu item not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Menu item updated successfully",
      data: updatedItem,
    });
  } catch (error) {
    console.error("Error updating menu item:", error.message);
    res.status(500).json({
      success: false,
      message: "Failed to update menu item",
    });
  }
});

// ADMIN ONLY: Delete a menu item
router.delete("/:id", authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid menu item ID",
      });
    }

    const deletedItem = await MenuItem.findByIdAndDelete(id);

    if (!deletedItem) {
      return res.status(404).json({
        success: false,
        message: "Menu item not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Menu item deleted successfully",
      data: deletedItem,
    });
  } catch (error) {
    console.error("Error deleting menu item:", error.message);
    res.status(500).json({
      success: false,
      message: "Failed to delete menu item",
    });
  }
});

module.exports = router;
