
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

const API_URL = "https://cafe-management-system-1-5s4v.onrender.com/api/inventory";
const categories = [
  "Coffee & Tea",
  "Dairy",
  "Sweeteners",
  "Bakery",
  "Packaging",
  "Other",
];

const units = ["kg", "g", "L", "ml", "pieces", "packs"];

const emptyForm = {
  name: "",
  category: "Other",
  quantity: "0",
  unit: "pieces",
  minimumStock: "5",
  unitCost: "0",
  supplier: "",
  notes: "",
};

const styles = {
  page: {
    minHeight: "100vh",
    background: "#f7f4f0",
    color: "#38241c",
    fontFamily: "Arial, sans-serif",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "16px",
    flexWrap: "wrap",
    padding: "20px clamp(16px, 4vw, 42px)",
    background: "#fff",
    borderBottom: "1px solid #e9dfd5",
  },
  main: {
    maxWidth: "1400px",
    margin: "0 auto",
    padding: "30px clamp(16px, 4vw, 42px)",
  },
  button: {
    border: "none",
    borderRadius: "9px",
    padding: "11px 16px",
    background: "#70452d",
    color: "#fff",
    fontWeight: 700,
    cursor: "pointer",
  },
  secondary: {
    border: "1px solid #dfd0c2",
    borderRadius: "8px",
    padding: "9px 12px",
    background: "#fff",
    color: "#38241c",
    cursor: "pointer",
  },
  input: {
    width: "100%",
    boxSizing: "border-box",
    padding: "11px 12px",
    border: "1px solid #dfd0c2",
    borderRadius: "8px",
    background: "#fff",
    color: "#38241c",
    font: "inherit",
  },
  card: {
    background: "#fff",
    border: "1px solid #e9dfd5",
    borderRadius: "14px",
    padding: "20px",
    minWidth: 0,
  },
};

function formatCurrency(value) {
  return `₹${Number(value || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function isLowStock(item) {
  return Number(item.quantity) <= Number(item.minimumStock);
}

export default function InventoryManagement() {
  const navigate = useNavigate();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const logout = useCallback(() => {
    localStorage.removeItem("adminToken");
    localStorage.removeItem("adminUsername");
    navigate("/admin", { replace: true });
  }, [navigate]);

  const request = useCallback(
    async (url, options = {}) => {
      const token = localStorage.getItem("adminToken");

      if (!token) {
        logout();
        throw new Error("Your session has expired. Please log in again.");
      }

      const response = await fetch(url, {
        ...options,
        headers: {
          Authorization: `Bearer ${token}`,
          ...(options.body ? { "Content-Type": "application/json" } : {}),
          ...options.headers,
        },
      });

      const result = await response.json().catch(() => ({}));

      if (response.status === 401) {
        logout();
        throw new Error("Your session has expired. Please log in again.");
      }

      if (!response.ok) {
        throw new Error(result.message || "The request failed.");
      }

      return result;
    },
    [logout]
  );

  const loadInventory = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await request(API_URL);
      setItems(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Could not load inventory.");
    } finally {
      setLoading(false);
    }
  }, [request]);

  useEffect(() => {
    loadInventory();
  }, [loadInventory]);

  const filteredItems = useMemo(() => {
    const term = search.trim().toLowerCase();

    return items.filter((item) => {
      const matchesSearch =
        (item.name || "").toLowerCase().includes(term) ||
        (item.supplier || "").toLowerCase().includes(term);

      const matchesCategory =
        categoryFilter === "All" || item.category === categoryFilter;

      return matchesSearch && matchesCategory;
    });
  }, [items, search, categoryFilter]);

  const lowStockCount = items.filter(isLowStock).length;

  const totalStockValue = items.reduce(
    (sum, item) =>
      sum + Number(item.quantity || 0) * Number(item.unitCost || 0),
    0
  );

  function updateField(event) {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  }

  function openAddForm() {
    setEditingId(null);
    setForm({ ...emptyForm });
    setError("");
    setNotice("");
    setShowForm(true);
  }

  function openEditForm(item) {
    setEditingId(item._id);
    setForm({
      name: item.name || "",
      category: item.category || "Other",
      quantity: String(item.quantity ?? 0),
      unit: item.unit || "pieces",
      minimumStock: String(item.minimumStock ?? 5),
      unitCost: String(item.unitCost ?? 0),
      supplier: item.supplier || "",
      notes: item.notes || "",
    });
    setError("");
    setNotice("");
    setShowForm(true);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setNotice("");

    const quantity = Number(form.quantity);
    const minimumStock = Number(form.minimumStock);
    const unitCost = Number(form.unitCost);

    if (!form.name.trim()) {
      setError("Please enter an ingredient name.");
      return;
    }

    if (
      form.quantity.trim() === "" ||
      !Number.isFinite(quantity) ||
      quantity < 0
    ) {
      setError("Enter a valid quantity of zero or more.");
      return;
    }

    if (
      form.minimumStock.trim() === "" ||
      !Number.isFinite(minimumStock) ||
      minimumStock < 0
    ) {
      setError("Enter a valid minimum stock level of zero or more.");
      return;
    }

    if (
      form.unitCost.trim() === "" ||
      !Number.isFinite(unitCost) ||
      unitCost < 0
    ) {
      setError("Enter a valid unit cost of zero or more.");
      return;
    }

    const payload = {
      name: form.name.trim(),
      category: form.category,
      quantity,
      unit: form.unit,
      minimumStock,
      unitCost,
      supplier: form.supplier.trim(),
      notes: form.notes.trim(),
    };

    setSaving(true);

    try {
      if (editingId) {
        const result = await request(`${API_URL}/${editingId}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });

        setItems((previous) =>
          previous.map((item) =>
            item._id === editingId ? result.item : item
          )
        );

        setNotice("Inventory item updated successfully.");
      } else {
        const result = await request(API_URL, {
          method: "POST",
          body: JSON.stringify(payload),
        });

        setItems((previous) => [...previous, result.item]);
        setNotice("Inventory item added successfully.");
      }

      setShowForm(false);
      setEditingId(null);
      setForm({ ...emptyForm });
    } catch (err) {
      setError(err.message || "Could not save the inventory item.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(item) {
    const confirmed = window.confirm(
      `Delete "${item.name}" from inventory? This cannot be undone.`
    );

    if (!confirmed) return;

    setDeletingId(item._id);
    setError("");
    setNotice("");

    try {
      await request(`${API_URL}/${item._id}`, {
        method: "DELETE",
      });

      setItems((previous) =>
        previous.filter((entry) => entry._id !== item._id)
      );

      setNotice(`${item.name} was deleted from inventory.`);
    } catch (err) {
      setError(err.message || "Could not delete the inventory item.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div style={styles.page}>
      <header style={styles.header}>
        <div>
          <div style={{ fontSize: "24px", fontWeight: 800 }}>
            ☕ Bean &amp; Bloom
          </div>
          <div style={{ fontSize: "12px", color: "#806e62", marginTop: 4 }}>
            INVENTORY MANAGEMENT
          </div>
        </div>

        <div
          style={{
            display: "flex",
            gap: "10px",
            alignItems: "center",
            flexWrap: "wrap",
          }}
        >
          <Link
            to="/admin/dashboard"
            style={{
              color: "#70452d",
              fontWeight: 700,
              textDecoration: "none",
            }}
          >
            ← Admin Dashboard
          </Link>

          <Link
            to="/menu"
            style={{
              color: "#70452d",
              textDecoration: "none",
            }}
          >
            Customer Menu
          </Link>

          <button type="button" style={styles.secondary} onClick={logout}>
            Logout
          </button>
        </div>
      </header>

      <main style={styles.main}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: "18px",
            flexWrap: "wrap",
            marginBottom: "26px",
          }}
        >
          <div>
            <p
              style={{
                color: "#9b6a43",
                fontWeight: 700,
                letterSpacing: "1.5px",
                fontSize: "12px",
              }}
            >
              STOCK CONTROL
            </p>
            <h1 style={{ margin: "8px 0", fontSize: "clamp(26px, 4vw, 36px)" }}>
              Inventory Management
            </h1>
            <p style={{ color: "#806e62", margin: 0 }}>
              Track ingredients, monitor stock, and manage supplies.
            </p>
          </div>

          <button type="button" style={styles.button} onClick={openAddForm}>
            + Add Ingredient
          </button>
        </div>

        {error && (
          <div
            role="alert"
            style={{
              padding: "14px",
              marginBottom: "18px",
              borderRadius: "9px",
              background: "#fde8e7",
              color: "#9f2525",
              overflowWrap: "anywhere",
            }}
          >
            {error}
          </div>
        )}

        {notice && (
          <div
            role="status"
            style={{
              padding: "14px",
              marginBottom: "18px",
              borderRadius: "9px",
              background: "#e5f5e9",
              color: "#216b3a",
              overflowWrap: "anywhere",
            }}
          >
            {notice}
          </div>
        )}

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
            gap: "16px",
            marginBottom: "26px",
          }}
        >
          <div style={styles.card}>
            <div style={{ color: "#806e62", fontSize: "14px" }}>
              Total Ingredients
            </div>
            <div style={{ fontSize: "30px", fontWeight: 800, marginTop: 10 }}>
              {items.length}
            </div>
          </div>

          <div style={styles.card}>
            <div style={{ color: "#806e62", fontSize: "14px" }}>
              Low / Out of Stock
            </div>
            <div
              style={{
                fontSize: "30px",
                fontWeight: 800,
                color: lowStockCount ? "#b45309" : "#216b3a",
                marginTop: 10,
              }}
            >
              {lowStockCount}
            </div>
          </div>

          <div style={styles.card}>
            <div style={{ color: "#806e62", fontSize: "14px" }}>
              Total Stock Value
            </div>
            <div style={{ fontSize: "26px", fontWeight: 800, marginTop: 10 }}>
              {formatCurrency(totalStockValue)}
            </div>
          </div>
        </div>

        {lowStockCount > 0 && (
          <div
            style={{
              padding: "16px",
              marginBottom: "22px",
              borderRadius: "10px",
              background: "#fff0d9",
              border: "1px solid #f2d09a",
              color: "#7c4612",
            }}
          >
            <strong>⚠ Low-stock alert</strong>
            <p style={{ margin: "6px 0 0" }}>
              {lowStockCount} ingredient{lowStockCount === 1 ? "" : "s"}{" "}
              {lowStockCount === 1 ? "has" : "have"} reached or fallen below
              the minimum stock level.
            </p>
          </div>
        )}

        <section style={styles.card}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "14px",
              flexWrap: "wrap",
              marginBottom: "20px",
            }}
          >
            <h2 style={{ margin: 0, fontSize: "21px" }}>Ingredient Stock</h2>

            <button
              type="button"
              style={styles.secondary}
              onClick={loadInventory}
              disabled={loading}
            >
              {loading ? "Refreshing..." : "↻ Refresh"}
            </button>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
              gap: "12px",
              marginBottom: "20px",
            }}
          >
            <input
              style={styles.input}
              type="search"
              placeholder="Search ingredients or suppliers..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search inventory"
            />

            <select
              style={styles.input}
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
              aria-label="Filter by category"
            >
              <option value="All">All categories</option>
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>

          {loading ? (
            <p style={{ color: "#806e62" }}>Loading inventory...</p>
          ) : filteredItems.length === 0 ? (
            <div
              style={{
                padding: "36px 16px",
                textAlign: "center",
                background: "#fffaf5",
                borderRadius: "10px",
              }}
            >
              <div style={{ fontSize: "34px" }}>📦</div>
              <h3>No inventory items found</h3>
              <p style={{ color: "#806e62" }}>
                Add your first ingredient or change your search filters.
              </p>
              {items.length === 0 && (
                <button
                  type="button"
                  style={styles.button}
                  onClick={openAddForm}
                >
                  + Add First Ingredient
                </button>
              )}
            </div>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table
                style={{
                  width: "100%",
                  minWidth: "850px",
                  borderCollapse: "collapse",
                  textAlign: "left",
                }}
              >
                <thead>
                  <tr style={{ background: "#fffaf5" }}>
                    {[
                      "Ingredient",
                      "Category",
                      "Stock",
                      "Min. Stock",
                      "Unit Cost",
                      "Supplier",
                      "Status",
                      "Actions",
                    ].map((heading) => (
                      <th
                        key={heading}
                        style={{
                          padding: "13px 12px",
                          borderBottom: "1px solid #e9dfd5",
                          fontSize: "12px",
                          color: "#806e62",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {filteredItems.map((item) => {
                    const low = isLowStock(item);

                    return (
                      <tr key={item._id}>
                        <td
                          style={{
                            padding: "15px 12px",
                            borderBottom: "1px solid #f0e9e2",
                            fontWeight: 700,
                          }}
                        >
                          {item.name}
                        </td>
                        <td
                          style={{
                            padding: "15px 12px",
                            borderBottom: "1px solid #f0e9e2",
                          }}
                        >
                          {item.category}
                        </td>
                        <td
                          style={{
                            padding: "15px 12px",
                            borderBottom: "1px solid #f0e9e2",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {item.quantity} {item.unit}
                        </td>
                        <td
                          style={{
                            padding: "15px 12px",
                            borderBottom: "1px solid #f0e9e2",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {item.minimumStock} {item.unit}
                        </td>
                        <td
                          style={{
                            padding: "15px 12px",
                            borderBottom: "1px solid #f0e9e2",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {formatCurrency(item.unitCost)}
                        </td>
                        <td
                          style={{
                            padding: "15px 12px",
                            borderBottom: "1px solid #f0e9e2",
                          }}
                        >
                          {item.supplier || "—"}
                        </td>
                        <td
                          style={{
                            padding: "15px 12px",
                            borderBottom: "1px solid #f0e9e2",
                          }}
                        >
                          <span
                            style={{
                              display: "inline-block",
                              padding: "6px 9px",
                              borderRadius: "20px",
                              fontSize: "12px",
                              fontWeight: 700,
                              background: low ? "#fff0d9" : "#e5f5e9",
                              color: low ? "#9a570d" : "#216b3a",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {low ? "Low Stock" : "In Stock"}
                          </span>
                        </td>
                        <td
                          style={{
                            padding: "15px 12px",
                            borderBottom: "1px solid #f0e9e2",
                          }}
                        >
                          <div style={{ display: "flex", gap: "8px" }}>
                            <button
                              type="button"
                              style={styles.secondary}
                              onClick={() => openEditForm(item)}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              style={{
                                ...styles.secondary,
                                color: "#a12f2a",
                              }}
                              disabled={deletingId === item._id}
                              onClick={() => handleDelete(item)}
                            >
                              {deletingId === item._id
                                ? "Deleting..."
                                : "Delete"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {showForm && (
          <div
            onMouseDown={(event) => {
              if (event.target === event.currentTarget && !saving) {
                setShowForm(false);
              }
            }}
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 1000,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "16px",
              background: "rgba(35, 23, 17, 0.55)",
              overflowY: "auto",
            }}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="inventory-form-title"
              style={{
                width: "100%",
                maxWidth: "650px",
                maxHeight: "90vh",
                overflowY: "auto",
                background: "#fff",
                borderRadius: "16px",
                padding: "24px",
                boxSizing: "border-box",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "12px",
                  marginBottom: "20px",
                }}
              >
                <h2 id="inventory-form-title" style={{ margin: 0 }}>
                  {editingId ? "Edit Ingredient" : "Add Ingredient"}
                </h2>
                <button
                  type="button"
                  style={styles.secondary}
                  disabled={saving}
                  onClick={() => setShowForm(false)}
                  aria-label="Close form"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleSubmit}>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                    gap: "16px",
                  }}
                >
                  <label style={{ display: "grid", gap: "7px" }}>
                    Ingredient Name *
                    <input
                      style={styles.input}
                      name="name"
                      value={form.name}
                      onChange={updateField}
                      maxLength={100}
                      placeholder="e.g. Coffee Beans"
                      required
                    />
                  </label>

                  <label style={{ display: "grid", gap: "7px" }}>
                    Category *
                    <select
                      style={styles.input}
                      name="category"
                      value={form.category}
                      onChange={updateField}
                      required
                    >
                      {categories.map((category) => (
                        <option key={category} value={category}>
                          {category}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label style={{ display: "grid", gap: "7px" }}>
                    Quantity *
                    <input
                      style={styles.input}
                      type="number"
                      name="quantity"
                      value={form.quantity}
                      onChange={updateField}
                      min="0"
                      step="any"
                      required
                    />
                  </label>

                  <label style={{ display: "grid", gap: "7px" }}>
                    Unit *
                    <select
                      style={styles.input}
                      name="unit"
                      value={form.unit}
                      onChange={updateField}
                      required
                    >
                      {units.map((unit) => (
                        <option key={unit} value={unit}>
                          {unit}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label style={{ display: "grid", gap: "7px" }}>
                    Minimum Stock *
                    <input
                      style={styles.input}
                      type="number"
                      name="minimumStock"
                      value={form.minimumStock}
                      onChange={updateField}
                      min="0"
                      step="any"
                      required
                    />
                  </label>

                  <label style={{ display: "grid", gap: "7px" }}>
                    Cost per Unit (₹) *
                    <input
                      style={styles.input}
                      type="number"
                      name="unitCost"
                      value={form.unitCost}
                      onChange={updateField}
                      min="0"
                      step="any"
                      required
                    />
                  </label>

                  <label style={{ display: "grid", gap: "7px" }}>
                    Supplier
                    <input
                      style={styles.input}
                      name="supplier"
                      value={form.supplier}
                      onChange={updateField}
                      maxLength={150}
                      placeholder="Supplier name"
                    />
                  </label>

                  <label style={{ display: "grid", gap: "7px" }}>
                    Notes
                    <input
                      style={styles.input}
                      name="notes"
                      value={form.notes}
                      onChange={updateField}
                      maxLength={500}
                      placeholder="Optional notes"
                    />
                  </label>
                </div>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "flex-end",
                    gap: "10px",
                    flexWrap: "wrap",
                    marginTop: "24px",
                  }}
                >
                  <button
                    type="button"
                    style={styles.secondary}
                    disabled={saving}
                    onClick={() => setShowForm(false)}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    style={{
                      ...styles.button,
                      opacity: saving ? 0.6 : 1,
                    }}
                    disabled={saving}
                  >
                    {saving
                      ? "Saving..."
                      : editingId
                        ? "Save Changes"
                        : "Add Ingredient"}
                  </button>
                </div>
              </form>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
    
