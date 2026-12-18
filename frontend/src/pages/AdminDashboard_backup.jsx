import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiUrl } from "../config/api";

const API_URL = apiUrl("/api/menu");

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
  gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
  gap: "18px",
  width: "100%",
  margin: "30px 0",
  position: "relative",
  visibility: "visible",
  opacity: 1,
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
  visibility: "visible",
  opacity: 1,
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

const statisticNumberStyle = {
  display: "block",
  color: "#38241c",
  fontSize: "28px",
  fontWeight: 800,
  lineHeight: 1.3,
};

const statisticLabelStyle = {
  display: "block",
  marginTop: "4px",
  color: "#82766e",
  fontSize: "12px",
};

function StatisticCard({ icon, value, label }) {
  return (
    <div className="stat" style={statisticCardStyle}>
      <span className="stat-icon" style={statisticIconStyle}>
        {icon}
      </span>

      <div>
        <strong style={statisticNumberStyle}>{value}</strong>
        <span style={statisticLabelStyle}>{label}</span>
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const navigate = useNavigate();

  const [menuItems, setMenuItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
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

      if (response.status === 401) {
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

      if (response.status === 401) {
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

  return (
    <div className="app admin-dashboard-page">
      <header className="navbar">
        <Link className="brand" to="/admin/dashboard">
          <span className="brand-icon">☕</span>
          <span>
            <strong>Bean &amp; Bloom</strong>
            <small>ADMINISTRATION</small>
          </span>
        </Link>

        <nav className="nav-links">
          <Link className="nav-page-link active" to="/admin/dashboard">
            Dashboard
          </Link>

          <Link className="nav-page-link" to="/menu">
            Public Menu
          </Link>
        </nav>

        <button type="button" className="nav-button" onClick={logout}>
          Log Out
        </button>
      </header>

      <main>
        <section className="menu-section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">YOUR CAFE AT A GLANCE</span>

              <h1>
                Admin Dashboard<span>.</span>
              </h1>

              <p>Welcome, {username}. Manage your cafe menu here.</p>
            </div>

            <button
              type="button"
              className="outline-button"
              onClick={() =>
                document.getElementById("manage")?.scrollIntoView({
                  behavior: "smooth",
                })
              }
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

          {/* DASHBOARD STATISTICS */}
          <h2
            style={{
              color: "#38241c",
              fontSize: "24px",
              margin: "25px 0 10px",
            }}
          >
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

                  <span className="item-category">{item.category}</span>
                </div>

                <div className="menu-card-content">
                  <div className="item-title-row">
                    <h3>{item.name}</h3>

                    <strong className="item-price">
                      ₹{Number(item.price).toLocaleString("en-IN")}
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
                {editingId ? "Save Changes" : "Add to Menu"} <span>→</span>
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
      </main>

      <footer className="footer">
        <Link className="footer-brand" to="/admin/dashboard">
          ☕ Bean &amp; Bloom
        </Link>

        <p>A little warmth in every cup.</p>
        <span>Admin Dashboard</span>
      </footer>
    </div>
  );
}