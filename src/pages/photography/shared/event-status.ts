/**
 * Shared status colours for photography events.
 *
 * Events and Timetable both read from here so a colour always means the same
 * thing wherever it appears — users can scan a card without reading the labels.
 */
import type { BadgeColors } from "@/components/base/badges/badge-types";

export type AssignmentState = "assigned" | "missing";

/** Event head: brand colour when a lead is set, grey when nobody leads the event. */
export const HEAD_COLORS: Record<AssignmentState, BadgeColors> = {
    assigned: "brand",
    missing: "gray",
};

/** Crew: blue when at least one member is assigned, grey when the event has none. */
export const CREW_COLORS: Record<AssignmentState, BadgeColors> = {
    assigned: "blue",
    missing: "gray",
};

/** Inventory kit: purple when a kit is issued to the head, grey when nothing is out. */
export const KIT_COLORS: Record<AssignmentState, BadgeColors> = {
    assigned: "purple",
    missing: "gray",
};

/** Per-item kit status once something has been issued. */
export const KIT_STATUS: Record<string, { label: string; color: BadgeColors }> = {
    assigned: { label: "Out with head", color: "warning" },
    returned: { label: "Returned", color: "success" },
    damaged: { label: "Damaged", color: "error" },
    lost: { label: "Lost", color: "error" },
};

export const kitStatus = (status: unknown) => KIT_STATUS[String(status || "assigned")] || KIT_STATUS.assigned;

/** Short legend text reused by both screens. */
export const ASSIGNMENT_LEGEND: { label: string; color: BadgeColors }[] = [
    { label: "Head assigned", color: HEAD_COLORS.assigned },
    { label: "No head", color: HEAD_COLORS.missing },
    { label: "Crew assigned", color: CREW_COLORS.assigned },
    { label: "No crew", color: CREW_COLORS.missing },
    { label: "Kit issued", color: KIT_COLORS.assigned },
    { label: "No kit", color: KIT_COLORS.missing },
];
