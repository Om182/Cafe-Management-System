
import { useEffect, useMemo, useState } from "react";

const API_URL = "https://cafe-management-system-1-5s4v.onrender.com/api/menu";
const ORDERS_API_URL = "https://cafe-management-system-1-5s4v.onrender.com/api/orders";

const categories = [
  "All",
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
    ColdDrinks:
      "https://images.unsplash.com/photo-1513558161293-cdaf765edfd4?auto=format&fit=crop&w=900&q=85",
  };

const cartPanelStyle = {
  marginTop: "40px",
  padding: "clamp(18px, 4vw, 30px)",
  background: "#fffaf5",
  border: "1px solid #e9dfd5",
  borderRadius: "18px",
  color: "#38241c",
};

const fieldStyle = {
  width: "100%",
  padding: "12px 14px",
  border: "1px solid #dfd0c2",
  borderRadius: "9px",
  background: "#ffffff",
  color: "#38241c",
  font: "inherit",
  boxSizing: "border-box",
};

const primaryButtonStyle = {
  border: "none",
  borderRadius: "9px",
  padding: "12px 18px",
  background: "#70452d",
  color: "#ffffff",
  fontWeight: 700,
  cursor: "pointer",
};

const secondaryButtonStyle = {
  border: "1px solid #d9c6b5",
  borderRadius: "8px",
  padding: "8px 12px",
  background: "#ffffff",
  color: "#38241c",
  cursor: "pointer",
};

function formatPrice(price) {
  return `₹${Number(price || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function PublicMenu() {
  const [menuItems, setMenuItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");

  const [cart, setCart] = useState({});
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [orderError, setOrderError] = useState("");
  const [orderSuccess, setOrderSuccess] = useState("");

  useEffect(() => {
    async function loadMenu() {
      try {
        const response = await fetch(API_URL);

        if (!response.ok) {
          throw new Error("Failed to load menu.");
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
          throw new Error("The server returned an unexpected menu response.");
        }

        setMenuItems(data);
      } catch (err) {
        setError(
          err.message || "Could not load the menu. Please try again later."
        );
      } finally {
        setLoading(false);
      }
    }

    loadMenu();
  }, []);

  const filteredItems = menuItems.filter((item) => {
    const searchText = search.toLowerCase();

    const matchesSearch =
      (item.name || "").toLowerCase().includes(searchText) ||
      (item.description || "").toLowerCase().includes(searchText);

    const matchesCategory =
      selectedCategory === "All" ||
      item.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  const cartItems = useMemo(() => {
    return menuItems
      .filter((item) => Number(cart[item._id]) > 0)
      .map((item) => ({
        ...item,
        quantity: Number(cart[item._id]),
      }));
  }, [menuItems, cart]);

  const cartCount = cartItems.reduce(
    (total, item) => total + item.quantity,
    0
  );

  const cartTotal = cartItems.reduce(
    (total, item) => total + Number(item.price) * item.quantity,
    0
  );

  function addToCart(item) {
    if (item.available === false) return;

    setOrderError("");
    setOrderSuccess("");

    setCart((previous) => {
      const currentQuantity = Number(previous[item._id] || 0);

      if (currentQuantity >= 100) {
        setOrderError("You can order at most 100 of one item.");
        return previous;
      }

      return {
        ...previous,
        [item._id]: currentQuantity + 1,
      };
    });
  }

  function decreaseQuantity(itemId) {
    setOrderError("");
    setOrderSuccess("");

    setCart((previous) => {
      const currentQuantity = Number(previous[itemId] || 0);

      if (currentQuantity <= 1) {
        const next = { ...previous };
        delete next[itemId];
        return next;
      }

      return {
        ...previous,
        [itemId]: currentQuantity - 1,
      };
    });
  }

  function removeFromCart(itemId) {
    setOrderError("");
    setOrderSuccess("");

    setCart((previous) => {
      const next = { ...previous };
      delete next[itemId];
      return next;
    });
  }

  async function handlePlaceOrder(event) {
    event.preventDefault();

    setOrderError("");
    setOrderSuccess("");

    if (!customerName.trim()) {
      setOrderError("Please enter your name.");
      return;
    }

    if (cartItems.length === 0) {
      setOrderError("Please add at least one item to your cart.");
      return;
    }

    // Prevent ordering items that have become unavailable.
    const unavailableItem = cartItems.find(
      (item) => item.available === false
    );

    if (unavailableItem) {
      setOrderError(
        `${unavailableItem.name} is unavailable. Remove it from your cart.`
      );
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch(ORDERS_API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          items: cartItems.map((item) => ({
            menuItem: item._id,
            quantity: item.quantity,
          })),
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Could not place your order.");
      }

      const createdOrder = result.order;

      setOrderSuccess(
        createdOrder?._id
          ? `Your order has been placed successfully! Order reference: ${createdOrder._id.slice(-8).toUpperCase()}`
          : "Your order has been placed successfully!"
      );

      setCart({});
      setCustomerName("");
      setCustomerPhone("");
    } catch (err) {
      setOrderError(
        err.message ||
          "Could not connect to the server. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  function scrollToCart() {
    document.getElementById("customer-cart")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }

  return (
    <div className="app public-menu-page">
      <header className="navbar">
        <a className="brand" href="/menu">
          <span className="brand-icon">☕</span>
          <span>
            <strong>Bean &amp; Bloom</strong>
            <small>FRESHLY MADE, WITH LOVE</small>
          </span>
        </a>

        <nav
          className="nav-links"
          style={{
            display: "flex",
            alignItems: "center",
            gap: "16px",
          }}
        >
          <a className="nav-page-link active" href="/menu">
            Our Menu
          </a>

          <button
            type="button"
            onClick={scrollToCart}
            style={primaryButtonStyle}
          >
            🛒 Cart ({cartCount})
          </button>

          <a className="nav-page-link" href="/admin">
            Admin
          </a>
        </nav>
      </header>

      <main>
        <section className="hero" id="home">
          <div className="hero-content">
            <span className="eyebrow">
              YOUR DAILY CUP OF HAPPINESS
            </span>

            <h1>
              A little coffee,
              <br />
              a lot of <em>comfort.</em>
            </h1>

            <p>
              Discover your favorites, explore our menu, and make
              every coffee moment special.
            </p>

            <a className="hero-button" href="#menu">
              Explore Our Menu <span>→</span>
            </a>

            <div className="hero-note">
              <span>✦</span> Made with love, served with warmth
            </div>
          </div>

          <div className="hero-art">
            <img
              className="hero-photo"
              src={categoryImages.Coffee}
              alt="Freshly prepared coffee"
            />

            <div className="hero-photo-label">
              <span>✦</span> BREWED WITH LOVE
            </div>
          </div>
        </section>

        <section className="menu-section" id="menu">
          <div className="section-heading">
            <div>
              <span className="eyebrow">MADE FOR YOUR MOMENTS</span>
              <h2>
                Explore the Menu<span>.</span>
              </h2>
              <p>Your favorites, freshly listed in one place.</p>
            </div>
          </div>

          <div className="menu-tools">
            <input
              className="search-input"
              type="search"
              placeholder="Search your favorites..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search menu items"
            />

            <div className="category-list">
              {categories.map((category) => (
                <button
                  key={category}
                  className={
                    selectedCategory === category
                      ? "category-button active"
                      : "category-button"
                  }
                  onClick={() => setSelectedCategory(category)}
                  type="button"
                >
                  {category}
                </button>
              ))}
            </div>
          </div>

          {loading && (
            <p className="status-message">Loading your menu...</p>
          )}

          {error && (
            <p className="error-message" role="alert">
              {error}
            </p>
          )}

          {!loading && !error && filteredItems.length === 0 && (
            <div className="empty-state">
              <span>☕</span>
              <h3>No menu items found</h3>
              <p>Try another search or category.</p>
            </div>
          )}

          <div className="menu-grid">
            {filteredItems.map((item, index) => {
              const image =
                categoryImages[item.category] || categoryImages.Coffee;

              const quantity = Number(cart[item._id] || 0);
              const available = item.available !== false;

              return (
                <article className="menu-card" key={item._id}>
                  <div className={`item-art item-art-${index % 4}`}>
                    <img
                      className="menu-item-image"
                      src={image}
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
                          available
                            ? "availability"
                            : "availability unavailable"
                        }
                      >
                        <span className="availability-dot" />
                        {available ? "Available" : "Unavailable"}
                      </span>
                    </div>

                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "10px",
                        marginTop: "16px",
                      }}
                    >
                      {quantity > 0 ? (
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "10px",
                          }}
                        >
                          <button
                            type="button"
                            aria-label={`Decrease ${item.name} quantity`}
                            style={secondaryButtonStyle}
                            onClick={() => decreaseQuantity(item._id)}
                          >
                            −
                          </button>

                          <strong>{quantity}</strong>

                          <button
                            type="button"
                            aria-label={`Increase ${item.name} quantity`}
                            style={secondaryButtonStyle}
                            disabled={quantity >= 100 || !available}
                            onClick={() => addToCart(item)}
                          >
                            +
                          </button>
                        </div>
                      ) : (
                        <span
                          style={{
                            color: "#806e62",
                            fontSize: "13px",
                          }}
                        >
                          {available ? "Ready to order" : "Sold out"}
                        </span>
                      )}

                      <button
                        type="button"
                        style={{
                          ...primaryButtonStyle,
                          opacity: available ? 1 : 0.55,
                        }}
                        disabled={!available}
                        onClick={() => addToCart(item)}
                      >
                        {quantity > 0 ? "Add More +" : "Add to Cart"}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          <section id="customer-cart" style={cartPanelStyle}>
            <span className="eyebrow">YOUR CAFE FAVORITES</span>

            <h2 style={{ marginTop: "8px" }}>
              Your Cart<span>.</span>
            </h2>

            <p style={{ color: "#806e62" }}>
              {cartCount === 0
                ? "Your cart is empty. Add something delicious from the menu."
                : `${cartCount} item${cartCount === 1 ? "" : "s"} in your cart.`}
            </p>

            {cartItems.length > 0 && (
              <div style={{ marginTop: "22px" }}>
                {cartItems.map((item) => (
                  <div
                    key={item._id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "14px",
                      flexWrap: "wrap",
                      padding: "15px 0",
                      borderBottom: "1px solid #e9dfd5",
                    }}
                  >
                    <div style={{ flex: "1 1 150px" }}>
                      <strong>{item.name}</strong>
                      <p
                        style={{
                          margin: "5px 0",
                          fontSize: "14px",
                          color: "#806e62",
                        }}
                      >
                        {formatPrice(item.price)} each
                      </p>
                    </div>

                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "9px",
                      }}
                    >
                      <button
                        type="button"
                        style={secondaryButtonStyle}
                        aria-label={`Decrease ${item.name} quantity in cart`}
                        onClick={() => decreaseQuantity(item._id)}
                      >
                        −
                      </button>

                      <strong>{item.quantity}</strong>

                      <button
                        type="button"
                        style={secondaryButtonStyle}
                        aria-label={`Increase ${item.name} quantity in cart`}
                        disabled={item.quantity >= 100}
                        onClick={() => addToCart(item)}
                      >
                        +
                      </button>

                      <button
                        type="button"
                        style={{
                          ...secondaryButtonStyle,
                          color: "#a12f2a",
                        }}
                        onClick={() => removeFromCart(item._id)}
                      >
                        Remove
                      </button>
                    </div>

                    <strong style={{ whiteSpace: "nowrap" }}>
                      {formatPrice(Number(item.price) * item.quantity)}
                    </strong>
                  </div>
                ))}

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: "12px",
                    marginTop: "22px",
                    fontSize: "20px",
                  }}
                >
                  <strong>Estimated total</strong>
                  <strong>{formatPrice(cartTotal)}</strong>
                </div>

                <p
                  style={{
                    marginTop: "8px",
                    color: "#806e62",
                    fontSize: "13px",
                  }}
                >
                  The server calculates the final order total using the
                  current menu prices.
                </p>
              </div>
            )}

            {orderError && (
              <p
                className="error-message"
                role="alert"
                style={{ marginTop: "20px" }}
              >
                {orderError}
              </p>
            )}

            {orderSuccess && (
              <div
                role="status"
                style={{
                  marginTop: "20px",
                  padding: "16px",
                  borderRadius: "10px",
                  background: "#e5f5e9",
                  color: "#216b3a",
                  overflowWrap: "anywhere",
                }}
              >
                <strong>✓ Order placed!</strong>
                <p style={{ marginBottom: 0 }}>{orderSuccess}</p>
              </div>
            )}

            <form
              onSubmit={handlePlaceOrder}
              style={{
                display: "grid",
                gap: "16px",
                marginTop: "25px",
              }}
            >
              <h3 style={{ margin: 0 }}>Checkout Details</h3>

              <label style={{ display: "grid", gap: "7px" }}>
                Your Name *
                <input
                  style={fieldStyle}
                  type="text"
                  autoComplete="name"
                  placeholder="Enter your name"
                  value={customerName}
                  onChange={(event) => setCustomerName(event.target.value)}
                  maxLength={100}
                  required
                />
              </label>

              <label style={{ display: "grid", gap: "7px" }}>
                Phone Number (optional)
                <input
                  style={fieldStyle}
                  type="tel"
                  autoComplete="tel"
                  placeholder="Enter your phone number"
                  value={customerPhone}
                  onChange={(event) => setCustomerPhone(event.target.value)}
                  maxLength={25}
                />
              </label>

              <button
                type="submit"
                style={{
                  ...primaryButtonStyle,
                  justifySelf: "start",
                  opacity:
                    submitting || cartItems.length === 0 ? 0.6 : 1,
                }}
                disabled={submitting || cartItems.length === 0}
              >
                {submitting ? "Placing Order..." : "Place Order →"}
              </button>

              <p
                style={{
                  color: "#806e62",
                  fontSize: "12px",
                  margin: 0,
                }}
              >
                This submits your order to the cafe. Payment processing
                is not included yet.
              </p>
            </form>
          </section>
        </section>
      </main>

      <footer className="footer">
        <a className="footer-brand" href="/menu">
          ☕ Bean &amp; Bloom
        </a>
        <p>A little warmth in every cup.</p>
        <span>Made with ♥ for coffee lovers</span>
      </footer>
    </div>
  );
}
