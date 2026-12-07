import { fetchWithToken } from "@/utils/fetchApi";

export const getPhotographyInventoryItems = async (params: Record<string, unknown> = {}) => {
    return await fetchWithToken("/api/photography-inventory", params);
};

export const getPhotographyInventoryItemById = async (id: string) => {
    return await fetchWithToken(`/api/photography-inventory/${id}`);
};

export const createPhotographyInventoryItem = async (payload: Record<string, unknown>) => {
    return await fetchWithToken("/api/photography-inventory", payload, { method: "POST" });
};

export const updatePhotographyInventoryItemById = async (id: string, payload: Record<string, unknown>) => {
    return await fetchWithToken(`/api/photography-inventory/${id}`, payload, { method: "PUT" });
};

export const deletePhotographyInventoryItemById = async (id: string) => {
    return await fetchWithToken(`/api/photography-inventory/${id}`, {}, { method: "DELETE" });
};

export const getPhotographyInventoryAssignments = async (params: Record<string, unknown> = {}) => {
    return await fetchWithToken("/api/photography-inventory/assignments", params);
};

export const assignPhotographyInventory = async (payload: { booking: string; eventId: string; items: { item: string; qty: number; notes?: string }[] }) => {
    return await fetchWithToken("/api/photography-inventory/assign", payload, { method: "POST" });
};

export const receivePhotographyInventory = async (assignmentId: string, payload: { status?: string; returnedQty?: number; conditionNotes?: string } = {}) => {
    return await fetchWithToken(`/api/photography-inventory/${assignmentId}/receive`, payload, { method: "POST" });
};

export const receiveAllPhotographyInventory = async (payload: { booking: string; eventId: string }) => {
    return await fetchWithToken("/api/photography-inventory/receive-all", payload, { method: "POST" });
};

export const repairPhotographyInventory = async (assignmentId: string) => {
    return await fetchWithToken(`/api/photography-inventory/${assignmentId}/repair`, {}, { method: "POST" });
};

export const cancelPhotographyInventoryAssignment = async (assignmentId: string) => {
    return await fetchWithToken(`/api/photography-inventory/assignment/${assignmentId}`, {}, { method: "DELETE" });
};
