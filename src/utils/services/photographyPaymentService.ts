import { fetchWithOutToken, fetchWithToken } from "@/utils/fetchApi";
import { useStoreLogin } from "@/store/login";

export const getPhotographyPayments = async (params: Record<string, unknown> = {}) => {
    return await fetchWithToken("/api/photography-payment", params);
};

export const getPhotographyPaymentById = async (id: string) => {
    return await fetchWithToken(`/api/photography-payment/${id}`);
};

export const createPhotographyPayment = async (payload: Record<string, unknown>) => {
    return await fetchWithToken("/api/photography-payment", payload, { method: "POST" });
};

/**
 * Per-booking credits, debits and profit.
 * Credits are client receipts, debits are service payouts, profit = Cr − Dr.
 */
export const getPhotographyProfitSummary = async (params: Record<string, unknown> = {}) => {
    return await fetchWithToken("/api/photography-payment-profit", params);
};

/** Where a payment sits in the ledger. */
export type PaymentDirection = "paymentToCompany" | "paymentForService";

export const updatePhotographyPaymentById = async (id: string, payload: Record<string, unknown>) => {
    return await fetchWithToken(`/api/photography-payment/${id}`, payload, { method: "PUT" });
};

export const deletePhotographyPaymentById = async (id: string) => {
    return await fetchWithToken(`/api/photography-payment/${id}`, {}, { method: "DELETE" });
};

/**
 * Receipt data.
 *
 * The endpoint is public (so a receipt link works without a session), but it is also
 * called from inside the app while signed in. Sending the token when present keeps
 * both paths working — the backend scopes records by the caller's company.
 */
export const getPhotographyPaymentReceipt = async (id: string) => {
    const token = useStoreLogin.getState().authToken;
    if (token) return await fetchWithToken(`/api/photography-payment/receipt/${id}`);
    return await fetchWithOutToken(`/api/photography-payment/receipt/${id}`);
};
