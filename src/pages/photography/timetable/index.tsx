import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { DefaultLayout } from "@/layouts/DefaultLayout";
import { TableCard } from "@/components/application/table/table";
import { Badge } from "@/components/base/badges/badges";
import { cx } from "@/utils/cx";
import { Button } from "@/components/base/buttons/button";
import { useStoreSnackbar } from "@/store/snackbar";
import { getPhotographyTimetable } from "@/utils/services/photographyBookingService";
import { ArrowLeft, ArrowRight } from "@untitledui/icons";
import { employmentLabel, roleLabel } from "@/pages/photography/crew";
import {
    ASSIGNMENT_LEGEND,
    CREW_COLORS,
    HEAD_COLORS,
} from "@/pages/photography/shared/event-status";

type Engagement = {
    crewId: string;
    crewName: string;
    crewRoles: string[];
    employmentType: string;
    role: string;
    callTime: string;
    bookingId: string;
    bookingNumber: string;
    clientName: string;
    eventTitle: string;
    eventDate: string;
    dateKey: string;
    timing: string;
    head: { id: string; name: string } | null;
};

type UnassignedEvent = {
    bookingId: string;
    bookingNumber: string;
    clientName: string;
    eventTitle: string;
    dateKey: string;
    timing: string;
};

type CrewSummary = {
    crew: { id: string; name: string; roles: string[]; employmentType: string };
    totalEngagements: number;
    engagedDays: number;
    roleCounts: Record<string, number>;
};

const DAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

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

const formatDayNumber = (date: Date) => `${date.getDate()} ${date.toLocaleString("en-US", { month: "short" })}`;

export default function PhotographyTimetablePage() {
    const navigate = useNavigate();
    const { showSnackbar } = useStoreSnackbar();
    const [loading, setLoading] = useState(true);
    const [view, setView] = useState<"week" | "month">("week");
    const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date()));
    const [monthAnchor, setMonthAnchor] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
    const [engagements, setEngagements] = useState<Engagement[]>([]);
    const [unassigned, setUnassigned] = useState<UnassignedEvent[]>([]);
    const [summary, setSummary] = useState<CrewSummary[]>([]);
    const [crewList, setCrewList] = useState<any[]>([]);

    const range = useMemo(() => {
        if (view === "week") {
            const from = new Date(weekStart);
            const to = new Date(weekStart);
            to.setDate(to.getDate() + 6);
            return { from, to };
        }
        const from = new Date(monthAnchor.getFullYear(), monthAnchor.getMonth(), 1);
        const to = new Date(monthAnchor.getFullYear(), monthAnchor.getMonth() + 1, 0);
        return { from, to };
    }, [view, weekStart, monthAnchor]);

    const fetchTimetable = async () => {
        setLoading(true);
        try {
            const response: any = await getPhotographyTimetable({
                from: toDateKey(range.from),
                to: toDateKey(range.to),
            });
            const data = response?.data ?? response;
            setEngagements(Array.isArray(data?.engagements) ? data.engagements : []);
            setUnassigned(Array.isArray(data?.unassignedEvents) ? data.unassignedEvents : []);
            setSummary(Array.isArray(data?.summary) ? data.summary : []);
            setCrewList(Array.isArray(data?.crew) ? data.crew : []);
        } catch (error: any) {
            showSnackbar({
                title: "Error",
                description: error?.error?.message || error?.message || "Failed to load timetable",
                color: "danger",
            });
            setEngagements([]);
            setUnassigned([]);
            setSummary([]);
            setCrewList([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchTimetable();
    }, [range.from.getTime(), range.to.getTime()]);

    const weekDays = useMemo(() => {
        return Array.from({ length: 7 }).map((_, i) => {
            const day = new Date(weekStart);
            day.setDate(day.getDate() + i);
            return day;
        });
    }, [weekStart]);

    const engagementsByDateAndCrew = useMemo(() => {
        const map = new Map<string, Engagement[]>();
        for (const entry of engagements) {
            const key = `${entry.dateKey}__${entry.crewId}`;
            const list = map.get(key) || [];
            list.push(entry);
            map.set(key, list);
        }
        return map;
    }, [engagements]);

    const unassignedByDate = useMemo(() => {
        const map = new Map<string, UnassignedEvent[]>();
        for (const entry of unassigned) {
            const list = map.get(entry.dateKey) || [];
            list.push(entry);
            map.set(entry.dateKey, list);
        }
        return map;
    }, [unassigned]);

    const monthDays = useMemo(() => {
        const first = new Date(monthAnchor.getFullYear(), monthAnchor.getMonth(), 1);
        const startOffset = (first.getDay() === 0 ? 6 : first.getDay() - 1);
        const daysInMonth = new Date(monthAnchor.getFullYear(), monthAnchor.getMonth() + 1, 0).getDate();
        const cells: (Date | null)[] = Array.from({ length: startOffset }).map(() => null);
        for (let day = 1; day <= daysInMonth; day += 1) cells.push(new Date(monthAnchor.getFullYear(), monthAnchor.getMonth(), day));
        while (cells.length % 7 !== 0) cells.push(null);
        return cells;
    }, [monthAnchor]);

    const monthEventsByDate = useMemo(() => {
        const map = new Map<string, { engagements: Engagement[]; unassigned: UnassignedEvent[] }>();
        for (const entry of engagements) {
            const cell = map.get(entry.dateKey) || { engagements: [], unassigned: [] };
            cell.engagements.push(entry);
            map.set(entry.dateKey, cell);
        }
        for (const entry of unassigned) {
            const cell = map.get(entry.dateKey) || { engagements: [], unassigned: [] };
            cell.unassigned.push(entry);
            map.set(entry.dateKey, cell);
        }
        return map;
    }, [engagements, unassigned]);

    const monthCrewSummary = useMemo(() => {
        const totals = new Map<string, CrewSummary>();
        for (const entry of summary) {
            totals.set(String(entry.crew.id), entry);
        }
        return [...totals.values()].sort((a, b) => b.totalEngagements - a.totalEngagements);
    }, [summary]);

    return (
        <DefaultLayout>
            <TableCard.Root>
                <TableCard.Header
                    title="Photography - Crew Timetable"
                    badge={loading ? "..." : String(engagements.length + unassigned.length)}
                    contentTrailing={
                        <div className="flex flex-wrap items-center gap-2">
                            <div className="flex rounded-lg border border-secondary p-0.5">
                                <Button size="sm" color={view === "week" ? "primary" : "secondary"} onClick={() => setView("week")} className="border-0">
                                    Weekly
                                </Button>
                                <Button size="sm" color={view === "month" ? "primary" : "secondary"} onClick={() => setView("month")} className="border-0">
                                    Monthly
                                </Button>
                            </div>
                            {view === "week" ? (
                                <>
                                    <Button size="sm" color="secondary" iconLeading={ArrowLeft} onClick={() => {
                                        const prev = new Date(weekStart);
                                        prev.setDate(prev.getDate() - 7);
                                        setWeekStart(prev);
                                    }}>
                                        Prev
                                    </Button>
                                    <Button size="sm" color="secondary" onClick={() => setWeekStart(startOfWeek(new Date()))}>
                                        Today
                                    </Button>
                                    <Button size="sm" color="secondary" iconTrailing={ArrowRight} onClick={() => {
                                        const next = new Date(weekStart);
                                        next.setDate(next.getDate() + 7);
                                        setWeekStart(next);
                                    }}>
                                        Next
                                    </Button>
                                </>
                            ) : (
                                <>
                                    <Button size="sm" color="secondary" iconLeading={ArrowLeft} onClick={() => setMonthAnchor(new Date(monthAnchor.getFullYear(), monthAnchor.getMonth() - 1, 1))}>
                                        Prev
                                    </Button>
                                    <Button size="sm" color="secondary" onClick={() => setMonthAnchor(new Date(new Date().getFullYear(), new Date().getMonth(), 1))}>
                                        Today
                                    </Button>
                                    <Button size="sm" color="secondary" iconTrailing={ArrowRight} onClick={() => setMonthAnchor(new Date(monthAnchor.getFullYear(), monthAnchor.getMonth() + 1, 1))}>
                                        Next
                                    </Button>
                                </>
                            )}
                        </div>
                    }
                />
                <div className="flex flex-wrap items-center gap-2 rounded-lg bg-secondary px-3 py-2">
                    <span className="text-xs font-medium text-tertiary">Colour key</span>
                    {ASSIGNMENT_LEGEND.map((item) => (
                        <Badge key={item.label} size="sm" color={item.color}>
                            {item.label}
                        </Badge>
                    ))}
                </div>

                <div className="space-y-4 bg-primary px-4 py-5 md:px-6">
                    {view === "week" ? (
                        <>
                            <div className="text-sm font-semibold text-primary">
                                {formatDayNumber(range.from)} – {formatDayNumber(range.to)}, {range.to.getFullYear()}
                            </div>
                            <div className="overflow-x-auto rounded-lg border border-secondary">
                                <table className="w-full min-w-[900px] border-collapse text-left text-sm">
                                    <thead>
                                        <tr className="border-b border-secondary bg-secondary/30">
                                            <th className="sticky left-0 z-10 min-w-[180px] bg-secondary/30 px-3 py-2 font-semibold text-primary">Crew Member</th>
                                            {weekDays.map((day, index) => (
                                                <th key={index} className="min-w-[130px] px-3 py-2 font-semibold text-primary">
                                                    {DAY_LABELS[index]}
                                                    <div className="text-xs font-normal text-tertiary">{formatDayNumber(day)}</div>
                                                </th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {crewList.map((member: any) => (
                                            <tr key={member.id} className="border-b border-secondary">
                                                <td className="sticky left-0 z-10 bg-primary px-3 py-2 shadow-[4px_0_8px_-6px_rgba(0,0,0,0.35)]">
                                                    <div className="text-sm font-medium text-primary">{member.name || "-"}</div>
                                                    <div className="mt-1 flex flex-wrap gap-1">
                                                        <Badge size="sm" color={String(member.employmentType) === "outsourced" ? "warning" : "success"}>
                                                            {employmentLabel(member.employmentType)}
                                                        </Badge>
                                                        {(Array.isArray(member.roles) ? member.roles : []).map((role: string) => (
                                                            <Badge key={role} size="sm" color="brand">
                                                                {roleLabel(role)}
                                                            </Badge>
                                                        ))}
                                                    </div>
                                                </td>
                                                {weekDays.map((day, index) => {
                                                    const dayKey = toDateKey(day);
                                                    const dayEngagements = engagementsByDateAndCrew.get(`${dayKey}__${member.id}`) || [];
                                                    return (
                                                        <td key={index} className="border-l border-secondary px-2 py-2 align-top">
                                                            {dayEngagements.map((entry, entryIndex) => (
                                                                <button
                                                                    key={entryIndex}
                                                                    type="button"
                                                                    onClick={() => navigate(`/photography/booking/view/${entry.bookingId}`)}
                                                                    className={cx(
                                                                        "mb-1 w-full rounded border px-2 py-1 text-left text-xs transition",
                                                                        // Head engagements use the same colour as the Events page.
                                                                        entry.head?.id && entry.head.id === entry.crewId
                                                                            ? "border-brand-200 bg-brand-50 hover:bg-brand-100"
                                                                            : "border-blue-200 bg-blue-50 hover:bg-blue-100",
                                                                    )}
                                                                >
                                                                    <div className="flex items-center justify-between gap-1">
                                                                        <span className="font-semibold text-brand-700">
                                                                            {entry.callTime || entry.timing || "All day"}
                                                                        </span>
                                                                        <Badge
                                                                            size="sm"
                                                                            color={
                                                                                entry.head?.id && entry.head.id === entry.crewId
                                                                                    ? HEAD_COLORS.assigned
                                                                                    : CREW_COLORS.assigned
                                                                            }
                                                                        >
                                                                            {entry.head?.id && entry.head.id === entry.crewId ? "Head" : roleLabel(entry.role) || "Crew"}
                                                                        </Badge>
                                                                    </div>
                                                                    <div className="truncate text-primary">{entry.eventTitle}</div>
                                                                    <div className="truncate text-tertiary">{entry.clientName}</div>
                                                                </button>
                                                            ))}
                                                        </td>
                                                    );
                                                })}
                                            </tr>
                                        ))}
                                        {!crewList.length && !loading ? (
                                            <tr>
                                                <td colSpan={8} className="px-3 py-6 text-center text-tertiary">
                                                    No crew members found. Add crew to see their engagements.
                                                </td>
                                            </tr>
                                        ) : null}
                                        <tr className="bg-secondary/20">
                                            <td className="sticky left-0 z-10 bg-secondary/20 px-3 py-2 text-sm font-semibold text-primary">Unassigned Events</td>
                                            {weekDays.map((day, index) => {
                                                const dayKey = toDateKey(day);
                                                const dayUnassigned = unassignedByDate.get(dayKey) || [];
                                                return (
                                                    <td key={index} className="border-l border-secondary px-2 py-2 align-top">
                                                        {dayUnassigned.map((entry, entryIndex) => (
                                                            <button
                                                                key={entryIndex}
                                                                type="button"
                                                                onClick={() => navigate(`/photography/booking/view/${entry.bookingId}`)}
                                                                className="mb-1 w-full rounded border border-warning-200 bg-warning-50 px-2 py-1 text-left text-xs hover:bg-warning-100"
                                                            >
                                                                <div className="font-semibold text-warning-700">{entry.eventTitle}</div>
                                                                <div className="truncate text-tertiary">
                                                                    {entry.bookingNumber} • {entry.clientName}
                                                                </div>
                                                            </button>
                                                        ))}
                                                    </td>
                                                );
                                            })}
                                        </tr>
                                    </tbody>
                                </table>
                            </div>
                        </>
                    ) : (
                        <>
                            <div className="text-sm font-semibold text-primary">
                                {monthAnchor.toLocaleString("en-US", { month: "long" })} {monthAnchor.getFullYear()}
                            </div>
                            <div className="overflow-x-auto rounded-lg border border-secondary">
                                <table className="w-full border-collapse text-sm">
                                    <thead>
                                        <tr className="border-b border-secondary bg-secondary/30">
                                            {DAY_LABELS.map((label) => (
                                                <th key={label} className="px-3 py-2 text-center font-semibold text-primary">
                                                    {label}
                                                </th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {Array.from({ length: monthDays.length / 7 }).map((_, rowIndex) => (
                                            <tr key={rowIndex} className="border-b border-secondary">
                                                {monthDays.slice(rowIndex * 7, rowIndex * 7 + 7).map((day, colIndex) => {
                                                    if (!day) {
                                                        return <td key={colIndex} className="border-l border-secondary bg-secondary/10 px-2 py-2" />;
                                                    }
                                                    const dayKey = toDateKey(day);
                                                    const dayEvents = monthEventsByDate.get(dayKey);
                                                    const isToday = dayKey === toDateKey(new Date());
                                                    return (
                                                        <td key={colIndex} className={`border-l border-secondary px-2 py-2 align-top ${isToday ? "bg-brand-50" : ""}`}>
                                                            <div className="text-xs font-semibold text-primary">{day.getDate()}</div>
                                                            {dayEvents?.engagements.length ? (
                                                                <div className="mt-1 rounded bg-brand-50 px-1.5 py-0.5 text-center text-xs font-semibold text-brand-700">
                                                                    {dayEvents.engagements.length} assigned
                                                                </div>
                                                            ) : null}
                                                            {dayEvents?.unassigned.length ? (
                                                                <div className="mt-1 rounded bg-warning-50 px-1.5 py-0.5 text-center text-xs font-semibold text-warning-700">
                                                                    {dayEvents.unassigned.length} unassigned
                                                                </div>
                                                            ) : null}
                                                        </td>
                                                    );
                                                })}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                            <div className="rounded-lg border border-secondary">
                                <div className="border-b border-secondary bg-secondary/20 px-3 py-2 text-sm font-semibold text-primary">Crew Engagement Summary</div>
                                <table className="w-full border-collapse text-left text-sm">
                                    <thead>
                                        <tr className="border-b border-secondary">
                                            <th className="px-3 py-2 font-semibold text-primary">Crew Member</th>
                                            <th className="px-3 py-2 font-semibold text-primary">Type</th>
                                            <th className="px-3 py-2 font-semibold text-primary">Roles</th>
                                            <th className="px-3 py-2 font-semibold text-primary">Total Events</th>
                                            <th className="px-3 py-2 font-semibold text-primary">Engaged Days</th>
                                            <th className="px-3 py-2 font-semibold text-primary">By Role</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {monthCrewSummary.map((entry) => (
                                            <tr key={entry.crew.id} className="border-b border-secondary">
                                                <td className="px-3 py-2 text-primary">{entry.crew.name}</td>
                                                <td className="px-3 py-2">
                                                    <Badge size="sm" color={entry.crew.employmentType === "outsourced" ? "warning" : "success"}>
                                                        {employmentLabel(entry.crew.employmentType)}
                                                    </Badge>
                                                </td>
                                                <td className="px-3 py-2">
                                                    <div className="flex flex-wrap gap-1">
                                                        {(Array.isArray(entry.crew.roles) ? entry.crew.roles : []).map((role) => (
                                                            <Badge key={role} size="sm" color="brand">
                                                                {roleLabel(role)}
                                                            </Badge>
                                                        ))}
                                                    </div>
                                                </td>
                                                <td className="px-3 py-2 text-primary">{entry.totalEngagements}</td>
                                                <td className="px-3 py-2 text-primary">{entry.engagedDays}</td>
                                                <td className="px-3 py-2 text-tertiary">
                                                    {Object.entries(entry.roleCounts)
                                                        .filter(([, count]) => Number(count) > 0)
                                                        .map(([role, count]) => `${roleLabel(role)}: ${count}`)
                                                        .join(", ") || "-"}
                                                </td>
                                            </tr>
                                        ))}
                                        {!monthCrewSummary.length && !loading ? (
                                            <tr>
                                                <td colSpan={6} className="px-3 py-6 text-center text-tertiary">
                                                    No crew engagements in this month.
                                                </td>
                                            </tr>
                                        ) : null}
                                    </tbody>
                                </table>
                            </div>
                        </>
                    )}
                    {loading ? <div className="text-sm text-tertiary">Loading timetable...</div> : null}
                </div>
            </TableCard.Root>
        </DefaultLayout>
    );
}
