import { fetchWithToken } from "@/utils/fetchApi";

/**
 * Photography company details — separate from the global company config.
 * Used by the photography mails and WhatsApp messages.
 */
export type PhotographyCompanyInfo = {
    id?: string;
    name: string;
    gst: string;
    address: string;
    location: string;
    logo: string;
    favicon: string;
};

export const getPhotographyCompanyInfo = async () => {
    return await fetchWithToken("/api/photography-company-info");
};

export const savePhotographyCompanyInfo = async (payload: Partial<PhotographyCompanyInfo>) => {
    return await fetchWithToken("/api/photography-company-info", payload, { method: "POST" });
};
