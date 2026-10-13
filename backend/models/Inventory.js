
const mongoose = require("mongoose");

const inventorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Ingredient name is required."],
      trim: true,
      maxlength: 100,
    },

    category: {
      type: String,
      enum: [
        "Coffee & Tea",
        "Dairy",
        "Sweeteners",
        "Bakery",
        "Packaging",
        "Other",
      ],
      default: "Other",
      required: true,
    },

    quantity: {
      type: Number,
      required: [true, "Quantity is required."],
      min: [0, "Quantity cannot be negative."],
      default: 0,
    },

    unit: {
      type: String,
      enum: ["kg", "g", "L", "ml", "pieces", "packs"],
      required: [true, "Unit is required."],
      default: "pieces",
    },

    minimumStock: {
      type: Number,
      required: [true, "Minimum stock level is required."],
      min: [0, "Minimum stock cannot be negative."],
      default: 5,
    },

    unitCost: {
      type: Number,
      required: [true, "Unit cost is required."],
      min: [0, "Unit cost cannot be negative."],
      default: 0,
    },

    supplier: {
      type: String,
      trim: true,
      maxlength: 150,
      default: "",
    },

    notes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },
  },
  { timestamps: true }
);

inventorySchema.index({ name: 1 });

module.exports =
  mongoose.models.Inventory ||
  mongoose.model("Inventory", inventorySchema);
