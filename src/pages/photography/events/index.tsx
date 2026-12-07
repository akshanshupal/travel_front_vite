import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { DefaultLayout } from "@/layouts/DefaultLayout";
import { TableCard } from "@/components/application/table/table";
import { Badge } from "@/components/base/badges/badges";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { Select } from "@/components/base/select/select";
import { Tabs } from "@/components/application/tabs/tabs";
import { useStoreSnackbar } from "@/store/snackbar";
import { getPhotographyTimetable } from "@/utils/services/photographyBookingService";
import { getPhotographyInventoryAssignments } from "@/utils/services/photographyInventoryService";
import { getPhotographyPayments } from "@/utils/services/photographyPaymentService";
import { CREW_ROLES, roleLabel } from "@/pages/photography/crew";
import { EventAccordion } from "@/pages/photography/shared/event-accordion";
import { ManageEventModal, type ManageableEvent } from "@/pages/photography/shared/manage-event-modal";
import {
    ASSIGNMENT_LEGEND,
    CREW_COLORS,
    HEAD_COLORS,
    KIT_COLORS,
    kitStatus,
} from "@/pages/photography/shared/event-status";
import { formatDurationLabel } from "@/pages/photography/shared/duration";
import { ArrowLeft, ArrowRight, RefreshCw01, SearchLg } from "@untitledui/icons";

const toDateKey = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
};

const startOfWeek = (date: Date) => {
    const next = new Date(date);
    const day = next.getDay();
    const diff = day === 0 ? -6 : 1 - day;
    next.setDate(next.getDate() + diff);
    next.setHours(0, 0, 0, 0);
    return next;
};

const formatLongDate = (value: string) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleDateString("en-GB", { weekday: "long", day: "2-digit", month: "long", year: "numeric" });
};

const formatShortDate = (value: string) => {
    if (!value) return "-";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};

const formatDateTime = (value: string) => {
    if (!value) return "-";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return `${formatShortDate(value)}, ${date.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}`;
};

const inr = (value: number) =>
    `₹${Number(value || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** One calendar day, holding every event scheduled on it. */
type EventDay = {
    dateKey: string;
    dateLabel: string;
    events: EventRow[];
};

type EventRow = {
    key: string;
    eventId: string;
    bookingId: string;
    bookingNumber: string;
    clientName: string;
    clientPhone: string;
    clientWhatsapp: string;
    eventTitle: string;
    eventDate: string;
    timing: string;
    duration: string;
    requirements: Record<string, number>;
    head: { id: string; name: string } | null;
    crew: { crewId: string; crewName: string; role: string; callTime: string }[];
};

const requirementSummary = (requirements: Record<string, number>) =>
    Object.entries(requirements || {})
        .filter(([, count]) => Number(count) > 0)
        .map(([role, count]) => `${roleLabel(role)} ×${count}`)
        .join(", ");

/**
 * Roles that still need more people.
 *
 * An event is "short crewed" when any required photographer/videographer slot has
 * fewer assigned members than asked for — that is what gets flagged red.
 */
const crewShortfall = (row: EventRow) => {
    const required = row.requirements || {};
    return CREW_ROLES.filter((role) => {
        const need = Number(required[role] || 0);
        if (need <= 0) return false;
        const have = row.crew.filter((member) => member.role === role).length;
        return have < need;
    }).map((role) => {
        const need = Number(required[role] || 0);
        const have = row.crew.filter((member) => member.role === role).length;
        return { role, need, have };
    });
};

export default function PhotographyEventsPage() {
    const navigate = useNavigate();
    const { showSnackbar } = useStoreSnackbar();
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [anchor, setAnchor] = useState(() => startOfWeek(new Date()));
    const [rangeDays, setRangeDays] = useState<7 | 30 | 0>(7);
    const [search, setSearch] = useState("");
    const [tab, setTab] = useState<"events" | "payments">("events");
    const [events, setEvents] = useState<EventRow[]>([]);
    const [kit, setKit] = useState<any[]>([]);
    const [payments, setPayments] = useState<any[]>([]);
    const [manageTarget, setManageTarget] = useState<ManageableEvent | null>(null);

    const range = useMemo(() => {
        const from = new Date(anchor);
        if (rangeDays === 0) return { from: null, to: null };
        const to = new Date(anchor);
        to.setDate(to.getDate() + rangeDays - 1);
        return { from, to };
    }, [anchor, rangeDays]);

    const fetchData = async (silent = false) => {
        if (silent) setRefreshing(true);
        else setLoading(true);
        try {
            const params: Record<string, unknown> = {};
            if (range.from && range.to) {
                params.from = toDateKey(range.from);
                params.to = toDateKey(range.to);
            }
            const [timetableRes, kitRes] = await Promise.all([
                getPhotographyTimetable(params),
                getPhotographyInventoryAssignments({ limit: "all" }).catch(() => null),
            ]);

            const data = timetableRes?.data ?? timetableRes;
            const engagements: any[] = Array.isArray(data?.engagements) ? data.engagements : [];
            const unassigned: any[] = Array.isArray(data?.unassignedEvents) ? data.unassignedEvents : [];

            // Engagements are one row per crew member; fold them back into one row per event.
            const byEvent = new Map<string, EventRow>();
            const upsert = (source: any) => {
                const key = `${source.bookingId}::${source.eventTitle}::${source.dateKey}`;
                const existing = byEvent.get(key);
                if (existing) return existing;
                const row: EventRow = {
                    key,
                    eventId: String(source.eventId || ""),
                    bookingId: String(source.bookingId || ""),
                    bookingNumber: String(source.bookingNumber || ""),
                    clientName: String(source.clientName || ""),
                    clientPhone: String(source.clientPhone || ""),
                    clientWhatsapp: String(source.clientWhatsapp || ""),
                    eventTitle: String(source.eventTitle || ""),
                    eventDate: String(source.eventDate || ""),
                    timing: String(source.timing || ""),
                    duration: formatDurationLabel(Number(source.durationHours || 0), Number(source.durationMinutes || 0)),
                    requirements: source.requirements || {},
                    head: source.head || null,
                    crew: [],
                };
                byEvent.set(key, row);
                return row;
            };

            engagements.forEach((entry) => {
                const row = upsert(entry);
                if (entry.crewId) {
                    row.crew.push({
                        crewId: String(entry.crewId),
                        crewName: String(entry.crewName || ""),
                        role: String(entry.role || ""),
                        callTime: String(entry.callTime || ""),
                    });
                }
            });
            unassigned.forEach((entry) => upsert(entry));

            const list = Array.from(byEvent.values());
            setEvents(list);

            const kitList = kitRes?.data ?? kitRes;
            setKit(Array.isArray(kitList?.data) ? kitList.data : Array.isArray(kitList) ? kitList : []);

            // Payments belong to a booking, not an event — load them for the bookings in view.
            const bookingIds = Array.from(new Set(list.map((row) => row.bookingId).filter(Boolean)));
            if (bookingIds.length) {
                const responses = await Promise.all(
                    bookingIds.map((id) => getPhotographyPayments({ photographyBooking: id, limit: "all" }).catch(() => null)),
                );
                const merged: any[] = [];
                responses.forEach((res) => {
                    const resolved = res?.data ?? res;
                    const items = Array.isArray(resolved?.data) ? resolved.data : Array.isArray(resolved) ? resolved : [];
                    merged.push(...items);
                });
                setPayments(merged);
            } else {
                setPayments([]);
            }
        } catch (error: any) {
            showSnackbar({
                title: "Error",
                description: error?.error?.message || error?.message || "Failed to load events",
                color: "danger",
            });
            setEvents([]);
            setKit([]);
            setPayments([]);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, [range.from?.getTime(), range.to?.getTime()]);

    const kitByEvent = useMemo(() => {
        const map = new Map<string, any[]>();
        kit.forEach((row) => {
            const key = `${String(row?.booking?.id || row?.booking || "")}::${String(row?.eventId || "")}`;
            const list = map.get(key) || [];
            list.push(row);
            map.set(key, list);
        });
        return map;
    }, [kit]);

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return events;
        return events.filter((row) =>
            [row.eventTitle, row.clientName, row.bookingNumber, row.head?.name || "", ...row.crew.map((c) => c.crewName)]
                .join(" ")
                .toLowerCase()
                .includes(q),
        );
    }, [events, search]);

    const days = useMemo(() => {
        const map = new Map<string, EventDay>();
        filtered.forEach((row) => {
            const date = new Date(row.eventDate);
            const key = Number.isNaN(date.getTime()) ? row.eventDate : toDateKey(date);
            const existing = map.get(key);
            if (existing) existing.events.push(row);
            else map.set(key, { dateKey: key, dateLabel: formatLongDate(row.eventDate), events: [row] });
        });
        return Array.from(map.values()).sort((a, b) => a.dateKey.localeCompare(b.dateKey));
    }, [filtered]);

    const paymentsByBooking = useMemo(() => {
        const map = new Map<string, any[]>();
        payments.forEach((payment) => {
            const booking = payment?.photographyBooking;
            const id = String((booking && typeof booking === "object" ? booking.id : booking) || "");
            if (!id) return;
            const list = map.get(id) || [];
            list.push(payment);
            map.set(id, list);
        });
        return map;
    }, [payments]);

    const bookingsInView = useMemo(() => {
        const seen = new Map<string, { bookingId: string; bookingNumber: string; clientName: string }>();
        filtered.forEach((row) => {
            if (!row.bookingId || seen.has(row.bookingId)) return;
            seen.set(row.bookingId, { bookingId: row.bookingId, bookingNumber: row.bookingNumber, clientName: row.clientName });
        });
        return Array.from(seen.values());
    }, [filtered]);

    // Ledger totals across every booking in view: credits in, debits out, profit = Cr − Dr.
    const ledgerTotals = useMemo(() => {
        let credit = 0;
        let debit = 0;
        payments.forEach((payment) => {
            if (payment?.paymentType === "Dr") debit += Number(payment?.amount || 0);
            else credit += Number(payment?.amount || 0);
        });
        return { credit, debit, profit: credit - debit };
    }, [payments]);

    const shift = (direction: -1 | 1) => {
        const next = new Date(anchor);
        next.setDate(next.getDate() + direction * (rangeDays || 30));
        setAnchor(next);
    };

    return (
        <DefaultLayout>
            <TableCard.Root>
                <TableCard.Header
                    title="Photography Events"
                    badge={loading ? "..." : filtered.length}
                    contentTrailing={
                        <div className="flex flex-wrap items-center gap-2">
                            <Button color="secondary" size="sm" iconLeading={ArrowLeft} onClick={() => shift(-1)} isDisabled={rangeDays === 0}>
                                Previous
                            </Button>
                            <Button color="secondary" size="sm" iconLeading={ArrowRight} onClick={() => shift(1)} isDisabled={rangeDays === 0}>
                                Next
                            </Button>
                            <Button color="secondary" size="sm" onClick={() => setAnchor(startOfWeek(new Date()))} isDisabled={rangeDays === 0}>
                                Today
                            </Button>
                            <Button color="secondary" size="sm" iconLeading={RefreshCw01} onClick={() => fetchData(true)} isDisabled={refreshing}>
                                {refreshing ? "Refreshing..." : "Refresh"}
                            </Button>
                        </div>
                    }
                />

                <div className="space-y-4 bg-primary px-4 py-4 md:px-6">
                    <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                        <div className="flex flex-wrap items-center gap-2">
                            <Input
                                placeholder="Search event, client, booking or crew"
                                value={search}
                                onChange={(value) => setSearch(String(value))}
                                icon={SearchLg}
                                className="w-full md:w-80"
                            />
                            <Select
                                aria-label="Range"
                                className="w-40"
                                selectedKey={String(rangeDays)}
                                onSelectionChange={(key) => setRangeDays(Number(key) as 7 | 30 | 0)}
                                items={[
                                    { id: "7", label: "Next 7 days" },
                                    { id: "30", label: "Next 30 days" },
                                    { id: "0", label: "All dates" },
                                ]}
                            >
                                {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
                            </Select>
                        </div>
                        {range.from && range.to ? (
                            <div className="text-sm text-tertiary">
                                {formatShortDate(range.from.toISOString())} – {formatShortDate(range.to.toISOString())}
                            </div>
                        ) : (
                            <div className="text-sm text-tertiary">All dates</div>
                        )}
                    </div>

                    {/* Colour key, so the badges read without hovering or expanding. */}
                    <div className="flex flex-wrap items-center gap-2 rounded-lg bg-secondary px-3 py-2">
                        <span className="text-xs font-medium text-tertiary">Colour key</span>
                        {ASSIGNMENT_LEGEND.map((item) => (
                            <Badge key={item.label} size="sm" color={item.color}>
                                {item.label}
                            </Badge>
                        ))}
                    </div>

                    <Tabs selectedKey={tab} onSelectionChange={(key) => setTab(String(key) as "events" | "payments")}>
                        <Tabs.List type="underline" orientation="horizontal" items={[{ id: "events", label: "Events" }, { id: "payments", label: "Payments" }]}>
                            {(item) => (
                                <Tabs.Item id={item.id} label={item.label}>
                                    {item.label}
                                </Tabs.Item>
                            )}
                        </Tabs.List>

                        <Tabs.Panel id="events" className="mt-4">
                            {loading ? (
                                <div className="py-10 text-center text-sm text-tertiary">Loading events...</div>
                            ) : !days.length ? (
                                <div className="rounded-lg border border-dashed border-secondary py-12 text-center">
                                    <div className="text-sm font-semibold text-primary">No events in this range</div>
                                    <p className="mt-1 text-sm text-tertiary">Try a wider range or clear the search.</p>
                                </div>
                            ) : (
                                <div className="space-y-6">
                                    {days.map((day) => (
                                        <section key={day.dateKey} className="space-y-3">
                                            <div className="flex items-center gap-3">
                                                <h3 className="text-sm font-semibold text-primary">{day.dateLabel}</h3>
                                                <span className="h-px flex-1 bg-border-secondary" />
                                                <Badge size="sm" color="gray">
                                                    {day.events.length} event{day.events.length === 1 ? "" : "s"}
                                                </Badge>
                                            </div>

                                            {/* Desktop: full-width compact table, every detail on one line. */}
                                            <div className="hidden overflow-x-auto rounded-lg border border-secondary md:block">
                                                <table className="w-full min-w-[960px] border-collapse text-left text-sm">
                                                    <thead>
                                                        <tr className="border-b border-secondary bg-secondary/40">
                                                            <th className="px-3 py-2 font-semibold text-secondary">Event</th>
                                                            <th className="px-3 py-2 font-semibold text-secondary">Timing</th>
                                                            <th className="px-3 py-2 font-semibold text-secondary">Duration</th>
                                                            <th className="px-3 py-2 font-semibold text-secondary">Client</th>
                                                            <th className="px-3 py-2 font-semibold text-secondary">Booking</th>
                                                            <th className="px-3 py-2 font-semibold text-secondary">Head</th>
                                                            <th className="px-3 py-2 font-semibold text-secondary">Crew</th>
                                                            <th className="px-3 py-2 font-semibold text-secondary">Kit</th>
                                                            <th className="px-3 py-2 text-right font-semibold text-secondary">Action</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {day.events.map((row) => {
                                                            const eventKit = kitByEvent.get(`${row.bookingId}::${row.eventId}`) || [];
                                                            const kitOut = eventKit.filter((item) => item?.status === "assigned").length;
                                                            const hasHead = Boolean(row.head?.name);
                                                            const hasCrew = row.crew.length > 0;
                                                            const hasKit = eventKit.length > 0;
                                                            const shortfall = crewShortfall(row);
                                                            const isShort = shortfall.length > 0;
                                                            return (
                                                                <tr key={row.key} className="border-b border-secondary last:border-b-0 hover:bg-secondary/20">
                                                                    <td className="px-3 py-2 align-top">
                                                                        <div className="font-semibold text-primary">{row.eventTitle || "Untitled event"}</div>
                                                                        {requirementSummary(row.requirements) ? (
                                                                            <div className="mt-0.5 text-xs text-tertiary">{requirementSummary(row.requirements)}</div>
                                                                        ) : null}
                                                                    </td>
                                                                    <td className="whitespace-nowrap px-3 py-2 align-top text-tertiary">
                                                                        {row.timing || "TBC"}
                                                                    </td>
                                                                    <td className="whitespace-nowrap px-3 py-2 align-top text-tertiary">
                                                                        {row.duration && row.duration !== "-" ? row.duration : "-"}
                                                                    </td>
                                                                    <td className="px-3 py-2 align-top">
                                                                        <div className="text-primary">{row.clientName || "-"}</div>
                                                                        {row.clientPhone ? <div className="text-xs text-tertiary">{row.clientPhone}</div> : null}
                                                                    </td>
                                                                    <td className="whitespace-nowrap px-3 py-2 align-top">
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => navigate(`/photography/booking/view/${row.bookingId}`)}
                                                                            className="font-semibold text-brand-secondary hover:underline"
                                                                        >
                                                                            {row.bookingNumber || "Booking"}
                                                                        </button>
                                                                    </td>
                                                                    <td className="px-3 py-2 align-top">
                                                                        <Badge size="sm" color={hasHead ? HEAD_COLORS.assigned : HEAD_COLORS.missing}>
                                                                            {hasHead ? row.head?.name : "No head"}
                                                                        </Badge>
                                                                    </td>
                                                                    <td className="px-3 py-2 align-top">
                                                                        {hasCrew || isShort ? (
                                                                            <div className="flex flex-wrap gap-1">
                                                                                {row.crew.map((member) => (
                                                                                    <Badge key={`${member.crewId}-${member.role}`} size="sm" color={isShort ? "error" : CREW_COLORS.assigned}>
                                                                                        {member.crewName}
                                                                                        {member.role ? ` · ${roleLabel(member.role)}` : ""}
                                                                                        {member.callTime ? ` · ${member.callTime}` : ""}
                                                                                    </Badge>
                                                                                ))}
                                                                                {/* Short crew: show exactly which role is short and by how much. */}
                                                                                {shortfall.map((entry) => (
                                                                                    <Badge key={`short-${entry.role}`} size="sm" color="error">
                                                                                        {roleLabel(entry.role)} {entry.have}/{entry.need}
                                                                                    </Badge>
                                                                                ))}
                                                                            </div>
                                                                        ) : (
                                                                            <Badge size="sm" color={CREW_COLORS.missing}>No crew</Badge>
                                                                        )}
                                                                    </td>
                                                                    <td className="px-3 py-2 align-top">
                                                                        <div className="flex flex-col gap-1">
                                                                            <Badge size="sm" color={hasKit ? KIT_COLORS.assigned : KIT_COLORS.missing}>
                                                                                {hasKit ? (kitOut ? `${kitOut} out` : "Returned") : "No kit"}
                                                                            </Badge>
                                                                            {hasKit
                                                                                ? eventKit.map((item) => {
                                                                                      const status = kitStatus(item?.status);
                                                                                      return (
                                                                                          <span key={item.id} className="flex items-center gap-1 text-xs text-tertiary">
                                                                                              <span className="min-w-0 truncate">{item?.item?.name || "Item"}</span>
                                                                                              <Badge size="sm" color={status.color}>{status.label}</Badge>
                                                                                          </span>
                                                                                      );
                                                                                  })
                                                                                : null}
                                                                        </div>
                                                                    </td>
                                                                    <td className="whitespace-nowrap px-3 py-2 text-right align-top">
                                                                        <Button
                                                                            size="sm"
                                                                            color="secondary"
                                                                            onClick={() =>
                                                                                setManageTarget({
                                                                                    bookingId: row.bookingId,
                                                                                    eventId: row.eventId,
                                                                                    eventTitle: row.eventTitle,
                                                                                    eventDate: row.eventDate,
                                                                                    bookingNumber: row.bookingNumber,
                                                                                })
                                                                            }
                                                                        >
                                                                            Manage
                                                                        </Button>
                                                                    </td>
                                                                </tr>
                                                            );
                                                        })}
                                                    </tbody>
                                                </table>
                                            </div>

                                            {/* Mobile: each event becomes a compact accordion card. */}
                                            <div className="space-y-2 md:hidden">
                                                {day.events.map((row) => {
                                                    const eventKit = kitByEvent.get(`${row.bookingId}::${row.eventId}`) || [];
                                                    const kitOut = eventKit.filter((item) => item?.status === "assigned").length;
                                                    const hasHead = Boolean(row.head?.name);
                                                    const hasCrew = row.crew.length > 0;
                                                    const hasKit = eventKit.length > 0;
                                                    const shortfall = crewShortfall(row);
                                                    const isShort = shortfall.length > 0;
                                                    return (
                                                        <EventAccordion
                                                            key={row.key}
                                                            summary={
                                                                <div className="space-y-1.5">
                                                                    <div className="flex items-start justify-between gap-2">
                                                                        <div className="min-w-0">
                                                                            <div className="truncate text-sm font-semibold text-primary">{row.eventTitle || "Untitled event"}</div>
                                                                            <div className="mt-0.5 text-xs text-tertiary">
                                                                                {row.timing || "TBC"}
                                                                                {row.duration && row.duration !== "-" ? ` · ${row.duration}` : ""} · {row.clientName || "No client"}
                                                                            </div>
                                                                        </div>
                                                                        <span className="shrink-0 text-xs font-semibold text-brand-secondary">{row.bookingNumber || "Booking"}</span>
                                                                    </div>
                                                                    <div className="flex flex-wrap items-center gap-1">
                                                                        <Badge size="sm" color={hasHead ? HEAD_COLORS.assigned : HEAD_COLORS.missing}>{hasHead ? row.head?.name : "No head"}</Badge>
                                                                        <Badge size="sm" color={isShort ? "error" : hasCrew ? CREW_COLORS.assigned : CREW_COLORS.missing}>
                                                                            {isShort ? `Short: ${shortfall.map((s) => `${roleLabel(s.role)} ${s.have}/${s.need}`).join(", ")}` : hasCrew ? `${row.crew.length} crew` : "No crew"}
                                                                        </Badge>
                                                                        <Badge size="sm" color={hasKit ? KIT_COLORS.assigned : KIT_COLORS.missing}>{hasKit ? (kitOut ? `${kitOut} out` : "Returned") : "No kit"}</Badge>
                                                                    </div>
                                                                </div>
                                                            }
                                                        >
                                                            <div className="space-y-3">
                                                                <dl className="grid grid-cols-2 gap-2 rounded-md bg-secondary p-2 text-xs">
                                                                    <div><dt className="text-tertiary">Client</dt><dd className="font-medium text-primary">{row.clientName || "-"}</dd>{row.clientPhone ? <dd className="text-tertiary">{row.clientPhone}</dd> : null}</div>
                                                                    <div><dt className="text-tertiary">Event date</dt><dd className="font-medium text-primary">{formatShortDate(row.eventDate)}</dd></div>
                                                                </dl>
                                                                <div className="space-y-1">
                                                                    <div className="text-xs font-medium text-tertiary">Crew</div>
                                                                    {hasCrew || isShort ? (
                                                                        <ul className="space-y-1">
                                                                            {row.crew.map((member) => (
                                                                                <li key={`${member.crewId}-${member.role}`} className="flex items-center justify-between gap-2 rounded-md border border-secondary px-2 py-1.5 text-xs">
                                                                                    <span className="min-w-0 truncate text-primary">{member.crewName}</span>
                                                                                    <span className="flex shrink-0 items-center gap-1">
                                                                                        <Badge size="sm" color={isShort ? "error" : CREW_COLORS.assigned}>{member.role ? roleLabel(member.role) : "Crew"}</Badge>
                                                                                        {member.callTime ? <span className="text-tertiary">{member.callTime}</span> : null}
                                                                                    </span>
                                                                                </li>
                                                                            ))}
                                                                            {shortfall.map((entry) => (
                                                                                <li key={`short-${entry.role}`} className="flex items-center justify-between gap-2 rounded-md border border-error_subtle px-2 py-1.5 text-xs">
                                                                                    <span className="text-error-primary">Missing {roleLabel(entry.role)}</span>
                                                                                    <Badge size="sm" color="error">{entry.have}/{entry.need}</Badge>
                                                                                </li>
                                                                            ))}
                                                                        </ul>
                                                                    ) : (
                                                                        <p className="text-xs text-tertiary">No crew assigned.</p>
                                                                    )}
                                                                </div>
                                                                {hasKit ? (
                                                                    <div className="space-y-1 border-t border-secondary pt-2">
                                                                        <div className="text-xs font-medium text-tertiary">Head inventory</div>
                                                                        <ul className="space-y-1">
                                                                            {eventKit.map((item) => {
                                                                                const status = kitStatus(item?.status);
                                                                                return (
                                                                                    <li key={item.id} className="flex items-center justify-between gap-2 text-xs">
                                                                                        <span className="min-w-0 truncate text-primary">{item?.item?.name || "Item"}{Number(item?.assignedQty || 1) > 1 ? ` ×${item.assignedQty}` : ""}</span>
                                                                                        <Badge size="sm" color={status.color}>{status.label}</Badge>
                                                                                    </li>
                                                                                );
                                                                            })}
                                                                        </ul>
                                                                    </div>
                                                                ) : null}
                                                                <Button
                                                                    size="sm"
                                                                    color="primary"
                                                                    className="w-full"
                                                                    onClick={() =>
                                                                        setManageTarget({
                                                                            bookingId: row.bookingId,
                                                                            eventId: row.eventId,
                                                                            eventTitle: row.eventTitle,
                                                                            eventDate: row.eventDate,
                                                                            bookingNumber: row.bookingNumber,
                                                                        })
                                                                    }
                                                                >
                                                                    Manage event
                                                                </Button>
                                                            </div>
                                                        </EventAccordion>
                                                    );
                                                })}
                                            </div>
                                        </section>
                                    ))}
                                </div>
                            )}
                        </Tabs.Panel>

                        <Tabs.Panel id="payments" className="mt-4">
                            {loading ? (
                                <div className="py-10 text-center text-sm text-tertiary">Loading payments...</div>
                            ) : !bookingsInView.length ? (
                                <div className="rounded-lg border border-dashed border-secondary py-12 text-center">
                                    <div className="text-sm font-semibold text-primary">No bookings in this range</div>
                                    <p className="mt-1 text-sm text-tertiary">Payments are recorded against a booking, not an event.</p>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    <div className="rounded-lg bg-secondary px-4 py-3 text-sm text-secondary">
                                        Payments belong to a booking rather than an individual event. <strong>Cr</strong> is money
                                        received from the client, <strong>Dr</strong> is money paid out for services — profit is Cr − Dr.
                                    </div>

                                    {bookingsInView.map((booking) => {
                                        const rows = paymentsByBooking.get(booking.bookingId) || [];
                                        // Credits are client receipts, debits are service payouts.
                                        const credit = rows
                                            .filter((payment) => payment?.paymentType !== "Dr")
                                            .reduce((sum, payment) => sum + Number(payment?.amount || 0), 0);
                                        const debit = rows
                                            .filter((payment) => payment?.paymentType === "Dr")
                                            .reduce((sum, payment) => sum + Number(payment?.amount || 0), 0);
                                        const profit = credit - debit;
                                        return (
                                            <section key={booking.bookingId} className="overflow-hidden rounded-lg border border-secondary">
                                                <header className="flex flex-wrap items-center justify-between gap-2 bg-secondary px-4 py-3">
                                                    <div>
                                                        <button
                                                            type="button"
                                                            onClick={() => navigate(`/photography/payments/view/${booking.bookingId}`)}
                                                            className="text-sm font-semibold text-primary hover:underline"
                                                        >
                                                            {booking.bookingNumber || "Booking"}
                                                        </button>
                                                        <div className="text-xs text-tertiary">{booking.clientName || "-"}</div>
                                                    </div>
                                                    <div className="flex flex-wrap items-center gap-4 text-right">
                                                        <div>
                                                            <div className="text-xs text-tertiary">Cr</div>
                                                            <div className="text-sm font-semibold text-success-primary">{inr(credit)}</div>
                                                        </div>
                                                        <div>
                                                            <div className="text-xs text-tertiary">Dr</div>
                                                            <div className="text-sm font-semibold text-error-primary">{inr(debit)}</div>
                                                        </div>
                                                        <div>
                                                            <div className="text-xs text-tertiary">Profit</div>
                                                            <div className={`text-sm font-semibold ${profit < 0 ? "text-error-primary" : "text-primary"}`}>{inr(profit)}</div>
                                                        </div>
                                                    </div>
                                                </header>
                                                {rows.length ? (
                                                    <div className="overflow-x-auto">
                                                        <table className="w-full border-collapse text-left text-sm">
                                                            <thead>
                                                                <tr className="border-b border-secondary">
                                                                    <th className="px-4 py-2 font-semibold text-secondary">Receipt</th>
                                                                    <th className="px-4 py-2 font-semibold text-secondary">Date</th>
                                                                    <th className="px-4 py-2 font-semibold text-secondary">Type</th>
                                                                    <th className="px-4 py-2 font-semibold text-secondary">Mode</th>
                                                                    <th className="px-4 py-2 font-semibold text-secondary">Remarks</th>
                                                                    <th className="px-4 py-2 text-right font-semibold text-secondary">Amount</th>
                                                                </tr>
                                                            </thead>
                                                            <tbody>
                                                                {rows.map((payment) => {
                                                                    const isDebit = payment?.paymentType === "Dr";
                                                                    return (
                                                                        <tr key={payment.id} className="border-b border-secondary last:border-b-0">
                                                                            <td className="px-4 py-2 text-primary">{payment?.receiptNo || "-"}</td>
                                                                            <td className="px-4 py-2 text-tertiary">{formatDateTime(payment?.paymentDate)}</td>
                                                                            <td className="px-4 py-2">
                                                                                <Badge size="sm" color={isDebit ? "error" : "success"}>
                                                                                    {isDebit ? "Dr · Service" : "Cr · Company"}
                                                                                </Badge>
                                                                            </td>
                                                                            <td className="px-4 py-2 text-tertiary">{payment?.paymentStore?.title || "-"}</td>
                                                                            <td className="px-4 py-2 text-tertiary">{payment?.remarks || "-"}</td>
                                                                            <td className={`px-4 py-2 text-right font-medium ${isDebit ? "text-error-primary" : "text-primary"}`}>
                                                                                {isDebit ? "−" : ""}{inr(payment?.amount)}
                                                                            </td>
                                                                        </tr>
                                                                    );
                                                                })}
                                                            </tbody>
                                                        </table>
                                                    </div>
                                                ) : (
                                                    <div className="px-4 py-6 text-center text-sm text-tertiary">No payments recorded for this booking.</div>
                                                )}
                                            </section>
                                        );
                                    })}

                                    <div className="flex flex-wrap items-center justify-end gap-5 rounded-lg bg-secondary px-4 py-3">
                                        <span className="mr-auto text-sm text-tertiary">Totals across these bookings</span>
                                        <span className="flex items-center gap-2 text-sm">
                                            <span className="text-tertiary">Cr</span>
                                            <span className="font-semibold text-success-primary">{inr(ledgerTotals.credit)}</span>
                                        </span>
                                        <span className="flex items-center gap-2 text-sm">
                                            <span className="text-tertiary">Dr</span>
                                            <span className="font-semibold text-error-primary">{inr(ledgerTotals.debit)}</span>
                                        </span>
                                        <span className="flex items-center gap-2 text-sm">
                                            <span className="text-tertiary">Profit</span>
                                            <span className={`text-base font-semibold ${ledgerTotals.profit < 0 ? "text-error-primary" : "text-primary"}`}>
                                                {inr(ledgerTotals.profit)}
                                            </span>
                                        </span>
                                    </div>
                                </div>
                            )}
                        </Tabs.Panel>
                    </Tabs>
                </div>
            </TableCard.Root>

            <ManageEventModal event={manageTarget} onClose={() => setManageTarget(null)} onSaved={() => fetchData(true)} />
        </DefaultLayout>
    );
}
