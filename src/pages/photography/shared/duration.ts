export type Duration = {
    hours: number;
    minutes: number;
};

export const formatDurationLabel = (hours: number, minutes: number) => {
    const h = Number(hours) || 0;
    const m = Number(minutes) || 0;
    const parts: string[] = [];
    if (h > 0) parts.push(`${h}hr${h === 1 ? "" : "s"}`);
    if (m > 0) parts.push(`${m}min${m === 1 ? "" : "s"}`);
    return parts.length ? parts.join(" ") : "-";
};

export const formatEventTimingFromStart = (event: any) => {
    const startTime = String(event?.startTime || event?.timing || "").trim();
    if (!startTime) return "-";
    if (!/^\d{2}:\d{2}$/.test(startTime)) return startTime;
    const [hours, minutes] = startTime.split(":").map(Number);
    const suffix = hours >= 12 ? "PM" : "AM";
    const displayHours = hours % 12 === 0 ? 12 : hours % 12;
    const start = `${displayHours}:${String(minutes).padStart(2, "0")} ${suffix}`;
    const durationHours = Number(event?.durationHours || 0);
    const durationMinutes = Number(event?.durationMinutes || 0);
    if (durationHours <= 0 && durationMinutes <= 0) return start;
    const endMinutesTotal = minutes + durationMinutes;
    const endHours = hours + durationHours + Math.floor(endMinutesTotal / 60);
    const endMinutes = endMinutesTotal % 60;
    const normalizedHours = endHours % 24;
    const endSuffix = normalizedHours >= 12 ? "PM" : "AM";
    const displayEnd = normalizedHours % 12 === 0 ? 12 : normalizedHours % 12;
    return `${start} - ${displayEnd}:${String(endMinutes).padStart(2, "0")} ${endSuffix}`;
};
