# Cafe Management System

A full-stack web application for managing the day-to-day operations of a cafe. The system provides a customer-facing menu and an admin dashboard for handling menu items, orders, inventory, billing, and reports.

Built with React, Express.js, Node.js, and MongoDB.

## Overview

The application separates the customer menu from the administrative interface. Customers can browse available menu items and place orders, while administrators can manage cafe operations from a dedicated dashboard.

## Features

- **Menu:** Browse menu items by category, with images, descriptions, and prices.
- **Admin authentication:** Login and access a protected dashboard.
- **Menu management:** Create, view, update, and delete menu items.
- **Order management:** View customer orders and manage their status.
- **Inventory:** Maintain inventory records.
- **Reports:** View cafe statistics and sales-related information.
- **Billing:** Access the billing and receipts interface.

## Tech Stack

| Layer | Technologies |
|---|---|
| Frontend | React, Vite, JavaScript, CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Authentication | Admin login with protected routes |
| Development Tools | VS Code, npm, Git |

## Project Structure

```text
Cafe-Management-System/
├── backend/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── server.js
│   └── package.json
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── pages/
│   │   ├── assets/
│   │   ├── App.jsx
│   │   └── App.css
│   └── package.json
├── .gitignore
└── README.md
```

## Getting Started

### Requirements

- Node.js and npm
- A MongoDB database, such as MongoDB Atlas
- Git

### 1. Clone the repository

```bash
git clone https://github.com/Om182/Cafe-Management-System.git
cd Cafe-Management-System
```

### 2. Set up the backend

```bash
cd backend
npm install
```

Create a `.env` file inside the `backend` directory:

```env
MONGO_URI=your_mongodb_connection_string
```

Replace the placeholder with your MongoDB connection string.

Start the server:

```bash
node server.js
```

The backend runs at `http://localhost:5000`.

### 3. Set up the frontend

Open a second terminal from the project root:

```bash
cd frontend
npm install
npm run dev
```

Open the local URL printed by Vite, usually `http://localhost:5173`.

### 4. Verify the backend

Visit `http://localhost:5000/api/health` to check whether the backend is responding.

## API Routes

| Route | Purpose |
|---|---|
| `/api/menu` | Menu operations |
| `/api/admin` | Admin authentication |
| `/api/orders` | Order operations |
| `/api/inventory` | Inventory operations |
| `/api/reports` | Reports and analytics |
| `/api/health` | Backend health check |

## Environment Variables

Keep database credentials and other secrets in environment variables. Do not commit `.env` files to the repository.

## Repository

[github.com/Om182/Cafe-Management-System](https://github.com/Om182/Cafe-Management-System)

## License

No license has been added to this project yet.
