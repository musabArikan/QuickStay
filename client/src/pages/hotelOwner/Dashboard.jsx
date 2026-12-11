import { useEffect, useId, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Activity,
  BarChart3,
  CheckCircle2,
  Clock,
  DollarSign,
  Loader2,
  RefreshCw,
  Search,
  TrendingUp,
} from "lucide-react";
import toast from "react-hot-toast";
import { CURRENCY } from "../../api/client";
import {
  fetchOwnerAiInsights,
  fetchOwnerDashboard,
  updateBookingStatus,
} from "../../store/ownerSlice";
import { formatMoney, formatShortDate } from "../../utils/dateUtils";

const CATEGORY_BADGE = {
  pricing: "bg-blue-50 text-blue-700 border-blue-200",
  occupancy: "bg-emerald-50 text-emerald-700 border-emerald-200",
  collections: "bg-amber-50 text-amber-800 border-amber-200",
  inventory: "bg-slate-100 text-slate-700 border-slate-200",
};

const STATUS_BADGE = {
  confirmed: "bg-emerald-50 text-emerald-700 border-emerald-200",
  pending: "bg-amber-50 text-amber-800 border-amber-200",
  cancelled: "bg-slate-100 text-slate-600 border-slate-200",
};

const Dashboard = () => {
  const dispatch = useDispatch();
  const tableHeadingId = useId();

  const { dashboard, aiInsights, loading, actionLoadingId, insightsLoading } =
    useSelector((state) => state.owner);

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [insightsLang, setInsightsLang] = useState("en");

  useEffect(() => {
    dispatch(fetchOwnerDashboard());
  }, [dispatch]);

  const bookings = useMemo(
    () => (Array.isArray(dashboard?.bookings) ? dashboard.bookings : []),
    [dashboard]
  );

  const filteredBookings = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return bookings.filter((item) => {
      if (statusFilter === "unpaid") {
        if (item?.isPaid || item?.status === "cancelled") return false;
      } else if (statusFilter !== "all" && item?.status !== statusFilter) {
        return false;
      }

      if (!q) return true;
      const guestName = (item?.user?.username || "").toLowerCase();
      const hotelName = (item?.hotel?.name || "").toLowerCase();
      const city = (item?.hotel?.city || "").toLowerCase();
      const roomName = (
        item?.room?.title ||
        item?.room?.roomType ||
        ""
      ).toLowerCase();
      const txId = (item?.transactionId || "").toLowerCase();

      return (
        guestName.includes(q) ||
        hotelName.includes(q) ||
        city.includes(q) ||
        roomName.includes(q) ||
        txId.includes(q)
      );
    });
  }, [bookings, searchTerm, statusFilter]);

  const handleStatusAction = async (bookingId, patch, successMsg) => {
    const res = await dispatch(updateBookingStatus({ bookingId, ...patch }));
    if (updateBookingStatus.fulfilled.match(res)) {
      toast.success(successMsg);
    } else {
      toast.error(res.payload || "Could not update booking");
    }
  };

  const handleGenerateBriefing = async () => {
    const res = await dispatch(fetchOwnerAiInsights(insightsLang));
    if (fetchOwnerAiInsights.fulfilled.match(res)) {
      toast.success("Revenue briefing updated from live metrics");
    } else {
      toast.error(res.payload || "Could not generate revenue briefing");
    }
  };

  const kpiCards = [
    {
      label: "Collected Revenue",
      value: formatMoney(dashboard.collectedRevenue, CURRENCY),
      sub: `${dashboard.activeBookings || 0} active bookings`,
      icon: DollarSign,
      iconBg: "bg-emerald-50 text-emerald-600",
      valueClass: "text-emerald-700",
    },
    {
      label: "Pending Revenue",
      value: formatMoney(dashboard.pendingRevenue, CURRENCY),
      sub: "Awaiting checkout / arrival",
      icon: Clock,
      iconBg: "bg-amber-50 text-amber-600",
      valueClass: "text-slate-900",
    },
    {
      label: "Occupancy Rate",
      value: `${Number(dashboard.occupancyRate || 0).toFixed(1)}%`,
      sub: `Across ${dashboard.totalRooms || 0} active rooms (30d)`,
      icon: Activity,
      iconBg: "bg-blue-50 text-blue-600",
      valueClass: "text-slate-900",
    },
    {
      label: "Avg. Daily Rate (ADR)",
      value: `${formatMoney(dashboard.adr, CURRENCY)}`,
      sub: `RevPAR ${formatMoney(dashboard.revpar, CURRENCY)} · ${
        dashboard.totalBookings || 0
      } total`,
      icon: TrendingUp,
      iconBg: "bg-slate-100 text-slate-700",
      valueClass: "text-slate-900",
    },
  ];

  const monthlyData = dashboard.monthlyRevenue || [];
  const roomTypeData = dashboard.revenueByRoomType || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Financial Overview
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Live revenue, occupancy performance, and reservation status across
            your managed properties.
          </p>
        </div>

        <button
          type="button"
          onClick={() => dispatch(fetchOwnerDashboard())}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:border-slate-300 text-xs font-semibold text-slate-700 transition-colors self-start sm:self-auto cursor-pointer disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          <span>Refresh Data</span>
        </button>
      </div>

      {/* 4 Responsive KPI Cards */}
      <section
        aria-label="Key financial metrics"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
      >
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {card.label}
                </p>
                <span
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${card.iconBg}`}
                >
                  <Icon className="w-4 h-4" />
                </span>
              </div>
              <p className={`mt-3 text-2xl font-extrabold ${card.valueClass}`}>
                {loading && dashboard.totalBookings === 0 ? "—" : card.value}
              </p>
              <p className="mt-1 text-xs text-slate-500">{card.sub}</p>
            </div>
          );
        })}
      </section>

      {/* Financial Charts */}
      <section className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* 6-Month Revenue Trend */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                6-Month Revenue Trend
              </h2>
              <p className="text-xs text-slate-500">
                Collected vs. pending booking revenue ({CURRENCY})
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-semibold">
              <span className="inline-flex items-center gap-1.5 text-emerald-700">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
                Collected
              </span>
              <span className="inline-flex items-center gap-1.5 text-blue-700">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
                Pending
              </span>
            </div>
          </div>

          <div className="h-64 w-full">
            {monthlyData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={monthlyData}
                  margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
                >
                  <defs>
                    <linearGradient
                      id="stayaiCollectedGrad"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="5%"
                        stopColor="#059669"
                        stopOpacity={0.22}
                      />
                      <stop offset="95%" stopColor="#059669" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient
                      id="stayaiPendingGrad"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="5%"
                        stopColor="#2563eb"
                        stopOpacity={0.18}
                      />
                      <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#e2e8f0"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: "#64748b" }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: "#64748b" }}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => `${CURRENCY}${v}`}
                    width={58}
                  />
                  <Tooltip
                    formatter={(val, name) => [
                      formatMoney(val, CURRENCY),
                      name === "collected" ? "Collected" : "Pending",
                    ]}
                    contentStyle={{
                      borderRadius: "12px",
                      border: "1px solid #e2e8f0",
                      fontSize: "12px",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="collected"
                    stroke="#059669"
                    strokeWidth={2.5}
                    fill="url(#stayaiCollectedGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="pending"
                    stroke="#2563eb"
                    strokeWidth={2}
                    strokeDasharray="4 4"
                    fill="url(#stayaiPendingGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-slate-400">
                No revenue history yet.
              </div>
            )}
          </div>
        </div>

        {/* Revenue by Room Type */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Revenue by Room Type
              </h2>
              <p className="text-xs text-slate-500">
                Active revenue and booking count per category
              </p>
            </div>
            <BarChart3 className="w-4 h-4 text-slate-400" />
          </div>

          <div className="h-64 w-full">
            {roomTypeData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={roomTypeData}
                  layout="vertical"
                  margin={{ top: 4, right: 16, left: 8, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#e2e8f0"
                    horizontal={false}
                  />
                  <XAxis
                    type="number"
                    tick={{ fontSize: 11, fill: "#64748b" }}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => `${CURRENCY}${v}`}
                  />
                  <YAxis
                    type="category"
                    dataKey="roomType"
                    tick={{ fontSize: 11, fill: "#334155", fontWeight: 600 }}
                    tickLine={false}
                    axisLine={false}
                    width={92}
                  />
                  <Tooltip
                    formatter={(val, name) => [
                      formatMoney(val, CURRENCY),
                      name === "collectedRevenue" ? "Collected" : "Pending",
                    ]}
                    contentStyle={{
                      borderRadius: "12px",
                      border: "1px solid #e2e8f0",
                      fontSize: "12px",
                    }}
                  />
                  <Bar
                    dataKey="collectedRevenue"
                    stackId="rev"
                    fill="#2563eb"
                    radius={[0, 4, 4, 0]}
                    barSize={22}
                  />
                  <Bar
                    dataKey="pendingRevenue"
                    stackId="rev"
                    fill="#93c5fd"
                    radius={[0, 4, 4, 0]}
                    barSize={22}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-slate-400">
                No room-type revenue recorded yet.
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Revenue Insights Panel (POST /api/ai/owner-insights) */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Revenue Insights
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Executive summary grounded in your live occupancy, ADR, and
              collection metrics.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50">
              {["en", "tr"].map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setInsightsLang(lang)}
                  className={`px-2 py-1 rounded-md text-[11px] font-bold uppercase cursor-pointer ${
                    insightsLang === lang
                      ? "bg-white text-slate-900 shadow-2xs"
                      : "text-slate-500"
                  }`}
                >
                  {lang}
                </button>
              ))}
            </div>
            <button
              type="button"
              disabled={insightsLoading}
              onClick={handleGenerateBriefing}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
            >
              {insightsLoading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <TrendingUp className="w-3.5 h-3.5" />
              )}
              <span>
                {insightsLoading ? "Analyzing KPIs..." : "Generate AI Briefing"}
              </span>
            </button>
          </div>
        </div>

        {aiInsights ? (
          <div className="mt-5 space-y-4">
            <div className="rounded-xl bg-slate-50 border border-slate-200 px-4 py-3 text-sm font-medium text-slate-800">
              {aiInsights.headline}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {(aiInsights.insights || []).map((insight, idx) => (
                <article
                  key={idx}
                  className="rounded-xl border border-slate-200 p-4 flex flex-col justify-between gap-2.5"
                >
                  <div>
                    <span
                      className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold border capitalize ${
                        CATEGORY_BADGE[insight.category] ||
                        CATEGORY_BADGE.inventory
                      }`}
                    >
                      {insight.category}
                    </span>
                    <h3 className="mt-2 text-sm font-bold text-slate-900">
                      {insight.title}
                    </h3>
                    <p className="mt-1 text-xs font-medium text-slate-500">
                      {insight.metricContext}
                    </p>
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed pt-2 border-t border-slate-100">
                    {insight.action}
                  </p>
                </article>
              ))}
            </div>
          </div>
        ) : (
          <div className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-5 text-xs text-slate-600">
            Click <strong>Generate AI Briefing</strong> to produce a 3-point
            operational summary covering pricing opportunities, pending
            collections, and occupancy pacing.
          </div>
        )}
      </section>

      {/* Recent Bookings & Live Status Management Table */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h2
              id={tableHeadingId}
              className="text-base font-bold text-slate-900"
            >
              Recent Bookings ({filteredBookings.length})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Confirm, mark paid, or cancel reservations with immediate KPI
              updates.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search guest, hotel, room..."
                className="w-full sm:w-56 h-9 pl-8 pr-3 rounded-xl border border-slate-200 text-xs text-slate-900 focus:border-blue-600 outline-none"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 thin-scrollbar">
              {[
                { id: "all", label: "All" },
                { id: "confirmed", label: "Confirmed" },
                { id: "pending", label: "Pending" },
                { id: "unpaid", label: "Unpaid" },
                { id: "cancelled", label: "Cancelled" },
              ].map((pill) => (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setStatusFilter(pill.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors shrink-0 cursor-pointer ${
                    statusFilter === pill.id
                      ? "bg-slate-900 text-white border-slate-900"
                      : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                  }`}
                >
                  {pill.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div
          tabIndex={0}
          role="region"
          aria-labelledby={tableHeadingId}
          className="overflow-x-auto max-h-[460px] overflow-y-auto thin-scrollbar"
        >
          <table className="w-full text-left border-separate border-spacing-0 min-w-[780px]">
            <thead className="sticky top-0 z-10 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th scope="col" className="py-3 px-4 border-b border-slate-200">
                  Guest
                </th>
                <th scope="col" className="py-3 px-4 border-b border-slate-200">
                  Property &amp; Room
                </th>
                <th scope="col" className="py-3 px-4 border-b border-slate-200">
                  Stay Dates
                </th>
                <th
                  scope="col"
                  className="py-3 px-4 border-b border-slate-200 text-right"
                >
                  Total
                </th>
                <th scope="col" className="py-3 px-4 border-b border-slate-200">
                  Status
                </th>
                <th
                  scope="col"
                  className="py-3 px-4 border-b border-slate-200 text-right"
                >
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredBookings.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-10 text-center text-sm text-slate-500"
                  >
                    No bookings match the selected filters.
                  </td>
                </tr>
              ) : (
                filteredBookings.map((item) => {
                  const isBusy = actionLoadingId === item._id;
                  const isCancelled = item?.status === "cancelled";

                  return (
                    <tr
                      key={item._id}
                      className="hover:bg-slate-50/70 transition-colors"
                    >
                      <th
                        scope="row"
                        className="py-3.5 px-4 font-semibold text-slate-900 whitespace-nowrap"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="w-7 h-7 rounded-full bg-slate-100 text-slate-700 text-[11px] font-bold flex items-center justify-center shrink-0">
                            {(item?.user?.username || "G")
                              .slice(0, 2)
                              .toUpperCase()}
                          </span>
                          <span className="truncate max-w-36">
                            {item?.user?.username || "Guest"}
                          </span>
                        </div>
                      </th>

                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-slate-800 text-xs">
                          {item?.room?.title ||
                            item?.room?.roomType ||
                            "Removed Room"}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {item?.hotel?.name || "Property"}
                          {item?.hotel?.city ? ` · ${item.hotel.city}` : ""}
                        </p>
                      </td>

                      <td className="py-3.5 px-4 text-xs text-slate-700 whitespace-nowrap">
                        <p className="font-medium">
                          {formatShortDate(item?.checkInDate)} →{" "}
                          {formatShortDate(item?.checkOutDate)}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {item?.nights || 1} nights · {item?.guests || 1}{" "}
                          guests
                        </p>
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <p className="font-bold text-slate-900">
                          {formatMoney(item?.totalPrice, CURRENCY)}
                        </p>
                        <p
                          className={`text-[11px] font-semibold ${
                            item?.isPaid ? "text-emerald-600" : "text-amber-600"
                          }`}
                        >
                          {item?.isPaid ? "Paid" : "Unpaid"}
                        </p>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border capitalize ${
                            STATUS_BADGE[item?.status] || STATUS_BADGE.pending
                          }`}
                        >
                          {item?.status === "confirmed" && (
                            <CheckCircle2 className="w-3 h-3" />
                          )}
                          {item?.status || "pending"}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {!item?.isPaid && !isCancelled && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                handleStatusAction(
                                  item._id,
                                  { isPaid: true, status: "confirmed" },
                                  "Marked as paid & confirmed"
                                )
                              }
                              className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                            >
                              Mark Paid
                            </button>
                          )}

                          {item?.status === "pending" && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                handleStatusAction(
                                  item._id,
                                  { status: "confirmed" },
                                  "Booking confirmed"
                                )
                              }
                              className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                            >
                              Confirm
                            </button>
                          )}

                          {!isCancelled && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                handleStatusAction(
                                  item._id,
                                  { status: "cancelled" },
                                  "Booking cancelled & calendar released"
                                )
                              }
                              className="px-2.5 py-1 rounded-lg bg-white hover:bg-red-50 text-slate-600 hover:text-red-700 border border-slate-200 hover:border-red-200 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                            >
                              Cancel
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

export default Dashboard;
