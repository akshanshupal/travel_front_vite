import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import {
    ArcElement,
    BarElement,
    CategoryScale,
    Chart as ChartJS,
    Legend,
    LinearScale,
    LineElement,
    PointElement,
    Tooltip as ChartTooltip,
    type ChartOptions,
} from "chart.js";
import { Bar, Doughnut, Line } from "react-chartjs-2";
import { DefaultLayout } from "@/layouts/DefaultLayout";
import { TableCard } from "@/components/application/table/table";
import { Badge } from "@/components/base/badges/badges";
import { Button } from "@/components/base/buttons/button";
import { Select } from "@/components/base/select/select";
import { useStoreSnackbar } from "@/store/snackbar";
import { getPhotographyDashboard, type PhotographyDashboard } from "@/utils/services/photographyDashboardService";
import { RefreshCw01 } from "@untitledui/icons";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, ChartTooltip, Legend);

const inr = (value: number) =>
    `₹${Number(value || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;

const shortDate = (value: string) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
};

const monthLabel = (key: string) => {
    const [year, month] = key.split("-");
    const date = new Date(Number(year), Number(month) - 1, 1);
    return Number.isNaN(date.getTime()) ? key : date.toLocaleDateString("en-GB", { month: "short", year: "2-digit" });
};

/** Small KPI tile. */
const Kpi = ({
    label,
    value,
    hint,
    tone = "default",
}: {
    label: string;
    value: string;
    hint?: string;
    tone?: "default" | "success" | "warning" | "danger";
}) => {
    const toneClass = {
        default: "text-primary",
        success: "text-success-primary",
        warning: "text-warning-primary",
        danger: "text-error-primary",
    }[tone];
    return (
        <div className="rounded-xl border border-secondary bg-primary p-4 shadow-xs">
            <div className="text-xs font-medium text-tertiary">{label}</div>
            <div className={`mt-1 text-2xl font-semibold ${toneClass}`}>{value}</div>
            {hint ? <div className="mt-1 text-xs text-tertiary">{hint}</div> : null}
        </div>
    );
};

const ChartCard = ({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) => (
    <div className="rounded-xl border border-secondary bg-primary p-4 shadow-xs">
        <div className="text-sm font-semibold text-primary">{title}</div>
        {subtitle ? <div className="mt-0.5 text-xs text-tertiary">{subtitle}</div> : null}
        <div className="mt-3 h-64">{children}</div>
    </div>
);

export default function PhotographyDashboardPage() {
    const navigate = useNavigate();
    const { showSnackbar } = useStoreSnackbar();
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [days, setDays] = useState(30);
    const [data, setData] = useState<PhotographyDashboard | null>(null);

    const load = async (silent = false) => {
        silent ? setRefreshing(true) : setLoading(true);
        try {
            const response: any = await getPhotographyDashboard({ days });
            setData(response?.data ?? response ?? null);
        } catch (error: any) {
            showSnackbar({
                title: "Error",
                description: error?.error?.message || error?.message || "Failed to load dashboard",
                color: "danger",
            });
            setData(null);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        load();
    }, [days]);

    const lineData = useMemo(() => {
        const trend = data?.revenueTrend;
        if (!trend) return null;
        return {
            labels: trend.labels.map(shortDate),
            datasets: [
                {
                    label: "Credits (client)",
                    data: trend.credit,
                    borderColor: "#12b76a",
                    backgroundColor: "rgba(18,183,106,0.12)",
                    fill: true,
                    tension: 0.35,
                    pointRadius: 0,
                },
                {
                    label: "Debits (service)",
                    data: trend.debit,
                    borderColor: "#f04438",
                    backgroundColor: "rgba(240,68,56,0.10)",
                    fill: true,
                    tension: 0.35,
                    pointRadius: 0,
                },
            ],
        };
    }, [data]);

    const lineOptions: ChartOptions<"line"> = {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: "index", intersect: false },
        plugins: { legend: { position: "bottom", labels: { boxWidth: 12, boxHeight: 12 } } },
        scales: {
            y: { beginAtZero: true, ticks: { callback: (v) => inr(Number(v)) } },
            x: { grid: { display: false } },
        },
    };

    const statusData = useMemo(() => {
        const status = data?.bookings?.status;
        if (!status) return null;
        return {
            labels: ["Paid", "Partially paid", "Unpaid"],
            datasets: [
                {
                    data: [status.paid, status.partial, status.pending],
                    backgroundColor: ["#12b76a", "#f79009", "#f04438"],
                    borderWidth: 0,
                },
            ],
        };
    }, [data]);

    const statusOptions: ChartOptions<"doughnut"> = {
        responsive: true,
        maintainAspectRatio: false,
        cutout: "62%",
        plugins: { legend: { position: "bottom", labels: { boxWidth: 12, boxHeight: 12 } } },
    };

    const eventsData = useMemo(() => {
        const monthly = data?.events?.byMonth;
        if (!monthly) return null;
        return {
            labels: monthly.labels.map(monthLabel),
            datasets: [
                {
                    label: "Events",
                    data: monthly.counts,
                    backgroundColor: "#7f56d9",
                    borderRadius: 6,
                    maxBarThickness: 42,
                },
            ],
        };
    }, [data]);

    const eventsOptions: ChartOptions<"bar"> = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: { y: { beginAtZero: true, ticks: { precision: 0 } }, x: { grid: { display: false } } },
    };

    const money = data?.money;
    const events = data?.events;

    return (
        <DefaultLayout>
            <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h1 className="text-lg font-semibold text-primary">Photography Dashboard</h1>
                        <p className="text-sm text-tertiary">Business health across bookings, events, crew and cash.</p>
                    </div>
                    <div className="flex items-center gap-2">
                        <Select
                            aria-label="Range"
                            className="w-40"
                            selectedKey={String(days)}
                            onSelectionChange={(key) => setDays(Number(key))}
                            items={[
                                { id: "7", label: "Last 7 days" },
                                { id: "30", label: "Last 30 days" },
                                { id: "90", label: "Last 90 days" },
                            ]}
                        >
                            {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
                        </Select>
                        <Button color="secondary" iconLeading={RefreshCw01} onClick={() => load(true)} isDisabled={refreshing}>
                            {refreshing ? "Refreshing..." : "Refresh"}
                        </Button>
                    </div>
                </div>

                {loading ? (
                    <div className="rounded-xl border border-secondary bg-primary py-16 text-center text-sm text-tertiary">Loading dashboard...</div>
                ) : !data ? (
                    <div className="rounded-xl border border-secondary bg-primary py-16 text-center text-sm text-tertiary">No data yet.</div>
                ) : (
                    <>
                        {/* Money */}
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                            <Kpi label="Client revenue (Cr)" value={inr(money?.credit ?? 0)} hint="Money received" tone="success" />
                            <Kpi label="Service payouts (Dr)" value={inr(money?.debit ?? 0)} hint="Money paid out" tone="danger" />
                            <Kpi
                                label="Profit"
                                value={inr(money?.profit ?? 0)}
                                hint="Credits − debits"
                                tone={(money?.profit ?? 0) < 0 ? "danger" : "success"}
                            />
                            <Kpi
                                label="Outstanding"
                                value={inr(money?.pendingAmount ?? 0)}
                                hint={money?.totalBookingValue ? `of ${inr(money.totalBookingValue)} booked` : "pending from clients"}
                                tone={(money?.pendingAmount ?? 0) > 0 ? "warning" : "success"}
                            />
                        </div>

                        {/* Operations */}
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                            <Kpi label="Bookings" value={String(data.bookings.total)} hint={`${data.bookings.fullyPaid} fully paid · ${data.bookings.unpaid} unpaid`} />
                            <Kpi label="Events" value={String(events?.total ?? 0)} hint={`${events?.upcoming ?? 0} upcoming`} />
                            <Kpi
                                label="Crew coverage"
                                value={`${events?.crewCoverage ?? 0}%`}
                                hint={events?.shortCrewed ? `${events.shortCrewed} event(s) short-staffed` : "all events fully staffed"}
                                tone={(events?.shortCrewed ?? 0) > 0 ? "warning" : "success"}
                            />
                            <Kpi
                                label="Estimate conversion"
                                value={`${data.estimates.conversionRate}%`}
                                hint={`${data.estimates.converted} of ${data.estimates.total} converted`}
                            />
                        </div>

                        {/* Charts */}
                        <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
                            <div className="xl:col-span-2">
                                <ChartCard title="Cash flow" subtitle="Credits versus debits over the selected range">
                                    {lineData ? <Line data={lineData} options={lineOptions} /> : <div className="text-sm text-tertiary">No payments</div>}
                                </ChartCard>
                            </div>
                            <ChartCard title="Booking payment status" subtitle="Across all bookings">
                                {statusData ? <Doughnut data={statusData} options={statusOptions} /> : <div className="text-sm text-tertiary">No bookings</div>}
                            </ChartCard>
                        </div>

                        <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
                            <div className="xl:col-span-2">
                                <ChartCard title="Events by month" subtitle="Scheduled shoot volume">
                                    {eventsData ? <Bar data={eventsData} options={eventsOptions} /> : <div className="text-sm text-tertiary">No events</div>}
                                </ChartCard>
                            </div>

                            {/* Inventory + crew summary */}
                            <div className="rounded-xl border border-secondary bg-primary p-4 shadow-xs">
                                <div className="text-sm font-semibold text-primary">Resources</div>
                                <div className="mt-3 space-y-3">
                                    <div className="flex items-center justify-between">
                                        <span className="text-sm text-tertiary">Crew members</span>
                                        <span className="text-sm font-semibold text-primary">{data.crew.total}</span>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <span className="text-sm text-tertiary">Inventory items</span>
                                        <span className="text-sm font-semibold text-primary">{data.inventory.items}</span>
                                    </div>
                                    <div>
                                        <div className="flex items-center justify-between">
                                            <span className="text-sm text-tertiary">Kit utilisation</span>
                                            <span className="text-sm font-semibold text-primary">{data.inventory.utilization}%</span>
                                        </div>
                                        <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-secondary">
                                            <div
                                                className="h-full rounded-full bg-brand-solid"
                                                style={{ width: `${Math.min(100, data.inventory.utilization)}%` }}
                                            />
                                        </div>
                                        <div className="mt-1 text-xs text-tertiary">
                                            {data.inventory.unitsOut} of {data.inventory.units} units currently out
                                        </div>
                                    </div>
                                    <div className="flex items-center justify-between border-t border-secondary pt-3">
                                        <span className="text-sm text-tertiary">Short-staffed events</span>
                                        <Badge size="sm" color={(events?.shortCrewed ?? 0) > 0 ? "warning" : "success"}>
                                            {events?.shortCrewed ?? 0}
                                        </Badge>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Upcoming events */}
                        <TableCard.Root>
                            <TableCard.Header
                                title="Upcoming events"
                                badge={data.upcoming.length}
                                contentTrailing={
                                    <Button color="secondary" size="sm" onClick={() => navigate("/photography/events")}>
                                        View all
                                    </Button>
                                }
                            />
                            {data.upcoming.length ? (
                                <div className="divide-y divide-secondary">
                                    {data.upcoming.map((event) => (
                                        <button
                                            key={`${event.bookingId}-${event.dateKey}-${event.title}`}
                                            type="button"
                                            onClick={() => navigate(`/photography/booking/view/${event.bookingId}`)}
                                            className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-secondary md:px-6"
                                        >
                                            <div className="min-w-0">
                                                <div className="truncate text-sm font-semibold text-primary">{event.title || "Untitled event"}</div>
                                                <div className="text-xs text-tertiary">
                                                    {event.clientName || "-"} · {event.bookingNumber || "-"}
                                                </div>
                                            </div>
                                            <div className="shrink-0 text-right">
                                                <div className="text-sm text-primary">{shortDate(event.date)}</div>
                                                <div className="text-xs text-tertiary">{event.timing || "Time TBC"}</div>
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            ) : (
                                <div className="px-4 py-10 text-center text-sm text-tertiary md:px-6">No upcoming events.</div>
                            )}
                        </TableCard.Root>
                    </>
                )}
            </div>
        </DefaultLayout>
    );
}
