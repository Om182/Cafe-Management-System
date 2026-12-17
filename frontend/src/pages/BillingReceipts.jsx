import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

const ORDERS_API_URL = "https://cafe-management-system-1-5s4v.onrender.com/api/orders";

function formatCurrency(amount) {
  return `₹${Number(amount || 0).toFixed(2)}`;
}

function formatDate(dateValue) {
  if (!dateValue) return "Date unavailable";

  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getReceiptNumber(order) {
  const id = order?._id || order?.id || "";
  return id ? id.slice(-8).toUpperCase() : "N/A";
}

function BillingReceipts() {
  const navigate = useNavigate();

  const [orders, setOrders] = useState([]);
  const [selectedOrderId, setSelectedOrderId] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadOrders = useCallback(async () => {
    const token = localStorage.getItem("adminToken");

    if (!token) {
      navigate("/admin", { replace: true });
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await fetch(ORDERS_API_URL, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.status === 401 || response.status === 403) {
        localStorage.removeItem("adminToken");
        localStorage.removeItem("adminUsername");
        navigate("/admin", { replace: true });
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to load orders.");
      }

      if (!Array.isArray(data)) {
        throw new Error("The server returned an unexpected orders response.");
      }

      setOrders(data);

      setSelectedOrderId((currentId) => {
        if (currentId && data.some((order) => order._id === currentId)) {
          return currentId;
        }

        return data[0]?._id || "";
      });
    } catch (err) {
      setError(err.message || "Could not connect to the server.");
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const filteredOrders = useMemo(() => {
    const search = searchTerm.trim().toLowerCase();

    if (!search) return orders;

    return orders.filter((order) => {
      const receiptNumber = getReceiptNumber(order).toLowerCase();
      const customerName = (order.customerName || "").toLowerCase();
      const customerPhone = String(order.customerPhone || "").toLowerCase();
      const status = (order.status || "").toLowerCase();

      return (
        receiptNumber.includes(search) ||
        customerName.includes(search) ||
        customerPhone.includes(search) ||
        status.includes(search)
      );
    });
  }, [orders, searchTerm]);

  const selectedOrder = orders.find(
    (order) => order._id === selectedOrderId
  );

  const items = Array.isArray(selectedOrder?.items)
    ? selectedOrder.items
    : [];

  const subtotal = items.reduce((sum, item) => {
    const quantity = Number(item.quantity || 0);
    const price = Number(item.price || 0);

    return sum + quantity * price;
  }, 0);

  const total = Number.isFinite(Number(selectedOrder?.totalAmount))
    ? Number(selectedOrder.totalAmount)
    : subtotal;

  function handlePrint() {
    if (!selectedOrder) return;
    window.print();
  }

  return (
    <div className="billing-page">
      <style>{`
        .billing-page {
          min-height: 100vh;
          padding: 28px;
          background: #f5f3ef;
          color: #29251f;
          font-family: Arial, sans-serif;
        }

        .billing-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 16px;
          margin-bottom: 24px;
        }

        .billing-header h1 {
          margin: 0 0 6px;
          font-size: 28px;
        }

        .billing-subtitle {
          margin: 0;
          color: #777067;
        }

        .billing-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
        }

        .billing-button {
          border: none;
          border-radius: 8px;
          padding: 11px 16px;
          cursor: pointer;
          font-weight: 600;
          font-size: 14px;
        }

        .billing-button.primary {
          background: #6f432b;
          color: white;
        }

        .billing-button.secondary {
          background: white;
          color: #47382e;
          border: 1px solid #ded6ce;
        }

        .billing-layout {
          display: grid;
          grid-template-columns: minmax(260px, 350px) minmax(0, 1fr);
          gap: 22px;
          align-items: start;
        }

        .billing-panel {
          background: white;
          border: 1px solid #e9e2da;
          border-radius: 14px;
          padding: 20px;
          box-shadow: 0 4px 18px rgba(50, 35, 20, 0.04);
        }

        .billing-panel h2 {
          margin: 0 0 16px;
          font-size: 18px;
        }

        .billing-search {
          width: 100%;
          box-sizing: border-box;
          padding: 11px 12px;
          margin-bottom: 16px;
          border: 1px solid #ded6ce;
          border-radius: 8px;
          font-size: 14px;
          outline-color: #8d6042;
        }

        .billing-order-list {
          display: grid;
          gap: 10px;
          max-height: 620px;
          overflow-y: auto;
        }

        .billing-order {
          width: 100%;
          text-align: left;
          padding: 13px;
          border: 1px solid #e7dfd7;
          border-radius: 9px;
          background: #fff;
          cursor: pointer;
          color: inherit;
        }

        .billing-order.selected {
          border-color: #805239;
          background: #fbf4ee;
          box-shadow: 0 0 0 1px #805239;
        }

        .billing-order-top {
          display: flex;
          justify-content: space-between;
          gap: 10px;
          margin-bottom: 7px;
          font-weight: 700;
        }

        .billing-order small {
          display: block;
          margin-top: 5px;
          color: #777067;
        }

        .billing-status {
          display: inline-block;
          border-radius: 20px;
          padding: 4px 8px;
          background: #f0ece6;
          color: #5b4a3c;
          font-size: 11px;
          font-weight: 700;
        }

        .billing-receipt {
          max-width: 760px;
          margin: 0 auto;
          padding: 34px;
          border: 1px solid #eee5db;
          border-radius: 12px;
          background: white;
        }

        .receipt-brand {
          text-align: center;
          padding-bottom: 22px;
          border-bottom: 1px dashed #cfc5b9;
        }

        .receipt-brand h2 {
          margin: 0 0 7px;
          color: #6f432b;
          font-size: 29px;
        }

        .receipt-brand p {
          margin: 4px 0;
          color: #766d63;
          font-size: 13px;
        }

        .receipt-title {
          margin: 20px 0;
          text-align: center;
          font-size: 17px;
          letter-spacing: 2px;
        }

        .receipt-details {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
          margin-bottom: 24px;
          font-size: 13px;
        }

        .receipt-details p {
          margin: 5px 0;
          overflow-wrap: anywhere;
        }

        .receipt-table {
          width: 100%;
          border-collapse: collapse;
          font-size: 13px;
        }

        .receipt-table th,
        .receipt-table td {
          padding: 12px 6px;
          border-bottom: 1px solid #eee7df;
          text-align: left;
        }

        .receipt-table th {
          background: #faf7f3;
          color: #574638;
        }

        .receipt-table .number {
          text-align: right;
          white-space: nowrap;
        }

        .receipt-total {
          max-width: 300px;
          margin: 20px 0 0 auto;
        }

        .receipt-total-row {
          display: flex;
          justify-content: space-between;
          gap: 15px;
          padding: 7px 0;
          font-size: 14px;
        }

        .receipt-total-row.grand-total {
          margin-top: 8px;
          padding-top: 14px;
          border-top: 2px solid #6f432b;
          font-size: 20px;
          font-weight: 700;
          color: #6f432b;
        }

        .receipt-footer {
          margin-top: 30px;
          padding-top: 18px;
          border-top: 1px dashed #cfc5b9;
          text-align: center;
          color: #766d63;
          font-size: 13px;
        }

        .billing-message {
          padding: 18px;
          border-radius: 9px;
          background: #fff;
          color: #766d63;
          line-height: 1.5;
        }

        .billing-error {
          color: #a52c2c;
          background: #fff0f0;
        }

        @media (max-width: 900px) {
          .billing-layout {
            grid-template-columns: 1fr;
          }

          .billing-order-list {
            max-height: 300px;
          }
        }

        @media (max-width: 600px) {
          .billing-page {
            padding: 14px;
          }

          .billing-panel {
            padding: 14px;
          }

          .billing-receipt {
            padding: 18px 12px;
          }

          .receipt-details {
            grid-template-columns: 1fr;
          }

          .receipt-table {
            font-size: 11px;
          }

          .receipt-table th,
          .receipt-table td {
            padding: 9px 3px;
          }
        }

        @media print {
          @page {
            size: auto;
            margin: 12mm;
          }

          body * {
            visibility: hidden !important;
          }

          #receipt-print-area,
          #receipt-print-area * {
            visibility: visible !important;
          }

          #receipt-print-area {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            max-width: none !important;
            margin: 0 !important;
            padding: 0 !important;
            border: none !important;
            border-radius: 0 !important;
            box-shadow: none !important;
            color: #000 !important;
            background: #fff !important;
          }

          .no-print {
            display: none !important;
          }

          .receipt-table th {
            background: #f2f2f2 !important;
            print-color-adjust: exact;
            -webkit-print-color-adjust: exact;
          }
        }
      `}</style>

      <div className="billing-header no-print">
        <div>
          <h1>Billing &amp; Receipts</h1>
          <p className="billing-subtitle">
            Select an order to preview and print its customer receipt.
          </p>
        </div>

        <div className="billing-actions">
          <button
            className="billing-button secondary"
            onClick={() => navigate("/admin/dashboard")}
          >
            Back to Dashboard
          </button>

          <button
            className="billing-button secondary"
            onClick={loadOrders}
            disabled={loading}
          >
            {loading ? "Loading..." : "Refresh Orders"}
          </button>

          <button
            className="billing-button primary"
            onClick={handlePrint}
            disabled={!selectedOrder || loading}
          >
            Print Receipt
          </button>
        </div>
      </div>

      {error && (
        <div className="billing-message billing-error no-print">
          <p>{error}</p>
          <button
            className="billing-button secondary"
            onClick={loadOrders}
          >
            Try Again
          </button>
        </div>
      )}

      {loading ? (
        <div className="billing-message">Loading orders...</div>
      ) : (
        <div className="billing-layout">
          <section className="billing-panel no-print">
            <h2>Select an Order</h2>

            <input
              className="billing-search"
              type="search"
              placeholder="Search by order number, name, phone..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />

            <div className="billing-order-list">
              {filteredOrders.length === 0 ? (
                <div className="billing-message">
                  No matching orders found.
                </div>
              ) : (
                filteredOrders.map((order) => (
                  <button
                    key={order._id}
                    className={`billing-order ${
                      selectedOrderId === order._id ? "selected" : ""
                    }`}
                    onClick={() => setSelectedOrderId(order._id)}
                  >
                    <div className="billing-order-top">
                      <span>#{getReceiptNumber(order)}</span>
                      <span>
                        {formatCurrency(order.totalAmount)}
                      </span>
                    </div>

                    <div>{order.customerName || "Customer"}</div>

                    <small>{formatDate(order.createdAt)}</small>

                    <small>{order.customerPhone || "No phone provided"}</small>

                    <small>
                      <span className="billing-status">
                        {order.status || "Pending"}
                      </span>
                    </small>
                  </button>
                ))
              )}
            </div>
          </section>

          <section className="billing-panel">
            {!selectedOrder ? (
              <div className="billing-message">
                {orders.length === 0
                  ? "No orders are available yet. Create a customer order first, then refresh this page."
                  : "Select an order from the list to preview its receipt."}
              </div>
            ) : (
              <div id="receipt-print-area" className="billing-receipt">
                <div className="receipt-brand">
                  <h2>Bean &amp; Bloom</h2>
                  <p>Cafe Management System</p>
                  <p>Customer Receipt</p>
                </div>

                <h3 className="receipt-title">ORDER RECEIPT</h3>

                <div className="receipt-details">
                  <div>
                    <p>
                      <strong>Receipt No:</strong>{" "}
                      #{getReceiptNumber(selectedOrder)}
                    </p>
                    <p>
                      <strong>Date:</strong>{" "}
                      {formatDate(selectedOrder.createdAt)}
                    </p>
                  </div>

                  <div>
                    <p>
                      <strong>Customer:</strong>{" "}
                      {selectedOrder.customerName || "Walk-in Customer"}
                    </p>
                    <p>
                      <strong>Phone:</strong>{" "}
                      {selectedOrder.customerPhone || "Not provided"}
                    </p>
                    <p>
                      <strong>Order Status:</strong>{" "}
                      {selectedOrder.status || "Pending"}
                    </p>
                  </div>
                </div>

                <table className="receipt-table">
                  <thead>
                    <tr>
                      <th>Item</th>
                      <th className="number">Qty</th>
                      <th className="number">Price</th>
                      <th className="number">Amount</th>
                    </tr>
                  </thead>

                  <tbody>
                    {items.map((item, index) => {
                      const quantity = Number(item.quantity || 0);
                      const price = Number(item.price || 0);

                      return (
                        <tr key={item._id || `${item.name}-${index}`}>
                          <td>{item.name || "Menu Item"}</td>
                          <td className="number">{quantity}</td>
                          <td className="number">
                            {formatCurrency(price)}
                          </td>
                          <td className="number">
                            {formatCurrency(quantity * price)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>

                <div className="receipt-total">
                  <div className="receipt-total-row">
                    <span>Subtotal</span>
                    <span>{formatCurrency(subtotal)}</span>
                  </div>

                  <div className="receipt-total-row grand-total">
                    <span>Total</span>
                    <span>{formatCurrency(total)}</span>
                  </div>
                </div>

                <div className="receipt-footer">
                  <p>Thank you for visiting Bean &amp; Bloom!</p>
                  <p>We hope to serve you again soon.</p>
                </div>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

export default BillingReceipts;
