import { fetchWithToken } from "@/utils/fetchApi";

export const createPhotographyCrew = async (payload: Record<string, unknown>) => {
    return await fetchWithToken("/api/photography-crew", payload, { method: "POST" });
};

export const getPhotographyCrew = async (params: Record<string, unknown> = {}) => {
    return await fetchWithToken("/api/photography-crew", params);
};

export const getPhotographyCrewById = async (id: string) => {
    return await fetchWithToken(`/api/photography-crew/${id}`);
};

export const updatePhotographyCrewById = async (id: string, payload: Record<string, unknown>) => {
    return await fetchWithToken(`/api/photography-crew/${id}`, payload, { method: "PUT" });
};
