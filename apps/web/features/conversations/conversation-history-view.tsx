"use client";

import { useState } from "react";

// ── Static sample data ─────────────────────────────────────────────────────────

const SAMPLE_ROWS = [
  {
    id: "C-8921",
    timestamp: "Oct 24, 14:32",
    relative: "2 mins ago",
    customer: "Jane Doe",
    customerId: "8921-X",
    initials: "JD",
    avatarBg: "bg-[var(--color-secondary)]/10 text-[var(--color-secondary)]",
    channel: "Web Chat",
    channelIcon: "chat_bubble",
    sentiment: "Positive",
    sentimentColor: "bg-green-100 text-green-700",
    sentimentDot: "bg-green-500",
    status: "Resolved",
    statusClass: "text-[var(--color-on-surface-variant)] bg-[var(--color-surface-container-high)]",
    preview: {
      messages: [
        { from: "customer", text: "Hi, I need to upgrade my plan but the dashboard keeps giving me an error code 402. Can you help?" },
        { from: "ai", text: "I'd be happy to help. I've detected a payment authorization issue with your saved card. Would you like to update your billing info?" },
        { from: "customer", text: "Oh, I see. Yes, let me update that. Send me the secure link please!" },
      ],
      intent: "Billing Inquiry",
      duration: "4m 12s",
      resolution: "Success",
      handle: "Autonomous",
      aiSummary: "User encountered a billing friction point. AI successfully identified the error code as a card expiry issue. Sentiment shifted from Frustrated to Satisfied post-resolution.",
    },
  },
  {
    id: "C-1102",
    timestamp: "Oct 24, 12:15",
    relative: "2 hours ago",
    customer: "Carlos Ruiz",
    customerId: "1102-A",
    initials: "CR",
    avatarBg: "bg-amber-100 text-amber-700",
    channel: "Email",
    channelIcon: "mail",
    sentiment: "Negative",
    sentimentColor: "bg-red-100 text-red-700",
    sentimentDot: "bg-red-500",
    status: "Urgent",
    statusClass: "text-[var(--color-error)] bg-[var(--color-error)]/10",
    preview: null,
  },
  {
    id: "C-5542",
    timestamp: "Oct 24, 09:45",
    relative: "4 hours ago",
    customer: "Marcus Smith",
    customerId: "5542-Z",
    initials: "MS",
    avatarBg: "bg-blue-100 text-blue-700",
    channel: "Voice AI",
    channelIcon: "smart_toy",
    sentiment: "Neutral",
    sentimentColor: "bg-slate-100 text-slate-700",
    sentimentDot: "bg-slate-500",
    status: "Transferred",
    statusClass: "text-[var(--color-on-surface-variant)] bg-[var(--color-surface-container-high)]",
    preview: null,
  },
  {
    id: "C-3301",
    timestamp: "Oct 24, 08:22",
    relative: "5 hours ago",
    customer: "Sofia Torres",
    customerId: "3301-B",
    initials: "ST",
    avatarBg: "bg-purple-100 text-purple-700",
    channel: "Web Chat",
    channelIcon: "chat_bubble",
    sentiment: "Positive",
    sentimentColor: "bg-green-100 text-green-700",
    sentimentDot: "bg-green-500",
    status: "Resolved",
    statusClass: "text-[var(--color-on-surface-variant)] bg-[var(--color-surface-container-high)]",
    preview: null,
  },
];

const KPI_CARDS = [
  { label: "Avg. Response Time", value: "1.2s", delta: "-15% vs LY", deltaUp: true, icon: "speed" },
  { label: "CSAT Score", value: "4.8/5.0", delta: "+2.4%", deltaUp: true, icon: "sentiment_satisfied" },
  { label: "Daily Vol. Peak", value: "14.2k", delta: "Stable", deltaUp: undefined, icon: "show_chart" },
  { label: "AI Containment", value: "92.4%", delta: "+5.1%", deltaUp: true, icon: "shield" },
];

// ── Main view ──────────────────────────────────────────────────────────────────

export function ConversationHistoryView() {
  const [selectedId, setSelectedId] = useState<string | null>("C-8921");
  const [dateRange, setDateRange] = useState("Last 30 Days");
  const [channel, setChannel] = useState("All Channels");
  const [sentiment, setSentiment] = useState("Any Sentiment");
  const [agent, setAgent] = useState("All Agents");
  const [customerId, setCustomerId] = useState("");

  const selectedRow = SAMPLE_ROWS.find((r) => r.id === selectedId) ?? null;

  function handleRowClick(id: string) {
    setSelectedId(id);
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Page Header */}
      <div className="flex items-end justify-between flex-wrap gap-4">
        <div>
          <nav className="flex items-center gap-2 text-xs text-[var(--color-on-surface-variant)] mb-1 uppercase tracking-wider">
            <span>Analytics</span>
            <span className="material-symbols-outlined text-[14px]">chevron_right</span>
            <span className="text-[var(--color-on-surface)] font-semibold">Conversation History</span>
          </nav>
          <h1 className="text-2xl font-bold text-[var(--color-on-surface)] tracking-tight">
            Conversation History
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <button className="flex items-center gap-2 px-4 py-2 border border-[var(--color-outline-variant)] rounded-lg text-sm font-medium text-[var(--color-on-surface)] hover:bg-[var(--color-surface-container-low)] transition-colors">
            <span className="material-symbols-outlined text-[18px]">file_download</span>
            Export CSV
          </button>
          <button className="flex items-center gap-2 px-4 py-2 bg-[var(--color-secondary)] text-white rounded-lg text-sm font-medium hover:opacity-90 transition-all">
            <span className="material-symbols-outlined text-[18px]">filter_list</span>
            Advanced Filters
          </button>
        </div>
      </div>

      {/* Filter Grid */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4 bg-white p-5 border border-[var(--color-outline-variant)] rounded-xl">
        <div className="flex flex-col gap-1.5">
          <label className="text-[10px] font-bold text-[var(--color-on-surface-variant)] uppercase tracking-wider">
            Date Range
          </label>
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            className="h-9 px-3 bg-white border border-[var(--color-outline-variant)] rounded-lg text-sm focus:border-[var(--color-secondary)] focus:ring-1 focus:ring-[var(--color-secondary)] outline-none"
          >
            <option>Last 30 Days</option>
            <option>Last 7 Days</option>
            <option>Today</option>
            <option>Custom Range...</option>
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="text-[10px] font-bold text-[var(--color-on-surface-variant)] uppercase tracking-wider">
            Channel
          </label>
          <select
            value={channel}
            onChange={(e) => setChannel(e.target.value)}
            className="h-9 px-3 bg-white border border-[var(--color-outline-variant)] rounded-lg text-sm focus:border-[var(--color-secondary)] focus:ring-1 focus:ring-[var(--color-secondary)] outline-none"
          >
            <option>All Channels</option>
            <option>Web Chat</option>
            <option>Email</option>
            <option>WhatsApp</option>
            <option>Voice AI</option>
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="text-[10px] font-bold text-[var(--color-on-surface-variant)] uppercase tracking-wider">
            Sentiment
          </label>
          <select
            value={sentiment}
            onChange={(e) => setSentiment(e.target.value)}
            className="h-9 px-3 bg-white border border-[var(--color-outline-variant)] rounded-lg text-sm focus:border-[var(--color-secondary)] focus:ring-1 focus:ring-[var(--color-secondary)] outline-none"
          >
            <option>Any Sentiment</option>
            <option>Positive</option>
            <option>Neutral</option>
            <option>Negative</option>
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="text-[10px] font-bold text-[var(--color-on-surface-variant)] uppercase tracking-wider">
            Agent
          </label>
          <select
            value={agent}
            onChange={(e) => setAgent(e.target.value)}
            className="h-9 px-3 bg-white border border-[var(--color-outline-variant)] rounded-lg text-sm focus:border-[var(--color-secondary)] focus:ring-1 focus:ring-[var(--color-secondary)] outline-none"
          >
            <option>All Agents</option>
            <option>AI Assistant</option>
            <option>Sarah Miller</option>
            <option>James Wilson</option>
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="text-[10px] font-bold text-[var(--color-on-surface-variant)] uppercase tracking-wider">
            Customer ID
          </label>
          <input
            type="text"
            value={customerId}
            onChange={(e) => setCustomerId(e.target.value)}
            placeholder="Search ID..."
            className="h-9 px-3 bg-white border border-[var(--color-outline-variant)] rounded-lg text-sm focus:border-[var(--color-secondary)] focus:ring-1 focus:ring-[var(--color-secondary)] outline-none"
          />
        </div>
      </div>

      {/* Results: Table + Preview Pane */}
      <div className="grid grid-cols-12 gap-6">
        {/* Main Table */}
        <section className="col-span-12 xl:col-span-8 bg-white border border-[var(--color-outline-variant)] rounded-xl overflow-hidden">
          <div className="p-4 border-b border-[var(--color-outline-variant)] flex justify-between items-center bg-[var(--color-surface-container-low)]">
            <span className="text-sm font-semibold text-[var(--color-on-surface)]">
              Results (1,248)
            </span>
            <div className="flex items-center gap-2">
              <button className="p-1 hover:bg-[var(--color-surface-container-high)] rounded transition-colors">
                <span className="material-symbols-outlined text-[18px] text-[var(--color-on-surface-variant)]">chevron_left</span>
              </button>
              <span className="text-xs text-[var(--color-on-surface-variant)]">Page 1 of 62</span>
              <button className="p-1 hover:bg-[var(--color-surface-container-high)] rounded transition-colors">
                <span className="material-symbols-outlined text-[18px] text-[var(--color-on-surface-variant)]">chevron_right</span>
              </button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[var(--color-surface-container-low)] border-b border-[var(--color-outline-variant)]">
                  <th className="px-6 py-3 text-xs font-semibold text-[var(--color-on-surface-variant)] uppercase tracking-wider">
                    Timestamp
                  </th>
                  <th className="px-6 py-3 text-xs font-semibold text-[var(--color-on-surface-variant)] uppercase tracking-wider">
                    Customer
                  </th>
                  <th className="px-6 py-3 text-xs font-semibold text-[var(--color-on-surface-variant)] uppercase tracking-wider">
                    Channel
                  </th>
                  <th className="px-6 py-3 text-xs font-semibold text-[var(--color-on-surface-variant)] uppercase tracking-wider">
                    Sentiment
                  </th>
                  <th className="px-6 py-3 text-xs font-semibold text-[var(--color-on-surface-variant)] uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 w-10" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-outline-variant)]">
                {SAMPLE_ROWS.map((row) => {
                  const isSelected = row.id === selectedId;
                  return (
                    <tr
                      key={row.id}
                      onClick={() => handleRowClick(row.id)}
                      className={`cursor-pointer group transition-colors ${
                        isSelected
                          ? "bg-[var(--color-secondary)]/5"
                          : "hover:bg-[var(--color-surface-container-low)]"
                      }`}
                    >
                      <td className="px-6 py-4">
                        <div className="flex flex-col">
                          <span className="text-sm font-semibold text-[var(--color-on-surface)]">
                            {row.timestamp}
                          </span>
                          <span className="text-xs text-[var(--color-on-surface-variant)]">
                            {row.relative}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${row.avatarBg}`}>
                            {row.initials}
                          </div>
                          <div className="flex flex-col">
                            <span className="text-sm font-semibold text-[var(--color-on-surface)]">
                              {row.customer}
                            </span>
                            <span className="text-xs text-[var(--color-on-surface-variant)]">
                              ID: {row.customerId}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2 text-[var(--color-on-surface-variant)]">
                          <span className="material-symbols-outlined text-[18px]">
                            {row.channelIcon}
                          </span>
                          <span className="text-sm">{row.channel}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium ${row.sentimentColor}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${row.sentimentDot}`} />
                          {row.sentiment}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`text-xs font-medium px-2 py-1 rounded ${row.statusClass}`}>
                          {row.status}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="material-symbols-outlined text-[var(--color-on-surface-variant)] text-[18px] opacity-0 group-hover:opacity-100 transition-opacity">
                          visibility
                        </span>
                      </td>
                    </tr>
                  );
                })}
                <tr className="bg-[var(--color-surface-container-low)]/20">
                  <td
                    colSpan={6}
                    className="px-6 py-8 text-center text-xs text-[var(--color-on-surface-variant)] italic"
                  >
                    Scroll to load more historical data
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* Preview Pane */}
        <aside className="col-span-12 xl:col-span-4">
          <div className="bg-white border border-[var(--color-outline-variant)] rounded-xl p-6 flex flex-col shadow-sm h-full min-h-[480px]">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-sm font-semibold text-[var(--color-on-surface)]">
                Conversation Preview
              </h3>
              <button className="p-1 hover:bg-[var(--color-surface-container-low)] rounded-lg transition-colors">
                <span className="material-symbols-outlined text-[18px] text-[var(--color-on-surface-variant)]">
                  open_in_new
                </span>
              </button>
            </div>

            {selectedRow?.preview ? (
              <>
                {/* Messages */}
                <div className="flex-1 overflow-y-auto space-y-3 pr-1 mb-5">
                  {selectedRow.preview.messages.map((msg, i) => (
                    msg.from === "customer" ? (
                      <div key={i} className="flex flex-col gap-1 max-w-[85%]">
                        <span className="text-[10px] font-medium text-[var(--color-on-surface-variant)] ml-1">
                          Customer ({selectedRow.customer})
                        </span>
                        <div className="bg-[var(--color-surface-container-high)] p-3 rounded-tr-xl rounded-br-xl rounded-bl-xl text-sm text-[var(--color-on-surface)]">
                          {msg.text}
                        </div>
                      </div>
                    ) : (
                      <div key={i} className="flex flex-col gap-1 max-w-[85%] ml-auto items-end">
                        <span className="text-[10px] font-medium text-[var(--color-secondary)] mr-1">
                          BHEEX AI Assistant
                        </span>
                        <div className="bg-[var(--color-secondary)] text-white p-3 rounded-tl-xl rounded-bl-xl rounded-br-xl text-sm shadow-sm">
                          {msg.text}
                        </div>
                      </div>
                    )
                  ))}

                  {/* AI Summary */}
                  <div className="bg-amber-50 border border-amber-200 p-3 rounded-xl mt-2">
                    <div className="flex items-center gap-2 mb-1.5">
                      <span className="material-symbols-outlined text-amber-600 text-[16px]">auto_awesome</span>
                      <span className="text-[10px] font-bold text-amber-700 uppercase tracking-wider">
                        AI Insight Summary
                      </span>
                    </div>
                    <p className="text-xs text-[var(--color-on-surface)] leading-relaxed">
                      {selectedRow.preview.aiSummary}
                    </p>
                  </div>
                </div>

                {/* Metadata */}
                <div className="pt-4 border-t border-[var(--color-outline-variant)] grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] font-bold text-[var(--color-on-surface-variant)] uppercase block mb-0.5">
                      Intent
                    </label>
                    <span className="text-sm font-semibold text-[var(--color-on-surface)]">
                      {selectedRow.preview.intent}
                    </span>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-[var(--color-on-surface-variant)] uppercase block mb-0.5">
                      Duration
                    </label>
                    <span className="text-sm font-semibold text-[var(--color-on-surface)]">
                      {selectedRow.preview.duration}
                    </span>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-[var(--color-on-surface-variant)] uppercase block mb-0.5">
                      Resolution
                    </label>
                    <span className="text-sm font-semibold text-green-600">
                      {selectedRow.preview.resolution}
                    </span>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-[var(--color-on-surface-variant)] uppercase block mb-0.5">
                      Agent Handle
                    </label>
                    <span className="text-sm font-semibold text-[var(--color-on-surface)]">
                      {selectedRow.preview.handle}
                    </span>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center">
                <span className="material-symbols-outlined text-5xl text-[var(--color-outline-variant)] mb-3">
                  chat_bubble_outline
                </span>
                <p className="text-sm font-medium text-[var(--color-on-surface)]">
                  Select a conversation
                </p>
                <p className="text-xs text-[var(--color-on-surface-variant)] mt-1">
                  Click a row to preview the conversation transcript
                </p>
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Bottom KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {KPI_CARDS.map((kpi) => (
          <div
            key={kpi.label}
            className="bg-white border border-[var(--color-outline-variant)] p-5 rounded-xl hover:shadow-md transition-shadow"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-[var(--color-on-surface-variant)]">
                {kpi.label}
              </span>
              <span className="material-symbols-outlined text-[var(--color-secondary)] text-[20px]">
                {kpi.icon}
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-xl font-bold text-[var(--color-on-surface)]">{kpi.value}</span>
              {kpi.delta && (
                <span
                  className={`text-xs font-bold ${
                    kpi.deltaUp === true
                      ? "text-green-600"
                      : kpi.deltaUp === false
                      ? "text-[var(--color-error)]"
                      : "text-[var(--color-on-surface-variant)]"
                  }`}
                >
                  {kpi.delta}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
