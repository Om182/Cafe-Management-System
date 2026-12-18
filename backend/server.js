const dns = require("node:dns");
if (!process.env.RENDER && process.env.NODE_ENV !== "production") {
  dns.setServers(["8.8.8.8", "8.8.4.4"]);
}

const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
require("dotenv").config();

// Import routes
const menuRoutes = require("./routes/menuRoutes");
const adminRoutes = require("./routes/adminRoutes");
const orderRoutes = require("./routes/orderRoutes");
const inventoryRoutes = require("./routes/inventoryRoutes");
const reportRoutes = require("./routes/reportRoutes");

const app = express();
const PORT = process.env.PORT || 5000;

const allowedOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(",")
      .map((origin) => origin.trim())
      .filter(Boolean)
  : [];

// Middleware
app.use(
  cors(allowedOrigins.length > 0 ? { origin: allowedOrigins } : undefined)
);
app.use(express.json());

// Welcome route
app.get("/", (req, res) => {
  res.send("Welcome to Cafe Management System API!");
});

// Health check route
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "Cafe Management System backend is working!",
  });
});

// Public menu API routes
app.use("/api/menu", menuRoutes);

// Admin authentication routes
app.use("/api/admin", adminRoutes);

// Order API routes
app.use("/api/orders", orderRoutes);

// Inventory API routes
app.use("/api/inventory", inventoryRoutes);

// Reports & Analytics API routes
app.use("/api/reports", reportRoutes);

// Connect to MongoDB Atlas and start server
if (!process.env.MONGO_URI) {
  console.error("MONGO_URI environment variable is not set.");
  process.exit(1);
}

if (!process.env.JWT_SECRET) {
  console.warn("Warning: JWT_SECRET environment variable is not set.");
}

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("MongoDB Atlas connected successfully!");

    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
  })
  .catch((error) => {
    console.error("MongoDB connection failed:", error.message);
    process.exit(1);
  });
