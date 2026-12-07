import { fetchWithToken } from "@/utils/fetchApi";

export type PhotographyDashboard = {
    range: { days: number; from: string; to: string };
    money: {
        credit: number;
        debit: number;
        profit: number;
        totalBookingValue: number;
        pendingAmount: number;
        estimateValue: number;
    };
    bookings: { total: number; fullyPaid: number; partial: number; unpaid: number; status: { paid: number; partial: number; pending: number } };
    events: {
        total: number;
        upcoming: number;
        shortCrewed: number;
        crewSlotsRequired: number;
        crewSlotsFilled: number;
        crewCoverage: number;
        byMonth: { labels: string[]; counts: number[] };
    };
    estimates: { total: number; converted: number; conversionRate: number };
    crew: { total: number };
    inventory: { items: number; units: number; unitsOut: number; utilization: number };
    revenueTrend: { labels: string[]; credit: number[]; debit: number[] };
    upcoming: Array<{
        bookingId: string;
        bookingNumber: string;
        clientName: string;
        title: string;
        date: string;
        dateKey: string;
        timing: string;
    }>;
};

export const getPhotographyDashboard = async (params: Record<string, unknown> = {}) => {
    return await fetchWithToken("/api/photography-dashboard", params);
};
