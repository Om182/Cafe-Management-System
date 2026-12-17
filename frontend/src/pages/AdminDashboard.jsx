import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

const API_URL = "https://cafe-management-system-1-5s4v.onrender.com/api/menu";
const ORDERS_API_URL = "https://cafe-management-system-1-5s4v.onrender.com/api/orders";

const emptyForm = {
  name: "",
  description: "",
  price: "",
  category: "Coffee",
};

const categories = [
  "Coffee",
  "Tea",
  "Snacks",
  "Desserts",
  "Cold Drinks",
];

const orderStatuses = [
  "Pending",
  "Preparing",
  "Ready",
  "Completed",
  "Cancelled",
];

const categoryImages = {
  Coffee:
    "https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=900&q=85",
  Tea:
    "https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=900&q=85",
  Snacks:
    "https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=900&q=85",
  Desserts:
    "https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=900&q=85",
  "Cold Drinks":
    "https://images.unsplash.com/photo-1513558161293-cdaf765edfd4?auto=format&fit=crop&w=900&q=85",
};

const statisticsGridStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
  gap: "18px",
  width: "100%",
  margin: "25px 0",
};

const statisticCardStyle = {
  display: "flex",
  alignItems: "center",
  gap: "15px",
  minWidth: 0,
  padding: "22px",
  border: "1px solid #e9dfd5",
  borderRadius: "15px",
  backgroundColor: "#ffffff",
  color: "#38241c",
  boxShadow: "0 5px 18px rgba(56, 36, 28, 0.05)",
};

const statisticIconStyle = {
  display: "grid",
  placeItems: "center",
  flexShrink: 0,
  width: "45px",
  height: "45px",
  borderRadius: "12px",
  backgroundColor: "#f5e9dd",
  fontSize: "22px",
};

const orderCardStyle = {
  background: "#ffffff",
  border: "1px solid #e9dfd5",
  borderRadius: "15px",
  padding: "22px",
  boxShadow: "0 5px 18px rgba(56, 36, 28, 0.05)",
  minWidth: 0,
};

const orderControlStyle = {
  padding: "10px 12px",
  border: "1px solid #e0d3c6",
  borderRadius: "8px",
  background: "#ffffff",
  color: "#38241c",
  maxWidth: "100%",
};

function StatisticCard({ icon, value, label }) {
  return (
    <div className="stat" style={statisticCardStyle}>
      <span style={statisticIconStyle}>{icon}</span>
      <div>
        <strong className="statistic-number">{value}</strong>
        <span className="statistic-label">{label}</span>
      </div>
    </div>
  );
}

function formatDate(date) {
  if (!date) return "Date unavailable";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Date unavailable";
  }

  return parsedDate.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function formatPrice(price) {
  return `₹${Number(price || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function statusColor(status) {
  const colors = {
    Pending: { background: "#fff2d7", color: "#8a5a00" },
    Preparing: { background: "#e8edff", color: "#344da1" },
    Ready: { background: "#e2f5e8", color: "#216b3a" },
    Completed: { background: "#dff4ec", color: "#176749" },
    Cancelled: { background: "#fde8e7", color: "#a12f2a" },
  };

  return colors[status] || colors.Pending;
}

export default function AdminDashboard() {
  const navigate = useNavigate();

  const [menuItems, setMenuItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState("");
  const [orderSuccess, setOrderSuccess] = useState("");
  const [updatingOrderId, setUpdatingOrderId] = useState(null);
  const [statusDrafts, setStatusDrafts] = useState({});

  const [form, setForm] = useState({ ...emptyForm });
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");

  const token = localStorage.getItem("adminToken");
  const username = localStorage.getItem("adminUsername") || "Admin";

  const logout = useCallback(() => {
    localStorage.removeItem("adminToken");
    localStorage.removeItem("adminUsername");
    navigate("/admin", { replace: true });
  }, [navigate]);

  const loadMenuItems = useCallback(async () => {
    try {
      setError("");

      const response = await fetch(API_URL);

      if (!response.ok) {
        throw new Error("Failed to load menu items.");
      }

      const data = await response.json();

      if (!Array.isArray(data)) {
        throw new Error("The server returned an unexpected menu response.");
      }

      setMenuItems(data);
    } catch (err) {
      setError(
        err.message ||
          "Could not load menu items. Check that the backend is running."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const loadOrders = useCallback(async () => {
    if (!token) {
      logout();
      return;
    }

    setOrdersLoading(true);
    setOrdersError("");
    setOrderSuccess("");

    try {
      const response = await fetch(ORDERS_API_URL, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (response.status === 401 || response.status === 403) {
        logout();
        return;
      }

      if (!response.ok) {
        throw new Error(data.message || "Failed to load orders.");
      }

      if (!Array.isArray(data)) {
        throw new Error("The server returned an unexpected orders response.");
      }

      setOrders(data);

      setStatusDrafts((previous) => {
        const next = { ...previous };

        for (const order of data) {
          next[order._id] = order.status;
        }

        return next;
      });
    } catch (err) {
      setOrdersError(
        err.message || "Could not connect to the orders API."
      );
    } finally {
      setOrdersLoading(false);
    }
  }, [token, logout]);

  useEffect(() => {
    if (!token) {
      navigate("/admin", { replace: true });
      return;
    }

    loadMenuItems();
  }, [token, navigate, loadMenuItems]);

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function resetForm() {
    setForm({ ...emptyForm });
    setEditingId(null);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");

    const isEditing = editingId !== null;

    try {
      const response = await fetch(
        isEditing ? `${API_URL}/${editingId}` : API_URL,
        {
          method: isEditing ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            ...form,
            price: Number(form.price),
          }),
        }
      );

      const result = await response.json();

      if (response.status === 401 || response.status === 403) {
        logout();
        return;
      }

      if (!response.ok) {
        throw new Error(result.message || "Could not save menu item.");
      }

      setSuccess(
        isEditing
          ? "Menu item updated successfully!"
          : "Menu item added successfully!"
      );

      resetForm();
      await loadMenuItems();
    } catch (err) {
      setError(err.message || "Could not connect to the backend.");
    }
  }

  function handleEdit(item) {
    setEditingId(item._id);

    setForm({
      name: item.name,
      description: item.description || "",
      price: String(item.price),
      category: item.category,
    });

    setSuccess("");
    setError("");

    document.getElementById("manage")?.scrollIntoView({
      behavior: "smooth",
    });
  }

  async function handleDelete(id) {
    if (!window.confirm("Are you sure you want to delete this menu item?")) {
      return;
    }

    setError("");
    setSuccess("");

    try {
      const response = await fetch(`${API_URL}/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const result = await response.json();

      if (response.status === 401 || response.status === 403) {
        logout();
        return;
      }

      if (!response.ok) {
        throw new Error(result.message || "Failed to delete menu item.");
      }

      if (editingId === id) {
        resetForm();
      }

      setSuccess("Menu item deleted successfully!");
      await loadMenuItems();
    } catch (err) {
      setError(err.message || "Could not delete menu item.");
    }
  }

  async function updateOrderStatus(order) {
    const newStatus = statusDrafts[order._id];

    if (!newStatus || newStatus === order.status) {
      setOrderSuccess("This order already has that status.");
      return;
    }

    setOrdersError("");
    setOrderSuccess("");
    setUpdatingOrderId(order._id);

    try {
      const response = await fetch(
        `${ORDERS_API_URL}/${order._id}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ status: newStatus }),
        }
      );

      const result = await response.json();

      if (response.status === 401 || response.status === 403) {
        logout();
        return;
      }

      if (!response.ok) {
        throw new Error(result.message || "Could not update order status.");
      }

      const updatedOrder = result.order;

      if (!updatedOrder) {
        throw new Error("The server did not return the updated order.");
      }

      setOrders((previous) =>
        previous.map((item) =>
          item._id === order._id ? updatedOrder : item
        )
      );

      setStatusDrafts((previous) => ({
        ...previous,
        [order._id]: updatedOrder.status,
      }));

      setOrderSuccess(
        `Order status updated to ${updatedOrder.status}.`
      );
    } catch (err) {
      setOrdersError(
        err.message || "Could not update the order status."
      );
    } finally {
      setUpdatingOrderId(null);
    }
  }

  const filteredItems = menuItems.filter((item) => {
    const searchText = search.toLowerCase();

    const matchesSearch =
      (item.name || "").toLowerCase().includes(searchText) ||
      (item.description || "").toLowerCase().includes(searchText);

    const matchesCategory =
      selectedCategory === "All" || item.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  const availableCount = menuItems.filter(
    (item) => item.available
  ).length;

  const unavailableCount = menuItems.length - availableCount;

  const categoryCount = new Set(
    menuItems.map((item) => item.category)
  ).size;

  const pendingOrders = orders.filter(
    (order) => order.status === "Pending"
  ).length;

  const activeOrders = orders.filter(
    (order) => ["Pending", "Preparing", "Ready"].includes(order.status)
  ).length;

  const completedOrders = orders.filter(
    (order) => order.status === "Completed"
  ).length;

  const orderRevenue = orders
    .filter((order) => order.status !== "Cancelled")
    .reduce(
      (total, order) => total + Number(order.totalAmount || 0),
      0
    );

  function scrollToSection(id) {
    document.getElementById(id)?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }

  function openOrders() {
    scrollToSection("orders");
    loadOrders();
  }

  return (
    <div className="app admin-dashboard-page">
      <aside className="admin-sidebar">
        <Link className="sidebar-brand" to="/admin/dashboard">
          <span className="sidebar-brand-icon">☕</span>
          <span>
            <strong>Bean &amp; Bloom</strong>
            <small>ADMINISTRATION</small>
          </span>
        </Link>

        <p className="sidebar-label">WORKSPACE</p>

        <nav className="sidebar-nav" aria-label="Admin navigation">
          <button
            type="button"
            className="sidebar-link active"
            onClick={() => scrollToSection("dashboard")}
          >
            <span className="sidebar-icon">⌂</span>
            Dashboard
          </button>

          <button
            type="button"
            className="sidebar-link"
            onClick={() => scrollToSection("menu")}
          >
            <span className="sidebar-icon">☕</span>
            Menu Management
          </button>

          <button
            type="button"
            className="sidebar-link"
            onClick={openOrders}
          >
            <span className="sidebar-icon">▤</span>
            Orders
            <span className="sidebar-coming-soon">{orders.length}</span>
          </button>

          <Link to="/admin/inventory" className="sidebar-link">
            <span className="sidebar-icon">▦</span>
            Inventory
            <span className="sidebar-coming-soon">Manage</span>
          </Link>

          <Link to="/admin/reports" className="sidebar-link">
            <span className="sidebar-icon">▥</span>
            Reports
            <span className="sidebar-coming-soon">View</span>
          </Link>

          <Link to="/admin/billing" className="sidebar-link">
            <span className="sidebar-icon">▤</span>
            Billing &amp; Receipts
            <span className="sidebar-coming-soon">New</span>
          </Link>
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-user">
            <span className="sidebar-avatar">
              {username.charAt(0).toUpperCase()}
            </span>

            <span className="sidebar-user-info">
              <strong>{username}</strong>
              <small>Administrator</small>
            </span>
          </div>

          <button
            type="button"
            className="sidebar-logout"
            onClick={logout}
          >
            <span>↪</span> Log Out
          </button>

          <Link className="sidebar-public-link" to="/menu">
            View Public Menu ↗
          </Link>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <div>
            <span className="topbar-label">BEAN &amp; BLOOM / ADMIN</span>
            <p>Welcome back, {username}!</p>
          </div>

          <span className="admin-status">
            <span className="status-dot" />
            Admin Panel
          </span>
        </header>

        <main className="admin-content">
          <section className="menu-section" id="dashboard">
            <div className="section-heading">
              <div>
                <span className="eyebrow">YOUR CAFE AT A GLANCE</span>
                <h1>
                  Admin Dashboard<span>.</span>
                </h1>
                <p>Monitor your menu and manage your cafe.</p>
              </div>

              <button
                type="button"
                className="outline-button"
                onClick={() => scrollToSection("manage")}
              >
                + Add Menu Item
              </button>
            </div>

            {error && (
              <p className="error-message" role="alert">
                {error}
              </p>
            )}

            {success && (
              <p className="success-message" role="status">
                {success}
              </p>
            )}

            <h2 className="dashboard-section-title">
              Dashboard Statistics
            </h2>

            <div
              className="stats dashboard-stats"
              style={statisticsGridStyle}
            >
              <StatisticCard
                icon="☕"
                value={menuItems.length}
                label="Total Menu Items"
              />

              <StatisticCard
                icon="✓"
                value={availableCount}
                label="Available Items"
              />

              <StatisticCard
                icon="♡"
                value={categoryCount}
                label="Categories"
              />

              <StatisticCard
                icon="!"
                value={unavailableCount}
                label="Unavailable Items"
              />
            </div>

            <div style={statisticsGridStyle}>
              <StatisticCard
                icon="▤"
                value={orders.length}
                label="Total Orders Loaded"
              />

              <StatisticCard
                icon="◷"
                value={pendingOrders}
                label="Pending Orders"
              />

              <StatisticCard
                icon="✓"
                value={completedOrders}
                label="Completed Orders"
              />

              <StatisticCard
                icon="₹"
                value={formatPrice(orderRevenue)}
                label="Non-cancelled Order Value"
              />
            </div>

            <button
              type="button"
              className="outline-button"
              onClick={openOrders}
            >
              View and Manage Orders →
            </button>
          </section>

          <section className="menu-section" id="menu">
            <div className="section-heading">
              <div>
                <span className="eyebrow">YOUR CAFE COLLECTION</span>
                <h2>
                  Manage Menu<span>.</span>
                </h2>
                <p>Add new items or update existing favorites.</p>
              </div>
            </div>

            <div className="menu-tools">
              <input
                className="search-input"
                type="search"
                placeholder="Search menu items..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                aria-label="Search menu items"
              />

              <div className="category-list">
                {["All", ...categories].map((category) => (
                  <button
                    key={category}
                    type="button"
                    className={
                      selectedCategory === category
                        ? "category-button active"
                        : "category-button"
                    }
                    onClick={() => setSelectedCategory(category)}
                  >
                    {category}
                  </button>
                ))}
              </div>
            </div>

            {loading && (
              <p className="status-message">Loading menu...</p>
            )}

            {!loading && filteredItems.length === 0 && (
              <div className="empty-state">
                <span>☕</span>
                <h3>No menu items found</h3>
                <p>Try another search or category.</p>
              </div>
            )}

            <div className="menu-grid">
              {filteredItems.map((item, index) => (
                <article className="menu-card" key={item._id}>
                  <div className={`item-art item-art-${index % 4}`}>
                    <img
                      className="menu-item-image"
                      src={
                        categoryImages[item.category] ||
                        categoryImages.Coffee
                      }
                      alt={item.name}
                      loading="lazy"
                      onError={(event) => {
                        event.currentTarget.style.display = "none";
                      }}
                    />

                    <span className="item-category">
                      {item.category}
                    </span>
                  </div>

                  <div className="menu-card-content">
                    <div className="item-title-row">
                      <h3>{item.name}</h3>
                      <strong className="item-price">
                        {formatPrice(item.price)}
                      </strong>
                    </div>

                    <p className="item-description">
                      {item.description || "A delicious cafe favorite."}
                    </p>

                    <div className="item-footer">
                      <span
                        className={
                          item.available
                            ? "availability"
                            : "availability unavailable"
                        }
                      >
                        <span className="availability-dot" />
                        {item.available ? "Available" : "Unavailable"}
                      </span>

                      <div className="card-actions">
                        <button
                          type="button"
                          className="edit-button"
                          onClick={() => handleEdit(item)}
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          className="delete-button"
                          onClick={() => handleDelete(item._id)}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section className="menu-section" id="orders">
            <div className="section-heading">
              <div>
                <span className="eyebrow">CUSTOMER ORDERS</span>
                <h2>
                  Order Management<span>.</span>
                </h2>
                <p>
                  Review orders and keep customers updated on their status.
                </p>
              </div>

              <button
                type="button"
                className="outline-button"
                onClick={loadOrders}
                disabled={ordersLoading}
              >
                {ordersLoading ? "Loading..." : "↻ Refresh Orders"}
              </button>
            </div>

            <div style={statisticsGridStyle}>
              <StatisticCard
                icon="▤"
                value={orders.length}
                label="Total Orders"
              />

              <StatisticCard
                icon="◷"
                value={pendingOrders}
                label="Awaiting Preparation"
              />

              <StatisticCard
                icon="☕"
                value={activeOrders}
                label="Active Orders"
              />

              <StatisticCard
                icon="✓"
                value={completedOrders}
                label="Completed Orders"
              />
            </div>

            {ordersError && (
              <p className="error-message" role="alert">
                {ordersError}
              </p>
            )}

            {orderSuccess && (
              <p className="success-message" role="status">
                {orderSuccess}
              </p>
            )}

            {ordersLoading && (
              <p className="status-message">Loading customer orders...</p>
            )}

            {!ordersLoading && !ordersError && orders.length === 0 && (
              <div className="empty-state">
                <span>▤</span>
                <h3>No orders yet</h3>
                <p>
                  Customer orders will appear here after the first order
                  is placed.
                </p>
                <button
                  type="button"
                  className="outline-button"
                  onClick={loadOrders}
                >
                  Check Again
                </button>
              </div>
            )}

            <div
              style={{
                display: "grid",
                gridTemplateColumns:
                  "repeat(auto-fit, minmax(min(100%, 320px), 1fr))",
                gap: "18px",
                marginTop: "20px",
              }}
            >
              {orders.map((order) => {
                const currentDraft =
                  statusDrafts[order._id] || order.status;

                const colors = statusColor(order.status);

                return (
                  <article key={order._id} style={orderCardStyle}>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "flex-start",
                        gap: "12px",
                        flexWrap: "wrap",
                      }}
                    >
                      <div>
                        <span className="eyebrow">ORDER</span>
                        <h3
                          style={{
                            margin: "5px 0",
                            overflowWrap: "anywhere",
                          }}
                        >
                          #{String(order._id).slice(-8).toUpperCase()}
                        </h3>
                      </div>

                      <span
                        style={{
                          ...colors,
                          padding: "7px 11px",
                          borderRadius: "20px",
                          fontSize: "12px",
                          fontWeight: 700,
                        }}
                      >
                        {order.status}
                      </span>
                    </div>

                    <p style={{ margin: "12px 0 5px" }}>
                      <strong>Customer:</strong>{" "}
                      {order.customerName || "Guest"}
                    </p>

                    {order.customerPhone && (
                      <p style={{ margin: "5px 0" }}>
                        <strong>Phone:</strong> {order.customerPhone}
                      </p>
                    )}

                    <p
                      style={{
                        margin: "5px 0 15px",
                        color: "#806e62",
                        fontSize: "13px",
                      }}
                    >
                      {formatDate(order.createdAt)}
                    </p>

                    <div
                      style={{
                        borderTop: "1px solid #eee4db",
                        borderBottom: "1px solid #eee4db",
                        padding: "12px 0",
                      }}
                    >
                      <strong>Items ordered</strong>

                      {Array.isArray(order.items) &&
                      order.items.length > 0 ? (
                        <div style={{ marginTop: "10px" }}>
                          {order.items.map((item, index) => (
                            <div
                              key={`${order._id}-${index}`}
                              style={{
                                display: "flex",
                                justifyContent: "space-between",
                                gap: "12px",
                                margin: "9px 0",
                                fontSize: "14px",
                              }}
                            >
                              <span style={{ overflowWrap: "anywhere" }}>
                                {item.name} × {item.quantity}
                              </span>

                              <strong style={{ whiteSpace: "nowrap" }}>
                                {formatPrice(
                                  Number(item.price) *
                                    Number(item.quantity)
                                )}
                              </strong>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p>No item details available.</p>
                      )}
                    </div>

                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: "12px",
                        margin: "15px 0",
                      }}
                    >
                      <strong>Total amount</strong>
                      <strong
                        style={{
                          fontSize: "20px",
                          color: "#8b4f2d",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {formatPrice(order.totalAmount)}
                      </strong>
                    </div>

                    <label
                      style={{
                        display: "block",
                        fontWeight: 600,
                        fontSize: "13px",
                        marginBottom: "8px",
                      }}
                    >
                      Update order status
                    </label>

                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        gap: "8px",
                      }}
                    >
                      <select
                        aria-label={`Status for order ${order._id}`}
                        value={currentDraft}
                        onChange={(event) =>
                          setStatusDrafts((previous) => ({
                            ...previous,
                            [order._id]: event.target.value,
                          }))
                        }
                        style={{
                          ...orderControlStyle,
                          flex: "1 1 145px",
                        }}
                      >
                        {orderStatuses.map((status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        className="submit-button"
                        disabled={
                          updatingOrderId === order._id ||
                          currentDraft === order.status
                        }
                        onClick={() => updateOrderStatus(order)}
                      >
                        {updatingOrderId === order._id
                          ? "Saving..."
                          : "Save Status"}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          <section className="manage-section" id="manage">
            <div className="manage-intro">
              <span className="eyebrow">KEEP THINGS FRESH</span>

              <h2>
                {editingId ? "Update a Favorite" : "Add to Your Menu"}
              </h2>

              <p>
                {editingId
                  ? "Make your changes below and save."
                  : "Add something delicious to your cafe menu."}
              </p>

              <div className="manage-decoration">☕</div>
            </div>

            <form className="manage-form" onSubmit={handleSubmit}>
              <div className="form-row">
                <label>
                  Item Name *
                  <input
                    name="name"
                    placeholder="e.g. Caramel Latte"
                    value={form.name}
                    onChange={handleChange}
                    required
                  />
                </label>

                <label>
                  Category *
                  <select
                    name="category"
                    value={form.category}
                    onChange={handleChange}
                    required
                  >
                    {categories.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label>
                Description
                <textarea
                  name="description"
                  placeholder="Tell us what makes it special..."
                  value={form.description}
                  onChange={handleChange}
                  rows="3"
                />
              </label>

              <label>
                Price (₹) *
                <input
                  name="price"
                  type="number"
                  placeholder="e.g. 150"
                  value={form.price}
                  onChange={handleChange}
                  min="0"
                  step="0.01"
                  required
                />
              </label>

              <div className="form-actions">
                <button type="submit" className="submit-button">
                  {editingId ? "Save Changes" : "Add to Menu"}{" "}
                  <span>→</span>
                </button>

                {editingId && (
                  <button
                    type="button"
                    className="cancel-button"
                    onClick={resetForm}
                  >
                    Cancel Edit
                  </button>
                )}
              </div>
            </form>
          </section>

          <footer className="admin-footer">
            <Link to="/admin/dashboard">☕ Bean &amp; Bloom</Link>
            <p>A little warmth in every cup.</p>
          </footer>
        </main>
      </div>
    </div>
  );
}
