"use client";

import { useState } from "react";

const TENANTS = [
  {
    initials: "AP",
    name: "Apostala PY",
    id: "TEN-0012",
    country: "Paraguay",
    plan: "Enterprise",
    status: "Active",
    users: "1,240",
    integrations: ["ZD", "SK", "GP"],
  },
  {
    initials: "TC",
    name: "TechCorp",
    id: "TEN-0019",
    country: "United States",
    plan: "Standard",
    status: "Active",
    users: "320",
    integrations: ["ZD", "GP"],
  },
  {
    initials: "GH",
    name: "GameHub",
    id: "TEN-0031",
    country: "Brazil",
    plan: "Enterprise",
    status: "Suspended",
    users: "8,402",
    integrations: ["ZD", "SK", "GP", "HB"],
  },
  {
    initials: "SX",
    name: "StartupX",
    id: "TEN-0047",
    country: "Colombia",
    plan: "Standard",
    status: "Pending Setup",
    users: "12",
    integrations: ["GP"],
  },
];

const ALERTS = [
  {
    level: "error",
    title: "High Latency Detected",
    description: "API response time exceeded 800ms threshold in AMER region.",
    time: "2 min ago",
  },
  {
    level: "info",
    title: "New Tenant Onboarding",
    description: "StartupX (TEN-0047) completed initial configuration.",
    time: "14 min ago",
  },
  {
    level: "neutral",
    title: "Scheduled Maintenance",
    description: "Vector DB reindex scheduled for Sunday 02:00 UTC.",
    time: "1 hour ago",
  },
];

const REGIONS = [
  { name: "AMER", count: 542, total: 1284, color: "var(--color-secondary)" },
  { name: "EMEA", count: 319, total: 1284, color: "#7c3aed" },
  { name: "APAC", count: 423, total: 1284, color: "#0891b2" },
];

function statusDot(status: string) {
  if (status === "Active") return "#16a34a";
  if (status === "Suspended") return "var(--color-error)";
  return "#ca8a04";
}

function statusLabel(status: string) {
  return status;
}

export function TenantsView() {
  const [search, setSearch] = useState("");

  const filtered = TENANTS.filter(
    (t) =>
      t.name.toLowerCase().includes(search.toLowerCase()) ||
      t.id.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div
      style={{
        background: "var(--color-surface-container-low)",
        minHeight: "100vh",
        padding: "2rem",
        color: "var(--color-on-surface)",
        fontFamily: "inherit",
      }}
    >
      {/* Header */}
      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "1rem",
          marginBottom: "2rem",
        }}
      >
        <div>
          <p
            style={{
              fontSize: "0.7rem",
              fontWeight: 800,
              letterSpacing: "0.1em",
              textTransform: "uppercase",
              color: "var(--color-secondary)",
              marginBottom: "0.25rem",
            }}
          >
            SUPERADMIN
          </p>
          <h1
            style={{
              fontSize: "2rem",
              fontWeight: 900,
              letterSpacing: "-0.03em",
              margin: 0,
            }}
          >
            Tenant Management
          </h1>
          <p
            style={{
              marginTop: "0.4rem",
              fontSize: "0.875rem",
              opacity: 0.65,
            }}
          >
            Monitor, manage and configure enterprise tenants across the Avyro
            platform.
          </p>
        </div>
        <div style={{ display: "flex", gap: "0.625rem", flexWrap: "wrap" }}>
          <HeaderButton icon="filter_list" label="Filters" variant="outline" />
          <HeaderButton icon="file_download" label="Export CSV" variant="outline" />
          <HeaderButton icon="add" label="Create Tenant" variant="primary" />
        </div>
      </div>

      {/* KPI Bento Row */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: "1rem",
          marginBottom: "1.75rem",
        }}
      >
        <KpiCard
          icon="corporate_fare"
          label="Total Tenants"
          value="1,284"
          delta="+12%"
          deltaPositive
        />
        <KpiCard
          icon="health_and_safety"
          label="Platform Health"
          value="99.98%"
          badge="NOMINAL"
        />
        <KpiCard
          icon="payments"
          label="Revenue MRR"
          value="$4.2M"
          delta="+8.4%"
          deltaPositive
        />
        <KpiCard
          icon="token"
          label="Active Tokens"
          value="24.1B"
          badge="LIVE"
        />
      </div>

      {/* Main Table Card */}
      <div
        style={{
          background: "var(--color-surface-container-lowest)",
          border: "1px solid var(--color-outline-variant)",
          borderRadius: "1rem",
          overflow: "hidden",
          marginBottom: "1.5rem",
          boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
        }}
      >
        {/* Table Header */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "1.125rem 1.5rem",
            borderBottom: "1px solid var(--color-outline-variant)",
            flexWrap: "wrap",
            gap: "0.75rem",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
            <span style={{ fontWeight: 900, fontSize: "1rem" }}>
              Enterprise Tenants
            </span>
            <span
              style={{
                background: "var(--color-secondary)",
                color: "#fff",
                fontSize: "0.65rem",
                fontWeight: 800,
                letterSpacing: "0.07em",
                padding: "0.2rem 0.55rem",
                borderRadius: "999px",
              }}
            >
              LIVE DATA
            </span>
            <SyncPulse />
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.625rem" }}>
            <div style={{ position: "relative" }}>
              <span
                className="material-symbols-outlined"
                style={{
                  position: "absolute",
                  left: "0.6rem",
                  top: "50%",
                  transform: "translateY(-50%)",
                  fontSize: "1rem",
                  opacity: 0.45,
                  pointerEvents: "none",
                }}
              >
                search
              </span>
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search tenants..."
                style={{
                  border: "1px solid var(--color-outline-variant)",
                  borderRadius: "0.5rem",
                  padding: "0.45rem 0.75rem 0.45rem 2rem",
                  fontSize: "0.8125rem",
                  outline: "none",
                  background: "var(--color-surface-container-low)",
                  color: "var(--color-on-surface)",
                  width: "200px",
                }}
              />
            </div>
          </div>
        </div>

        {/* Table */}
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.8125rem" }}>
            <thead>
              <tr
                style={{
                  background: "var(--color-surface-container-low)",
                  borderBottom: "1px solid var(--color-outline-variant)",
                }}
              >
                {[
                  "Tenant Name",
                  "Country",
                  "Plan",
                  "Status",
                  "Total Users",
                  "Integrations",
                  "Actions",
                ].map((h) => (
                  <th
                    key={h}
                    style={{
                      padding: "0.75rem 1.25rem",
                      textAlign: "left",
                      fontWeight: 800,
                      fontSize: "0.7rem",
                      textTransform: "uppercase",
                      letterSpacing: "0.07em",
                      opacity: 0.55,
                      whiteSpace: "nowrap",
                    }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((tenant, idx) => (
                <tr
                  key={tenant.id}
                  style={{
                    borderBottom:
                      idx < filtered.length - 1
                        ? "1px solid var(--color-outline-variant)"
                        : "none",
                    transition: "background 0.15s",
                  }}
                  onMouseEnter={(e) =>
                    ((e.currentTarget as HTMLElement).style.background =
                      "var(--color-surface-container-low)")
                  }
                  onMouseLeave={(e) =>
                    ((e.currentTarget as HTMLElement).style.background = "transparent")
                  }
                >
                  {/* Name + initials */}
                  <td style={{ padding: "1rem 1.25rem" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                      <div
                        style={{
                          width: "2.25rem",
                          height: "2.25rem",
                          borderRadius: "0.5rem",
                          background: "var(--color-secondary)",
                          color: "#fff",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontWeight: 900,
                          fontSize: "0.8rem",
                          flexShrink: 0,
                        }}
                      >
                        {tenant.initials}
                      </div>
                      <div>
                        <p style={{ fontWeight: 700, margin: 0 }}>{tenant.name}</p>
                        <p
                          style={{
                            margin: 0,
                            fontSize: "0.7rem",
                            opacity: 0.5,
                            fontFamily: "monospace",
                          }}
                        >
                          {tenant.id}
                        </p>
                      </div>
                    </div>
                  </td>
                  {/* Country */}
                  <td style={{ padding: "1rem 1.25rem", opacity: 0.75 }}>{tenant.country}</td>
                  {/* Plan */}
                  <td style={{ padding: "1rem 1.25rem" }}>
                    <span
                      style={{
                        background:
                          tenant.plan === "Enterprise"
                            ? "rgba(var(--color-secondary-rgb, 37,99,235), 0.1)"
                            : "var(--color-surface-container-low)",
                        color:
                          tenant.plan === "Enterprise"
                            ? "var(--color-secondary)"
                            : "var(--color-on-surface)",
                        border:
                          "1px solid " +
                          (tenant.plan === "Enterprise"
                            ? "var(--color-secondary)"
                            : "var(--color-outline-variant)"),
                        borderRadius: "0.375rem",
                        padding: "0.2rem 0.55rem",
                        fontSize: "0.7rem",
                        fontWeight: 800,
                      }}
                    >
                      {tenant.plan}
                    </span>
                  </td>
                  {/* Status */}
                  <td style={{ padding: "1rem 1.25rem" }}>
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "0.35rem",
                        fontSize: "0.75rem",
                        fontWeight: 700,
                      }}
                    >
                      <span
                        style={{
                          width: "0.5rem",
                          height: "0.5rem",
                          borderRadius: "50%",
                          background: statusDot(tenant.status),
                          flexShrink: 0,
                        }}
                      />
                      {statusLabel(tenant.status)}
                    </span>
                  </td>
                  {/* Users */}
                  <td style={{ padding: "1rem 1.25rem", fontWeight: 600 }}>{tenant.users}</td>
                  {/* Integrations */}
                  <td style={{ padding: "1rem 1.25rem" }}>
                    <div style={{ display: "flex" }}>
                      {tenant.integrations.map((abbr, i) => (
                        <div
                          key={abbr}
                          title={abbr}
                          style={{
                            width: "1.75rem",
                            height: "1.75rem",
                            borderRadius: "50%",
                            background: "var(--color-surface-container-low)",
                            border: "2px solid var(--color-surface-container-lowest)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontSize: "0.6rem",
                            fontWeight: 800,
                            marginLeft: i > 0 ? "-0.5rem" : "0",
                            zIndex: tenant.integrations.length - i,
                            color: "var(--color-on-surface)",
                          }}
                        >
                          {abbr}
                        </div>
                      ))}
                    </div>
                  </td>
                  {/* Actions */}
                  <td style={{ padding: "1rem 1.25rem" }}>
                    <div style={{ display: "flex", gap: "0.25rem", alignItems: "center" }}>
                      <IconBtn icon="settings" title="Settings" />
                      <IconBtn icon="block" title="Block" color="var(--color-error)" />
                      <IconBtn icon="more_vert" title="More" />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "0.875rem 1.5rem",
            borderTop: "1px solid var(--color-outline-variant)",
            fontSize: "0.8rem",
            opacity: 0.65,
          }}
        >
          <span>Showing 1–{filtered.length} of {TENANTS.length} tenants</span>
          <div style={{ display: "flex", gap: "0.375rem" }}>
            {["chevron_left", "1", "2", "chevron_right"].map((item, i) => (
              <button
                key={i}
                style={{
                  border: "1px solid var(--color-outline-variant)",
                  borderRadius: "0.375rem",
                  padding: "0.25rem 0.55rem",
                  fontSize: "0.8rem",
                  fontWeight: item === "1" ? 900 : 600,
                  background: item === "1" ? "var(--color-secondary)" : "transparent",
                  color: item === "1" ? "#fff" : "inherit",
                  cursor: "pointer",
                  lineHeight: 1,
                  display: "flex",
                  alignItems: "center",
                }}
              >
                {item.startsWith("chevron") ? (
                  <span className="material-symbols-outlined" style={{ fontSize: "1rem" }}>
                    {item}
                  </span>
                ) : (
                  item
                )}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom 2-col grid */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "2fr 1fr",
          gap: "1.25rem",
        }}
      >
        {/* Global Deployment Distribution */}
        <div
          style={{
            background: "var(--color-surface-container-lowest)",
            border: "1px solid var(--color-outline-variant)",
            borderRadius: "1rem",
            padding: "1.5rem",
            boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: "1.25rem",
            }}
          >
            <h2 style={{ fontWeight: 900, fontSize: "0.9375rem", margin: 0 }}>
              Global Deployment Distribution
            </h2>
            <span
              style={{
                fontSize: "0.7rem",
                fontWeight: 800,
                opacity: 0.45,
                textTransform: "uppercase",
                letterSpacing: "0.07em",
              }}
            >
              1,284 total
            </span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "1.125rem" }}>
            {REGIONS.map((region) => {
              const pct = Math.round((region.count / region.total) * 100);
              return (
                <div key={region.name}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      marginBottom: "0.4rem",
                      fontSize: "0.8125rem",
                    }}
                  >
                    <span style={{ fontWeight: 700 }}>{region.name}</span>
                    <span style={{ fontWeight: 800, opacity: 0.7 }}>
                      {region.count.toLocaleString()} tenants&nbsp;
                      <span style={{ opacity: 0.5 }}>({pct}%)</span>
                    </span>
                  </div>
                  <div
                    style={{
                      height: "0.5rem",
                      borderRadius: "999px",
                      background: "var(--color-surface-container-low)",
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        width: `${pct}%`,
                        height: "100%",
                        borderRadius: "999px",
                        background: region.color,
                        transition: "width 0.6s ease",
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Platform Alerts */}
        <div
          style={{
            background: "var(--color-surface-container-lowest)",
            border: "1px solid var(--color-outline-variant)",
            borderRadius: "1rem",
            padding: "1.5rem",
            boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: "1.125rem",
            }}
          >
            <h2 style={{ fontWeight: 900, fontSize: "0.9375rem", margin: 0 }}>
              Platform Alerts
            </h2>
            <span
              style={{
                background: "var(--color-error)",
                color: "#fff",
                borderRadius: "999px",
                fontSize: "0.65rem",
                fontWeight: 800,
                padding: "0.15rem 0.5rem",
              }}
            >
              3
            </span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            {ALERTS.map((alert) => (
              <div
                key={alert.title}
                style={{
                  borderLeft:
                    "4px solid " +
                    (alert.level === "error"
                      ? "var(--color-error)"
                      : alert.level === "info"
                        ? "var(--color-secondary)"
                        : "var(--color-outline-variant)"),
                  background: "var(--color-surface-container-low)",
                  borderRadius: "0 0.5rem 0.5rem 0",
                  padding: "0.75rem 0.875rem",
                }}
              >
                <p style={{ fontWeight: 800, fontSize: "0.8125rem", margin: "0 0 0.2rem" }}>
                  {alert.title}
                </p>
                <p style={{ fontSize: "0.75rem", opacity: 0.65, margin: "0 0 0.25rem" }}>
                  {alert.description}
                </p>
                <p style={{ fontSize: "0.7rem", opacity: 0.45, margin: 0 }}>{alert.time}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── Helpers ─────────────────────────────────────────────────── */

function KpiCard({
  icon,
  label,
  value,
  delta,
  deltaPositive,
  badge,
}: {
  icon: string;
  label: string;
  value: string;
  delta?: string;
  deltaPositive?: boolean;
  badge?: string;
}) {
  return (
    <div
      style={{
        background: "var(--color-surface-container-lowest)",
        border: "1px solid var(--color-outline-variant)",
        borderRadius: "1rem",
        padding: "1.25rem",
        boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: "0.875rem",
        }}
      >
        <span
          style={{
            fontSize: "0.7rem",
            fontWeight: 800,
            textTransform: "uppercase",
            letterSpacing: "0.07em",
            opacity: 0.5,
          }}
        >
          {label}
        </span>
        <span
          className="material-symbols-outlined"
          style={{ fontSize: "1.25rem", color: "var(--color-secondary)" }}
        >
          {icon}
        </span>
      </div>
      <p
        style={{
          fontSize: "1.875rem",
          fontWeight: 900,
          letterSpacing: "-0.03em",
          margin: "0 0 0.4rem",
        }}
      >
        {value}
      </p>
      {delta && (
        <p
          style={{
            fontSize: "0.75rem",
            fontWeight: 700,
            color: deltaPositive ? "#16a34a" : "var(--color-error)",
            margin: 0,
          }}
        >
          {delta} vs last month
        </p>
      )}
      {badge && (
        <span
          style={{
            background: "var(--color-surface-container-low)",
            border: "1px solid var(--color-outline-variant)",
            borderRadius: "0.375rem",
            fontSize: "0.65rem",
            fontWeight: 800,
            padding: "0.15rem 0.45rem",
            letterSpacing: "0.06em",
          }}
        >
          {badge}
        </span>
      )}
    </div>
  );
}

function HeaderButton({
  icon,
  label,
  variant,
}: {
  icon: string;
  label: string;
  variant: "outline" | "primary";
}) {
  return (
    <button
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "0.375rem",
        padding: "0.5rem 0.875rem",
        borderRadius: "0.5rem",
        fontSize: "0.8125rem",
        fontWeight: 700,
        cursor: "pointer",
        border:
          variant === "primary"
            ? "1px solid var(--color-secondary)"
            : "1px solid var(--color-outline-variant)",
        background: variant === "primary" ? "var(--color-secondary)" : "transparent",
        color: variant === "primary" ? "#fff" : "var(--color-on-surface)",
      }}
    >
      <span className="material-symbols-outlined" style={{ fontSize: "1rem" }}>
        {icon}
      </span>
      {label}
    </button>
  );
}

function IconBtn({
  icon,
  title,
  color,
}: {
  icon: string;
  title: string;
  color?: string;
}) {
  return (
    <button
      title={title}
      style={{
        background: "transparent",
        border: "none",
        cursor: "pointer",
        padding: "0.3rem",
        borderRadius: "0.375rem",
        display: "flex",
        alignItems: "center",
        color: color ?? "var(--color-on-surface)",
        opacity: color ? 1 : 0.55,
      }}
      onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.opacity = "1")}
      onMouseLeave={(e) =>
        ((e.currentTarget as HTMLElement).style.opacity = color ? "1" : "0.55")
      }
    >
      <span className="material-symbols-outlined" style={{ fontSize: "1.125rem" }}>
        {icon}
      </span>
    </button>
  );
}

function SyncPulse() {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
      <span
        style={{
          width: "0.5rem",
          height: "0.5rem",
          borderRadius: "50%",
          background: "#16a34a",
          display: "inline-block",
          animation: "pulse 1.8s ease-in-out infinite",
        }}
      />
      <style>{`@keyframes pulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:0.4;transform:scale(1.4)}}`}</style>
      <span style={{ fontSize: "0.7rem", fontWeight: 700, color: "#16a34a" }}>Syncing</span>
    </span>
  );
}
