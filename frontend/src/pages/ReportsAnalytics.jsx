
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

const API_URL = "https://cafe-management-system-1-5s4v.onrender.com/api/reports";

const formatCurrency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

const todayString = () => {
  const date = new Date();
  const localDate = new Date(
    date.getTime() - date.getTimezoneOffset() * 60000
  );
  return localDate.toISOString().slice(0, 10);
};

const initialSummary = {
  totalOrders: 0,
  completedOrders: 0,
  pendingOrders: 0,
  cancelledOrders: 0,
  totalRevenue: 0,
  averageOrderValue: 0,
};

const styles = {
  page: {
    minHeight: "100vh",
    background: "#f7f7fb",
    color: "#20202a",
    fontFamily: "Inter, Arial, sans-serif",
  },
  header: {
    background: "#ffffff",
    borderBottom: "1px solid #e9e9ef",
    padding: "20px 5%",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 16,
  },
  brand: {
    fontSize: 22,
    fontWeight: 800,
    color: "#603c2c",
    margin: 0,
  },
  subtitle: {
    color: "#777783",
    fontSize: 13,
    marginTop: 5,
  },
  nav: {
    display: "flex",
    gap: 10,
    alignItems: "center",
    flexWrap: "wrap",
  },
  link: {
    textDecoration: "none",
    color: "#603c2c",
    fontWeight: 600,
    fontSize: 14,
    padding: "10px 13px",
    borderRadius: 9,
    background: "#f5eee9",
  },
  main: {
    maxWidth: 1400,
    margin: "0 auto",
    padding: "30px 5%",
  },
  heading: {
    fontSize: 29,
    margin: "0 0 8px",
    fontWeight: 800,
  },
  description: {
    color: "#777783",
    margin: "0 0 25px",
    lineHeight: 1.6,
  },
  filters: {
    background: "#ffffff",
    border: "1px solid #e9e9ef",
    borderRadius: 14,
    padding: 18,
    display: "flex",
    gap: 14,
    alignItems: "end",
    flexWrap: "wrap",
    marginBottom: 24,
  },
  field: {
    display: "flex",
    flexDirection: "column",
    gap: 7,
    fontSize: 13,
    fontWeight: 600,
    color: "#555563",
  },
  input: {
    padding: "11px 12px",
    border: "1px solid #dedee7",
    borderRadius: 8,
    background: "#ffffff",
    fontSize: 14,
    minWidth: 160,
  },
  button: {
    padding: "11px 16px",
    border: "none",
    borderRadius: 8,
    background: "#70452f",
    color: "#ffffff",
    fontWeight: 700,
    cursor: "pointer",
    fontSize: 14,
  },
  secondaryButton: {
    padding: "11px 16px",
    border: "1px solid #dedee7",
    borderRadius: 8,
    background: "#ffffff",
    color: "#454552",
    fontWeight: 600,
    cursor: "pointer",
    fontSize: 14,
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
    gap: 17,
    marginBottom: 25,
  },
  card: {
    background: "#ffffff",
    border: "1px solid #e9e9ef",
    borderRadius: 15,
    padding: 22,
    boxShadow: "0 3px 12px rgba(30, 30, 50, 0.025)",
  },
  metricLabel: {
    color: "#777783",
    fontSize: 13,
    fontWeight: 600,
    marginBottom: 12,
  },
  metricValue: {
    fontSize: 27,
    fontWeight: 800,
    margin: 0,
    overflowWrap: "anywhere",
  },
  metricNote: {
    color: "#888894",
    fontSize: 12,
    marginTop: 10,
  },
  sections: {
    display: "grid",
    gridTemplateColumns: "minmax(0, 1.5fr) minmax(0, 1fr)",
    gap: 20,
    alignItems: "start",
  },
  sectionTitle: {
    margin: "0 0 6px",
    fontSize: 19,
    fontWeight: 800,
  },
  sectionDescription: {
    margin: "0 0 22px",
    color: "#888894",
    fontSize: 13,
  },
  chart: {
    height: 260,
    display: "flex",
    alignItems: "stretch",
    gap: 12,
    overflowX: "auto",
    padding: "10px 2px 0",
  },
  barColumn: {
    flex: "1 0 42px",
    minWidth: 42,
    display: "flex",
    flexDirection: "column",
    justifyContent: "end",
    alignItems: "center",
    gap: 8,
  },
  bar: {
    width: "min(42px, 85%)",
    minHeight: 3,
    background: "#9a6b4f",
    borderRadius: "7px 7px 2px 2px",
    transition: "height 0.25s ease",
  },
  chartDate: {
    color: "#777783",
    fontSize: 11,
    whiteSpace: "nowrap",
  },
  itemRow: {
    display: "flex",
    justifyContent: "space-between",
    gap: 12,
    padding: "14px 0",
    borderBottom: "1px solid #f0f0f4",
  },
  error: {
    background: "#fff0ef",
    border: "1px solid #f2c5c1",
    color: "#a22c24",
    padding: 14,
    borderRadius: 10,
    marginBottom: 20,
  },
  empty: {
    color: "#888894",
    textAlign: "center",
    padding: "35px 10px",
    fontSize: 14,
  },
};

function StatCard({ label, value, note }) {
  return (
    <div style={styles.card}>
      <div style={styles.metricLabel}>{label}</div>
      <p style={styles.metricValue}>{value}</p>
      <div style={styles.metricNote}>{note}</div>
    </div>
  );
}

export default function ReportsAnalytics() {
  const navigate = useNavigate();

  const [startDate, setStartDate] = useState(() => {
    const date = new Date();
    date.setDate(date.getDate() - 6);
    const localDate = new Date(
      date.getTime() - date.getTimezoneOffset() * 60000
    );
    return localDate.toISOString().slice(0, 10);
  });

  const [endDate, setEndDate] = useState(todayString);
  const [summary, setSummary] = useState(initialSummary);
  const [sales, setSales] = useState([]);
  const [popularItems, setPopularItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadReports = useCallback(async () => {
    const token = localStorage.getItem("adminToken");

    if (!token) {
      navigate("/admin", { replace: true });
      return;
    }

    if (startDate && endDate && startDate > endDate) {
      setError("Start date cannot be after end date.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    const params = new URLSearchParams();

    if (startDate) params.set("startDate", startDate);
    if (endDate) params.set("endDate", endDate);

    const query = params.toString();
    const headers = {
      Authorization: `Bearer ${token}`,
    };

    try {
      const [summaryResponse, salesResponse, itemsResponse] =
        await Promise.all([
          fetch(`${API_URL}/summary?${query}`, { headers }),
          fetch(`${API_URL}/sales?${query}`, { headers }),
          fetch(`${API_URL}/popular-items?${query}`, { headers }),
        ]);

      if (
        [summaryResponse, salesResponse, itemsResponse].some(
          (response) => response.status === 401
        )
      ) {
        localStorage.removeItem("adminToken");
        localStorage.removeItem("adminUsername");
        navigate("/admin", { replace: true });
        return;
      }

      if (
        !summaryResponse.ok ||
        !salesResponse.ok ||
        !itemsResponse.ok
      ) {
        throw new Error("Unable to load reports. Please try again.");
      }

      const [summaryData, salesData, itemsData] = await Promise.all([
        summaryResponse.json(),
        salesResponse.json(),
        itemsResponse.json(),
      ]);

      setSummary({ ...initialSummary, ...summaryData });
      setSales(salesData);
      setPopularItems(itemsData);
    } catch (err) {
      setError(
        err.message || "Something went wrong while loading reports."
      );
    } finally {
      setLoading(false);
    }
  }, [navigate, startDate, endDate]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const maxRevenue = Math.max(
    1,
    ...sales.map((day) => Number(day.revenue) || 0)
  );

  return (
    <div style={styles.page}>
      <header style={styles.header}>
        <div>
          <h1 style={styles.brand}>☕ Bean & Bloom</h1>
          <div style={styles.subtitle}>Cafe Management System</div>
        </div>

        <nav style={styles.nav}>
          <Link to="/admin/dashboard" style={styles.link}>
            Dashboard
          </Link>
          <Link to="/admin/inventory" style={styles.link}>
            Inventory
          </Link>
          <Link to="/menu" style={styles.link}>
            Public Menu
          </Link>
          <button
            style={styles.secondaryButton}
            onClick={() => {
              localStorage.removeItem("adminToken");
              localStorage.removeItem("adminUsername");
              navigate("/admin", { replace: true });
            }}
          >
            Logout
          </button>
        </nav>
      </header>

      <main style={styles.main}>
        <h2 style={styles.heading}>Reports & Analytics</h2>
        <p style={styles.description}>
          Track cafe sales, monitor order performance, and discover your
          best-selling menu items.
        </p>

        <section style={styles.filters}>
          <label style={styles.field}>
            Start date
            <input
              style={styles.input}
              type="date"
              value={startDate}
              max={endDate || undefined}
              onChange={(event) => setStartDate(event.target.value)}
            />
          </label>

          <label style={styles.field}>
            End date
            <input
              style={styles.input}
              type="date"
              value={endDate}
              min={startDate || undefined}
              max={todayString()}
              onChange={(event) => setEndDate(event.target.value)}
            />
          </label>

          <button style={styles.button} onClick={loadReports}>
            Apply Filters
          </button>

          <button
            style={styles.secondaryButton}
            onClick={() => {
              const end = new Date();
              const start = new Date();
              start.setDate(start.getDate() - 6);

              const toLocalString = (date) => {
                const local = new Date(
                  date.getTime() - date.getTimezoneOffset() * 60000
                );
                return local.toISOString().slice(0, 10);
              };

              setStartDate(toLocalString(start));
              setEndDate(toLocalString(end));
            }}
          >
            Last 7 Days
          </button>
        </section>

        {error && (
          <div style={styles.error}>
            <strong>Report error:</strong> {error}
            <div style={{ marginTop: 10 }}>
              <button style={styles.secondaryButton} onClick={loadReports}>
                Try Again
              </button>
            </div>
          </div>
        )}

        {loading ? (
          <div style={styles.card}>
            Loading your cafe reports...
          </div>
        ) : (
          <>
            <section style={styles.grid}>
              <StatCard
                label="Completed Revenue"
                value={formatCurrency(summary.totalRevenue)}
                note="Revenue from completed orders"
              />
              <StatCard
                label="Total Orders"
                value={summary.totalOrders}
                note="All statuses in selected dates"
              />
              <StatCard
                label="Completed Orders"
                value={summary.completedOrders}
                note="Successfully completed orders"
              />
              <StatCard
                label="Pending Orders"
                value={summary.pendingOrders}
                note="Pending, preparing, or ready"
              />
              <StatCard
                label="Cancelled Orders"
                value={summary.cancelledOrders}
                note="Orders cancelled in this period"
              />
              <StatCard
                label="Average Order Value"
                value={formatCurrency(summary.averageOrderValue)}
                note="Average of completed orders"
              />
            </section>

            <section style={styles.sections}>
              <div style={styles.card}>
                <h3 style={styles.sectionTitle}>Daily Sales</h3>
                <p style={styles.sectionDescription}>
                  Completed-order revenue by order date
                </p>

                {sales.length === 0 ? (
                  <div style={styles.empty}>
                    No completed sales found for these dates.
                  </div>
                ) : (
                  <>
                    <div style={styles.chart}>
                      {sales.map((day) => (
                        <div
                          key={day.date}
                          style={styles.barColumn}
                          title={`${day.date}: ${formatCurrency(day.revenue)} (${day.orders} orders)`}
                        >
                          <strong
                            style={{
                              fontSize: 10,
                              color: "#603c2c",
                              textAlign: "center",
                              overflowWrap: "anywhere",
                            }}
                          >
                            {Number(day.revenue).toLocaleString("en-IN", {
                              maximumFractionDigits: 0,
                            })}
                          </strong>
                          <div
                            style={{
                              ...styles.bar,
                              height: `${Math.max(
                                3,
                                (Number(day.revenue) / maxRevenue) * 165
                              )}px`,
                            }}
                          />
                          <span style={styles.chartDate}>
                            {new Date(
                              `${day.date}T12:00:00`
                            ).toLocaleDateString("en-IN", {
                              day: "numeric",
                              month: "short",
                            })}
                          </span>
                        </div>
                      ))}
                    </div>
                    <p style={styles.metricNote}>
                      Values above bars are in rupees.
                    </p>
                  </>
                )}
              </div>

              <div style={styles.card}>
                <h3 style={styles.sectionTitle}>Popular Menu Items</h3>
                <p style={styles.sectionDescription}>
                  Top 10 items by quantity sold
                </p>

                {popularItems.length === 0 ? (
                  <div style={styles.empty}>
                    No completed-order items found for these dates.
                  </div>
                ) : (
                  popularItems.map((item, index) => (
                    <div key={`${item.name}-${index}`} style={styles.itemRow}>
                      <div style={{ minWidth: 0 }}>
                        <div
                          style={{
                            fontWeight: 700,
                            overflowWrap: "anywhere",
                          }}
                        >
                          {index + 1}. {item.name}
                        </div>
                        <div style={styles.metricNote}>
                          {item.quantitySold} sold
                        </div>
                      </div>
                      <div
                        style={{
                          fontWeight: 700,
                          color: "#70452f",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {formatCurrency(item.revenue)}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
