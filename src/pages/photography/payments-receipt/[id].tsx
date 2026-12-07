import { useEffect, useState } from "react";
import { useParams } from "react-router";
import { LoadingIndicator } from "@/components/application/loading-indicator/loading-indicator";
import { getPhotographyPaymentReceipt } from "@/utils/services/photographyPaymentService";

/** Brand mark fallback. The artwork is navy, so it always sits on a light chip. */
const FALLBACK_LOGO = "https://travelimg.b-cdn.net/urbanYatras/Capturing_Logo.png";

const inr = (value: unknown) =>
    `₹${Number(value || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const formatDate = (value: unknown) => {
    if (!value) return "-";
    const d = new Date(String(value));
    if (Number.isNaN(d.getTime())) return String(value);
    return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};

const formatDateTime = (value: unknown) => {
    if (!value) return "-";
    const d = new Date(String(value));
    if (Number.isNaN(d.getTime())) return String(value);
    return `${formatDate(value)}, ${d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}`;
};

export default function PhotographyPaymentReceiptPage() {
    const { id } = useParams();
    const [data, setData] = useState<any>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchData = async () => {
            if (!id) {
                setIsLoading(false);
                return;
            }
            setIsLoading(true);
            setError(null);
            try {
                const response: any = await getPhotographyPaymentReceipt(id);
                if (response?.error || !response?.payment) throw new Error("Receipt not found");
                setData(response);
            } catch {
                setData(null);
                setError("We could not load this receipt. The link may have expired, or the payment is unavailable.");
            } finally {
                setIsLoading(false);
            }
        };
        fetchData();
    }, [id]);

    const payment = data?.payment || {};
    const companyConfig = data?.companyConfig || {};
    const booking = payment?.photographyBooking || {};
    const clientId = payment?.client;
    const client = clientId && typeof clientId === "object" ? clientId : {};

    const companyName = companyConfig?.company?.name || "Capturing Moments";
    const logo = companyConfig?.logo || FALLBACK_LOGO;

    const totalAmount = Number(booking?.totalAmount || 0);
    const pendingAmount = Number(booking?.pendingAmount || 0);
    const paidSoFar = Math.max(totalAmount - pendingAmount, 0);
    const fullyPaid = totalAmount > 0 && pendingAmount <= 0;

    const detailRows: Array<[string, string]> = [
        ["Booking number", String(booking?.bookingNumber || "-")],
        ["Client", String(client?.name || "-")],
        ["Payment mode", String(payment?.paymentStore?.title || "-")],
        ["Payment date", formatDate(payment?.paymentDate)],
        ["Receipt number", String(payment?.receiptNo || "-")],
    ];

    return (
        <div className="min-h-screen bg-secondary px-4 py-8 print:bg-white print:p-0">
            {/* Chrome that must not appear on paper. */}
            <style>{`@media print { .no-print { display: none !important; } .receipt-sheet { box-shadow: none !important; max-width: 100% !important; } body { background: #fff !important; } }`}</style>

            {isLoading ? (
                <div className="flex min-h-[60vh] items-center justify-center">
                    <LoadingIndicator />
                </div>
            ) : error ? (
                <div className="mx-auto max-w-lg rounded-xl border border-secondary bg-primary p-6 text-center shadow-sm">
                    <div className="text-sm font-semibold text-primary">Receipt unavailable</div>
                    <p className="mt-2 text-sm text-tertiary">{error}</p>
                </div>
            ) : (
                <div className="mx-auto w-full max-w-2xl">
                    <div className="receipt-sheet overflow-hidden rounded-2xl border border-secondary bg-primary shadow-lg">
                        {/* Header */}
                        <div className="bg-[#12284B] px-6 py-7 text-center">
                            <div className="inline-block rounded-xl bg-white px-4 py-3">
                                <img src={logo} alt={companyName} className="block h-auto w-[150px] max-w-full" />
                            </div>
                            <div className="mt-4 text-xs font-bold uppercase tracking-[0.16em] text-[#F2A93B]">Payment Receipt</div>
                        </div>

                        {/* Amount */}
                        <div className="border-b border-secondary px-6 py-7 text-center">
                            <div className="text-xs uppercase tracking-wide text-tertiary">Amount paid</div>
                            <div className="mt-1 text-3xl font-bold text-primary">{inr(payment?.amount)}</div>
                            <div className="mt-2 text-sm text-tertiary">{formatDateTime(payment?.paymentDate)}</div>
                            {payment?.receiptNo ? (
                                <div className="mt-3 text-xs font-medium text-tertiary">Receipt {payment.receiptNo}</div>
                            ) : null}
                        </div>

                        {/* Details */}
                        <div className="px-6 py-6">
                            <div className="text-sm font-semibold text-primary">Receipt details</div>
                            <dl className="mt-3 divide-y divide-secondary rounded-lg border border-secondary">
                                {detailRows.map(([label, value]) => (
                                    <div key={label} className="flex items-start justify-between gap-4 px-4 py-3">
                                        <dt className="text-sm text-tertiary">{label}</dt>
                                        <dd className="text-right text-sm font-semibold text-primary">{value}</dd>
                                    </div>
                                ))}
                                {payment?.remarks ? (
                                    <div className="flex items-start justify-between gap-4 px-4 py-3">
                                        <dt className="text-sm text-tertiary">Remarks</dt>
                                        <dd className="text-right text-sm text-primary">{String(payment.remarks)}</dd>
                                    </div>
                                ) : null}
                            </dl>

                            {totalAmount > 0 ? (
                                <>
                                    <div className="mt-6 text-sm font-semibold text-primary">Booking summary</div>
                                    <dl className="mt-3 divide-y divide-secondary rounded-lg border border-secondary">
                                        <div className="flex items-center justify-between px-4 py-3">
                                            <dt className="text-sm text-tertiary">Total amount</dt>
                                            <dd className="text-sm font-semibold text-primary">{inr(totalAmount)}</dd>
                                        </div>
                                        <div className="flex items-center justify-between px-4 py-3">
                                            <dt className="text-sm text-tertiary">Paid so far</dt>
                                            <dd className="text-sm font-semibold text-primary">{inr(paidSoFar)}</dd>
                                        </div>
                                        <div className="flex items-center justify-between px-4 py-3">
                                            <dt className="text-sm text-tertiary">Balance pending</dt>
                                            <dd className={`text-sm font-bold ${fullyPaid ? "text-success-primary" : "text-error-primary"}`}>
                                                {fullyPaid ? "Fully paid" : inr(pendingAmount)}
                                            </dd>
                                        </div>
                                    </dl>
                                </>
                            ) : null}
                        </div>

                        {/* Footer */}
                        <div className="border-t border-secondary bg-secondary px-6 py-5 text-center">
                            <div className="text-sm font-semibold text-primary">{companyName}</div>
                            {companyConfig?.address ? <div className="mt-1 text-xs text-tertiary">{companyConfig.address}</div> : null}
                            {companyConfig?.email ? (
                                <div className="mt-1 text-xs">
                                    <a href={`mailto:${companyConfig.email}`} className="font-medium text-brand-secondary hover:underline">
                                        {companyConfig.email}
                                    </a>
                                </div>
                            ) : null}
                            <div className="mt-3 text-[11px] text-tertiary">
                                This is a system generated receipt. Thank you for choosing {companyName}.
                            </div>
                        </div>
                    </div>

                    <div className="no-print mt-5 flex justify-center">
                        <button
                            type="button"
                            onClick={() => window.print()}
                            className="rounded-lg bg-brand-solid px-5 py-2 text-sm font-semibold text-white transition hover:bg-brand-solid_hover"
                        >
                            Print / Save PDF
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
