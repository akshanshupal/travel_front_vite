import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { DefaultLayout } from "@/layouts/DefaultLayout";
import { FloatingHeaderTable, TableCard } from "@/components/application/table/table";
import { Tabs } from "@/components/application/tabs/tabs";
import { Badge } from "@/components/base/badges/badges";
import { Button } from "@/components/base/buttons/button";
import { CloseButton } from "@/components/base/buttons/close-button";
import { Input } from "@/components/base/input/input";
import { Select } from "@/components/base/select/select";
import { Dialog, Modal, ModalOverlay } from "@/components/application/modals/modal";
import MailConfirmation from "@/components/application/mail-confirmation/mail-confirmation";
import { useStoreSnackbar } from "@/store/snackbar";
import { useAccess } from "@/hooks/use-access";
import { fetchWithToken } from "@/utils/fetchApi";
import { getPhotographyPaymentStore } from "@/utils/services/photographyPaymentStoreService";
import { getPhotographyCompanyInfo } from "@/utils/services/photographyCompanyInfoService";
import { getPhotographyBookingById, updatePhotographyBookingById } from "@/utils/services/photographyBookingService";
import { createPhotographyPayment, getPhotographyPayments } from "@/utils/services/photographyPaymentService";
import { getPhotographyCrew } from "@/utils/services/photographyCrewService";
import {
    assignPhotographyInventory,
    getPhotographyInventoryAssignments,
    getPhotographyInventoryItems,
    receiveAllPhotographyInventory,
} from "@/utils/services/photographyInventoryService";
import { CREW_ROLES, EQUIPMENT_ADDONS, employmentLabel, normalizeRoles, roleLabel } from "@/pages/photography/crew";
import { normalizeRequirements, type CrewRequirements } from "@/pages/photography/shared/templates";
import { formatDurationLabel, formatEventTimingFromStart } from "@/pages/photography/shared/duration";
import { WhatsappSendModal } from "@/pages/photography/shared/whatsapp-send";

const formatDate = (value: string) => {
    if (!value) return "-";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return value;
    return `${d.getDate().toString().padStart(2, "0")}-${d.toLocaleString("en-US", { month: "short" })}-${d.getFullYear()}`;
};

const formatDateTime = (value: string) => {
    if (!value) return "-";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return value;
    return `${formatDate(value)} ${d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true })}`;
};

const formatEventTiming = (event: any) => formatEventTimingFromStart(event);

const formatEventDuration = (event: any) => {
    const hours = Number(event?.durationHours || 0);
    const minutes = Number(event?.durationMinutes || 0);
    const label = formatDurationLabel(hours, minutes);
    if (label !== "-") return label;
    const duration = event?.duration;
    const unit = String(event?.durationType || "").trim();
    if (duration === undefined || duration === null || duration === "") return "-";
    return unit ? `${duration} ${unit}` : String(duration);
};

const formatEventDeliverable = (event: any) => {
    const deliverable = event?.deliverable ?? event?.deliverables;
    if (Array.isArray(deliverable)) {
        const values = deliverable
            .map((item) => String(item || "").trim())
            .filter(Boolean);
        return values.length ? values.join(", ") : "-";
    }
    const text = String(deliverable || "").trim();
    return text || "-";
};

const getUploadUrl = (response: any) => {
    const resolved = response?.data ?? response;
    if (typeof resolved === "string") return resolved;
    if (typeof resolved?.url === "string") return resolved.url;
    if (typeof resolved?.data === "string") return resolved.data;
    if (typeof resolved?.location === "string") return resolved.location;
    return "";
};

const asArray = (value: any) => (Array.isArray(value) ? value : []);

const inr = (value: number) =>
    `₹${Number(value || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

type AssignmentRow = {
    crew: string;
    role: string;
    callTime: string;
    notes: string;
};

type EditableEvent = {
    id: string;
    title: string;
    eventDate: string;
    timing: string;
    deliverables: string[];
    requirements: CrewRequirements;
    assignments: AssignmentRow[];
    headCrew: string;
    headCallTime: string;
    headNotes: string;
};

const toEditableEvents = (booking: any): EditableEvent[] =>
    asArray(booking?.event).map((event: any) => ({
        id: String(event?.id || ""),
        title: String(event?.title || ""),
        eventDate: String(event?.eventDate || ""),
        timing: String(event?.timing || ""),
        deliverables: asArray(event?.deliverables).map((entry: any) => String(entry || "")),
        requirements: normalizeRequirements(event?.requirements),
        assignments: asArray(event?.assignments).map((entry: any) => ({
            crew: String(entry?.crew?.id || entry?.crew || ""),
            role: String(entry?.role || ""),
            callTime: String(entry?.callTime || ""),
            notes: String(entry?.notes || ""),
        })),
        headCrew: String(event?.head?.crew?.id || event?.head?.crew || ""),
        headCallTime: String(event?.head?.callTime || ""),
        headNotes: String(event?.head?.notes || ""),
    }));

export default function PhotographyBookingViewPage() {
    const navigate = useNavigate();
    const params = useParams();
    const { showSnackbar } = useStoreSnackbar();
    const { can, isAdmin } = useAccess();
    const id = String(params.id || "");
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState("bookingDetails");
    const [booking, setBooking] = useState<any>(null);
    // Photography brand for outgoing messages — never the travel company brand.
    const [photographyInfo, setPhotographyInfo] = useState<any>(null);
    const [payments, setPayments] = useState<any[]>([]);
    const [paymentStores, setPaymentStores] = useState<any[]>([]);
    const [paymentModalOpen, setPaymentModalOpen] = useState(false);
    const [savingPayment, setSavingPayment] = useState(false);
    const [paymentForm, setPaymentForm] = useState<any>({
        paymentDate: new Date().toISOString().slice(0, 16),
        amount: "",
        paymentStore: "",
        remarks: "",
        paymentImg: "",
        // Client receipt by default; switch to service payout for expenses.
        paymentTo: "paymentToCompany",
    });
    const [paymentError, setPaymentError] = useState("");

    // Crew tab state
    const [crewMembers, setCrewMembers] = useState<any[]>([]);
    const [editableEvents, setEditableEvents] = useState<EditableEvent[]>([]);
    const [savingCrew, setSavingCrew] = useState(false);

    // Inventory tab state
    const [inventoryItems, setInventoryItems] = useState<any[]>([]);
    const [kitRows, setKitRows] = useState<any[]>([]);
    const [assignOpen, setAssignOpen] = useState(false);
    const [assignEvent, setAssignEvent] = useState<EditableEvent | null>(null);
    const [assignLines, setAssignLines] = useState<{ item: string; qty: string; notes: string }[]>([{ item: "", qty: "1", notes: "" }]);
    const [assignError, setAssignError] = useState("");
    const [assigning, setAssigning] = useState(false);
    const canManageInventory = isAdmin || can("photographyinventory", "edit") || can("photographyinventory", "add");

    // WhatsApp state
    const [whatsappOpen, setWhatsappOpen] = useState(false);
    const [whatsappPhone, setWhatsappPhone] = useState("");
    const [whatsappMessage, setWhatsappMessage] = useState("");
    const [whatsappHeader, setWhatsappHeader] = useState("Send WhatsApp");

    // Email state
    const [mailModalOpen, setMailModalOpen] = useState(false);
    const [mailFunction, setMailFunction] = useState("sendPhotographyBookingMail");
    const [mailSelectedId, setMailSelectedId] = useState("");

    const tabItems = [
        { id: "bookingDetails", label: "Booking Details" },
        { id: "payments", label: "Payments" },
        { id: "crew", label: "Crew & Requirements" },
        { id: "inventory", label: "Inventory" },
    ];

    const loadBooking = async () => {
        if (!id) return;
        try {
            const response: any = await getPhotographyBookingById(id);
            const data = response?.data ?? response;
            setBooking(data);
            setEditableEvents(toEditableEvents(data));
        } catch (error: any) {
            showSnackbar({
                title: "Error",
                description: error?.error?.message || error?.message || "Failed to load booking",
                color: "danger",
            });
        }
    };

    const loadPayments = async () => {
        if (!id) return;
        try {
            const response: any = await getPhotographyPayments({ photographyBooking: id, limit: "all" });
            const resolved = response?.data ?? response;
            const list = Array.isArray(resolved?.data) ? resolved.data : Array.isArray(resolved) ? resolved : [];
            setPayments(list);
        } catch {
            setPayments([]);
        }
    };

    const loadCrew = async () => {
        try {
            const response: any = await getPhotographyCrew({ limit: "all" });
            const resolved = response?.data ?? response;
            const list = Array.isArray(resolved?.data) ? resolved.data : Array.isArray(resolved) ? resolved : [];
            setCrewMembers(list);
        } catch {
            setCrewMembers([]);
        }
    };

    const loadKit = async () => {
        if (!id) return;
        try {
            const response: any = await getPhotographyInventoryAssignments({ booking: id, status: "all", limit: "all" });
            const resolved = response?.data ?? response;
            const list = Array.isArray(resolved?.data) ? resolved.data : Array.isArray(resolved) ? resolved : [];
            setKitRows(list);
        } catch {
            setKitRows([]);
        }
    };

    const loadPhotographyInfo = async () => {
        try {
            const response: any = await getPhotographyCompanyInfo();
            setPhotographyInfo(response?.data ?? response ?? null);
        } catch {
            setPhotographyInfo(null);
        }
    };

    useEffect(() => {
        const run = async () => {
            setLoading(true);
            try {
                await Promise.all([loadBooking(), loadPayments(), loadCrew(), loadKit(), loadPhotographyInfo()]);
                const paymentStoreResponse: any = await getPhotographyPaymentStore();
                const paymentStoreResolved: any = paymentStoreResponse?.data ?? paymentStoreResponse;
                setPaymentStores(Array.isArray(paymentStoreResolved?.data) ? paymentStoreResolved.data : Array.isArray(paymentStoreResolved) ? paymentStoreResolved : []);
            } finally {
                setLoading(false);
            }
        };
        run();
    }, [id]);

    const loadInventoryItems = async () => {
        try {
            const response: any = await getPhotographyInventoryItems({ limit: "all" });
            const resolved = response?.data ?? response;
            const list = Array.isArray(resolved?.data) ? resolved.data : Array.isArray(resolved) ? resolved : [];
            setInventoryItems(list);
        } catch {
            setInventoryItems([]);
        }
    };

    const openPaymentModal = () => {
        setPaymentError("");
        setPaymentForm({
            paymentDate: new Date().toISOString().slice(0, 16),
            amount: "",
            paymentStore: "",
            remarks: "",
            paymentImg: "",
        });
        setPaymentModalOpen(true);
    };

    const savePayment = async () => {
        if (!booking) return;
        const amount = Number(paymentForm.amount || 0);
        const pendingAmount = Number(booking?.pendingAmount || 0);
        if (!paymentForm.paymentDate) {
            setPaymentError("Payment date is required");
            return;
        }
        if (!amount || amount <= 0) {
            setPaymentError("Payment amount should be greater than 0");
            return;
        }
        // Only client receipts are capped by the outstanding balance; a service
        // payout (debit) is an expense and can exceed it.
        const isCredit = paymentForm.paymentTo !== "paymentForService";
        if (isCredit && amount > pendingAmount) {
            setPaymentError(`Payment amount cannot be greater than pending amount (₹${pendingAmount.toFixed(2)})`);
            return;
        }
        setSavingPayment(true);
        setPaymentError("");
        try {
            let paymentImg = paymentForm.paymentImg;
            if (paymentImg && paymentImg instanceof File) {
                const fd = new FormData();
                fd.append("fmFile", paymentImg, paymentImg.name);
                const uploaded = await fetchWithToken("/api/file/upload", fd as any, { method: "POST" });
                paymentImg = getUploadUrl(uploaded);
            }
            await createPhotographyPayment({
                photographyBooking: booking.id,
                amount,
                paymentDate: paymentForm.paymentDate,
                paymentStore: paymentForm.paymentStore || undefined,
                remarks: paymentForm.remarks || "",
                paymentImg,
                // Ledger direction: client receipt (Cr) or service payout (Dr).
                paymentTo: paymentForm.paymentTo || "paymentToCompany",
            });
            setPaymentModalOpen(false);
            await Promise.all([loadBooking(), loadPayments()]);
            showSnackbar({
                title: "Success",
                description: "Payment added successfully",
                color: "success",
            });
        } catch (error: any) {
            setPaymentError(error?.error?.message || error?.message || "Failed to add payment");
        } finally {
            setSavingPayment(false);
        }
    };

    // ---- Crew assignment helpers ----
    const crewById = useMemo(() => new Map(crewMembers.map((member) => [String(member.id), member])), [crewMembers]);

    /** Credits (client paid), debits (service payouts) and profit = Cr − Dr. */
    const paymentTotals = useMemo(() => {
        let credit = 0;
        let debit = 0;
        payments.forEach((payment) => {
            // Legacy rows predate paymentType and are treated as client credits.
            if (payment?.paymentType === "Dr") debit += Number(payment?.amount || 0);
            else credit += Number(payment?.amount || 0);
        });
        return { credit, debit, profit: credit - debit };
    }, [payments]);

    const assignedCrewIds = (event: EditableEvent) =>
        Array.from(new Set(event.assignments.map((assignment) => assignment.crew).filter(Boolean)));

    /** Head for an event: the explicit choice, or the sole crew member when there is only one. */
    const headFor = (event: EditableEvent) => {
        const ids = assignedCrewIds(event);
        if (event.headCrew && ids.includes(event.headCrew)) return event.headCrew;
        return ids.length === 1 ? ids[0] : "";
    };

    const updateAssignment = (eventIndex: number, assignmentIndex: number, patch: Partial<AssignmentRow>) => {
        setEditableEvents((prev) =>
            prev.map((event, i) =>
                i === eventIndex
                    ? { ...event, assignments: event.assignments.map((assignment, j) => (j === assignmentIndex ? { ...assignment, ...patch } : assignment)) }
                    : event,
            ),
        );
    };

    const addAssignment = (eventIndex: number, role: string) => {
        setEditableEvents((prev) =>
            prev.map((event, i) => (i === eventIndex ? { ...event, assignments: [...event.assignments, { crew: "", role, callTime: "", notes: "" }] } : event)),
        );
    };

    const removeAssignment = (eventIndex: number, assignmentIndex: number) => {
        setEditableEvents((prev) =>
            prev.map((event, i) => (i === eventIndex ? { ...event, assignments: event.assignments.filter((_, j) => j !== assignmentIndex) } : event)),
        );
    };

    // Clears the chosen crew member on a row (keeping the row), and also drops the event
    // head if it was that same person — a head cannot exist without being assigned.
    const clearAssignment = (eventIndex: number, assignmentIndex: number) => {
        setEditableEvents((prev) =>
            prev.map((event, i) => {
                if (i !== eventIndex) return event;
                const clearedId = event.assignments[assignmentIndex]?.crew || "";
                const assignments = event.assignments.map((assignment, j) =>
                    j === assignmentIndex ? { ...assignment, crew: "", callTime: "", notes: "" } : assignment,
                );
                const wasHead = Boolean(clearedId) && clearedId === event.headCrew;
                return {
                    ...event,
                    assignments,
                    headCrew: wasHead ? "" : event.headCrew,
                    headCallTime: wasHead ? "" : event.headCallTime,
                    headNotes: wasHead ? "" : event.headNotes,
                };
            }),
        );
    };

    const updateHead = (eventIndex: number, patch: Partial<Pick<EditableEvent, "headCrew" | "headCallTime" | "headNotes">>) => {
        setEditableEvents((prev) => prev.map((event, i) => (i === eventIndex ? { ...event, ...patch } : event)));
    };

    const assignedCount = (event: EditableEvent, role: string) => event.assignments.filter((assignment) => assignment.role === role).length;

    const crewOptionsFor = (role: string) =>
        crewMembers
            .filter((member) => normalizeRoles(member?.roles).includes(role))
            .map((member) => ({
                id: String(member.id),
                label: `${member.name || "Unnamed"} (${employmentLabel(member.employmentType)})`,
            }));

    const saveCrew = async () => {
        if (!booking) return;
        for (const [index, event] of editableEvents.entries()) {
            const names = event.assignments.filter((assignment) => !assignment.crew).length;
            if (names) {
                showSnackbar({
                    title: "Validation Error",
                    description: `Event "${event.title || index + 1}" has an assignment without a crew member selected.`,
                    color: "danger",
                });
                return;
            }
            if (event.headCrew && !event.assignments.some((assignment) => assignment.crew === event.headCrew)) {
                showSnackbar({
                    title: "Validation Error",
                    description: `Event "${event.title || index + 1}": the event head must also be in the assigned crew list.`,
                    color: "danger",
                });
                return;
            }
        }
        setSavingCrew(true);
        try {
            await updatePhotographyBookingById(booking.id, {
                event: editableEvents.map((event) => ({
                    id: event.id || undefined,
                    title: event.title,
                    eventDate: event.eventDate,
                    timing: event.timing,
                    deliverables: event.deliverables,
                    requirements: event.requirements,
                    assignments: event.assignments,
                    head: headFor(event)
                        ? { crew: headFor(event), callTime: event.headCallTime, notes: event.headNotes }
                        : null,
                })),
            });
            await Promise.all([loadBooking(), loadKit()]);
            showSnackbar({ title: "Success", description: "Crew assignments saved", color: "success" });
        } catch (error: any) {
            showSnackbar({
                title: "Error",
                description: error?.error?.message || error?.message || "Failed to save crew assignments",
                color: "danger",
            });
        } finally {
            setSavingCrew(false);
        }
    };

    // ---- Inventory tab helpers ----
    const kitForEvent = (eventId: string) => kitRows.filter((row) => String(row?.eventId || "") === String(eventId || ""));

    const openAssignModal = async (event: EditableEvent) => {
        setAssignEvent(event);
        setAssignLines([{ item: "", qty: "1", notes: "" }]);
        setAssignError("");
        setAssignOpen(true);
        await loadInventoryItems();
    };

    const submitAssign = async () => {
        if (!assignEvent || !booking) return;
        const items = assignLines
            .map((line) => ({ item: line.item, qty: Number(line.qty || 0), notes: line.notes }))
            .filter((line) => line.item && line.qty > 0);
        if (!items.length) {
            setAssignError("Select at least one item with quantity");
            return;
        }
        setAssigning(true);
        setAssignError("");
        try {
            await assignPhotographyInventory({ booking: booking.id, eventId: assignEvent.id, items });
            showSnackbar({ title: "Success", description: "Inventory handed to the event head", color: "success" });
            setAssignOpen(false);
            await loadKit();
        } catch (error: any) {
            setAssignError(error?.error?.message || error?.message || "Failed to assign inventory");
        } finally {
            setAssigning(false);
        }
    };

    const receiveAllForEvent = async (eventId: string) => {
        if (!booking) return;
        try {
            const response: any = await receiveAllPhotographyInventory({ booking: booking.id, eventId });
            const resolved = response?.data ?? response;
            showSnackbar({ title: "Success", description: `Received ${resolved?.received ?? "all"} item(s) back into stock`, color: "success" });
            await loadKit();
        } catch (error: any) {
            showSnackbar({ title: "Error", description: error?.error?.message || error?.message || "Failed to receive items", color: "danger" });
        }
    };

    // Photography brand — never the travel company brand.
    const photographyBrandName = String(photographyInfo?.name || "").trim() || "Capturing Moments";

    // ---- WhatsApp helpers ----
    const buildBookingWhatsappMessage = () => {
        if (!booking) return "";

        const totalAmount = Number(booking?.totalAmount || 0);
        const pendingAmount = Number(booking?.pendingAmount || 0);
        const paidAmount = Math.max(totalAmount - pendingAmount, 0);

        const eventLines = asArray(booking.event)
            .map((event: any, index: number) => {
                const date = formatDate(event?.eventDate);
                const timing = formatEventTiming(event);
                const duration = formatEventDuration(event);
                const requirements = normalizeRequirements(event?.requirements);
                const reqSummary = CREW_ROLES.filter((role) => Number(requirements[role]) > 0)
                    .map((role) => `${roleLabel(role)} x${requirements[role]}`)
                    .join(", ");
                const addonSummary = EQUIPMENT_ADDONS.filter((key) => Number(requirements[key]) > 0)
                    .map((key) => `${roleLabel(key)} x${requirements[key]}`)
                    .join(", ");
                return [
                    `${index + 1}. *${event?.title || "Event"}*`,
                    `🗓️ ${date !== "-" ? date : "TBD"}${timing && timing !== "-" ? ` • ⏰ ${timing}` : ""}${duration && duration !== "-" ? ` • ⌛ ${duration}` : ""}`,
                    `📦 Deliverables: ${formatEventDeliverable(event)}`,
                    reqSummary ? `👥 Crew: ${reqSummary}` : "",
                    addonSummary ? `🎒 Add-ons: ${addonSummary}` : "",
                ]
                    .filter(Boolean)
                    .join("\n");
            })
            .join("\n\n");

        const paymentBlock = [
            `💰 *Payment Summary*`,
            `Total Amount: ₹${totalAmount.toFixed(2)}`,
            `Paid: ₹${paidAmount.toFixed(2)}`,
            pendingAmount > 0 ? `Balance Due: ₹${pendingAmount.toFixed(2)}` : "✅ Fully Paid",
        ]
            .filter(Boolean)
            .join("\n");

        return [
            `📸 *Photography Booking Voucher*`,
            `Dear ${booking?.client?.name || "there"}, thank you for choosing us! Here are your confirmed booking details.`,
            `🧾 Booking No: ${booking?.bookingNumber || "N/A"}\n📅 Booked On: ${formatDate(booking?.createdAt)}`,
            booking?.client?.phone ? `📞 Contact: ${booking.client.phone}` : "",
            `\n*Your Events*\n${eventLines || "N/A"}`,
            paymentBlock,
            `We look forward to capturing your special moments. For any queries, feel free to reach out. 🙏`,
            `— ${photographyBrandName}`,
        ]
            .filter(Boolean)
            .join("\n\n");
    };

    const openClientWhatsapp = () => {
        if (!booking) return;
        setWhatsappHeader("Send WhatsApp to Client");
        setWhatsappPhone(String(booking?.client?.whatsappNumber || booking?.client?.phone || ""));
        const built = buildBookingWhatsappMessage();
        setWhatsappMessage(built || "⚠️ Could not build the booking message. Please check that this booking has events and client details.");
        setWhatsappOpen(true);
    };

    const openCrewWhatsapp = (crewId: string, eventTitle: string) => {
        const member = crewById.get(String(crewId));
        if (!member) return;
        const event = asArray(booking?.event).find((entry: any) => String(entry?.title) === String(eventTitle));
        const date = event ? formatDate(event.eventDate) : "";
        const timing = event ? formatEventTiming(event) : "";
        setWhatsappHeader("Send WhatsApp to Crew");
        setWhatsappPhone(String(member.whatsappNumber || member.phone || ""));
        setWhatsappMessage(
            [
                `📸 *Photography Assignment*`,
                `Event: ${eventTitle || "N/A"}`,
                date ? `🗓️ Date: ${date}` : "",
                timing ? `⏰ Timing: ${timing}` : "",
                `🧾 Booking: ${booking?.bookingNumber || "N/A"}`,
                `👤 Client: ${booking?.client?.name || "N/A"}`,
                `— ${photographyBrandName}`,
            ]
                .filter(Boolean)
                .join("\n"),
        );
        setWhatsappOpen(true);
    };

    const openReceiptMail = (paymentId: string) => {
        setMailFunction("sendPhotographyReceiptMail");
        setMailSelectedId(paymentId);
        setMailModalOpen(true);
    };

    if (!id) {
        return (
            <DefaultLayout>
                <div className="rounded-xl border border-error-solid bg-error-bg p-6 text-error-text">Invalid booking id</div>
            </DefaultLayout>
        );
    }

    return (
        <DefaultLayout>
            <TableCard.Root>
                <TableCard.Header
                    title="Photography Booking"
                    contentTrailing={
                        <div className="flex gap-2">
                            <Button color="secondary" onClick={() => navigate("/photography/booking")}>
                                Back
                            </Button>
                            {!loading && booking ? (
                                <>
                                    <Button color="secondary" onClick={openClientWhatsapp}>
                                        WhatsApp Client
                                    </Button>
                                    <Button
                                        color="secondary"
                                        onClick={() => {
                                            setMailFunction("sendPhotographyBookingMail");
                                            setMailSelectedId(id);
                                            setMailModalOpen(true);
                                        }}
                                    >
                                        Email Client
                                    </Button>
                                </>
                            ) : null}
                            {activeTab === "payments" ? (
                                <Button color="primary" onClick={openPaymentModal} isDisabled={loading || !booking || Number(booking?.pendingAmount || 0) <= 0}>
                                    Add Payment
                                </Button>
                            ) : null}
                            {activeTab === "crew" ? (
                                <Button color="primary" onClick={saveCrew} isDisabled={loading || !booking || savingCrew}>
                                    {savingCrew ? "Saving..." : "Save Assignments"}
                                </Button>
                            ) : null}
                        </div>
                    }
                />
                <div className="space-y-4 bg-primary px-4 py-5 md:px-6">
                    <Tabs selectedKey={activeTab} onSelectionChange={(key) => setActiveTab(String(key))}>
                        <Tabs.List type="underline" orientation="horizontal" items={tabItems}>
                            {(item) => (
                                <Tabs.Item id={item.id} label={item.label}>
                                    {item.label}
                                </Tabs.Item>
                            )}
                        </Tabs.List>
                        <Tabs.Panel id="bookingDetails" className="mt-4 space-y-4">
                            {loading ? (
                                <div className="text-sm text-tertiary">Loading booking...</div>
                            ) : !booking ? (
                                <div className="text-sm text-tertiary">Booking not found.</div>
                            ) : (
                                <>
                                    <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                                        <div className="rounded border border-secondary p-3">
                                            <div className="text-xs text-tertiary">Booking Number</div>
                                            <div className="text-sm font-semibold text-primary">{booking?.bookingNumber || "-"}</div>
                                        </div>
                                        <div className="rounded border border-secondary p-3">
                                            <div className="text-xs text-tertiary">Estimate Number</div>
                                            <div className="text-sm font-semibold text-primary">{booking?.estimate?.estimateNumber || "-"}</div>
                                        </div>
                                        <div className="rounded border border-secondary p-3">
                                            <div className="text-xs text-tertiary">Created At</div>
                                            <div className="text-sm font-semibold text-primary">{formatDateTime(booking?.createdAt)}</div>
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                                        <div className="rounded border border-secondary p-3">
                                            <div className="text-xs text-tertiary">Client</div>
                                            <div className="text-sm font-semibold text-primary">{booking?.client?.name || "-"}</div>
                                        </div>
                                        <div className="rounded border border-secondary p-3">
                                            <div className="text-xs text-tertiary">Agent</div>
                                            <div className="text-sm font-semibold text-primary">{booking?.agent?.name || "-"}</div>
                                        </div>
                                        <div className="rounded border border-secondary p-3">
                                            <div className="text-xs text-tertiary">Payment Status</div>
                                            <div className="text-sm font-semibold text-primary">{booking?.paymentStatus || "-"}</div>
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
                                        <div className="rounded border border-secondary p-3">
                                            <div className="text-xs text-tertiary">Amount</div>
                                            <div className="text-sm font-semibold text-primary">₹{Number(booking?.amount || 0).toFixed(2)}</div>
                                        </div>
                                        <div className="rounded border border-secondary p-3">
                                            <div className="text-xs text-tertiary">GST</div>
                                            <div className="text-sm font-semibold text-primary">₹{Number(booking?.gst || 0).toFixed(2)}</div>
                                        </div>
                                        <div className="rounded border border-secondary p-3">
                                            <div className="text-xs text-tertiary">Total Amount</div>
                                            <div className="text-sm font-semibold text-primary">₹{Number(booking?.totalAmount || 0).toFixed(2)}</div>
                                        </div>
                                        <div className="rounded border border-secondary p-3">
                                            <div className="text-xs text-tertiary">Token Amount</div>
                                            <div className="text-sm font-semibold text-primary">₹{Number(booking?.tokenAmount || 0).toFixed(2)}</div>
                                        </div>
                                    </div>
                                    <div className="rounded border border-secondary p-3">
                                        <div className="text-xs text-tertiary">Pending Amount</div>
                                        <div className="text-base font-semibold text-primary">₹{Number(booking?.pendingAmount || 0).toFixed(2)}</div>
                                    </div>
                                    <div className="rounded border border-secondary">
                                        <div className="border-b border-secondary bg-secondary/20 px-3 py-2 text-sm font-semibold text-primary">Events</div>
                                        <FloatingHeaderTable>
                                            <table className="w-full border-collapse text-left text-sm">
                                                <thead>
                                                    <tr className="border-b border-secondary">
                                                        <th className="sticky left-0 z-20 bg-secondary px-3 py-2 font-semibold text-primary shadow-[4px_0_8px_-6px_rgba(0,0,0,0.35)]">Title</th>
                                                        <th className="bg-secondary px-3 py-2 font-semibold text-primary">Event Date</th>
                                                        <th className="bg-secondary px-3 py-2 font-semibold text-primary">Timing</th>
                                                        <th className="bg-secondary px-3 py-2 font-semibold text-primary">Duration</th>
                                                        <th className="bg-secondary px-3 py-2 font-semibold text-primary">Deliverable</th>
                                                        <th className="bg-secondary px-3 py-2 font-semibold text-primary">Requirements</th>
                                                        <th className="bg-secondary px-3 py-2 font-semibold text-primary">Event Head</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {asArray(booking?.event).map((event: any, index: number) => (
                                                        <tr key={`${event?.id || event?.title || "event"}-${index}`} className="border-b border-secondary">
                                                            <td className="sticky left-0 z-10 bg-primary px-3 py-2 text-primary shadow-[4px_0_8px_-6px_rgba(0,0,0,0.35)]">{event?.title || "-"}</td>
                                                            <td className="px-3 py-2 text-primary">{formatDate(event?.eventDate)}</td>
                                                            <td className="px-3 py-2 text-primary">{formatEventTiming(event)}</td>
                                                            <td className="px-3 py-2 text-primary">{formatEventDuration(event)}</td>
                                                            <td className="px-3 py-2 text-primary">{formatEventDeliverable(event)}</td>
                                                            <td className="px-3 py-2 text-primary">
                                                                {(() => {
                                                                    const requirements = normalizeRequirements(event?.requirements);
                                                                    const crewPart = CREW_ROLES.filter((role) => Number(requirements[role]) > 0)
                                                                        .map((role) => `${roleLabel(role)}: ${requirements[role]}`)
                                                                        .join(", ");
                                                                    const addonPart = EQUIPMENT_ADDONS.filter((key) => Number(requirements[key]) > 0)
                                                                        .map((key) => `${roleLabel(key)}: ${requirements[key]}`)
                                                                        .join(", ");
                                                                    return [crewPart, addonPart ? `Add-ons — ${addonPart}` : ""].filter(Boolean).join(" · ") || "-";
                                                                })()}
                                                            </td>
                                                            <td className="px-3 py-2 text-primary">
                                                                {event?.head?.crew?.name ? (
                                                                    <Badge size="sm" color="brand">
                                                                        {event.head.crew.name}
                                                                        {event?.head?.callTime ? ` · ${event.head.callTime}` : ""}
                                                                    </Badge>
                                                                ) : (
                                                                    <span className="text-tertiary">Not assigned</span>
                                                                )}
                                                            </td>
                                                        </tr>
                                                    ))}
                                                    {asArray(booking?.event).length === 0 ? (
                                                        <tr>
                                                            <td colSpan={7} className="px-3 py-3 text-tertiary">
                                                                No events found.
                                                            </td>
                                                        </tr>
                                                    ) : null}
                                                </tbody>
                                            </table>
                                        </FloatingHeaderTable>
                                    </div>
                                </>
                            )}
                        </Tabs.Panel>
                        <Tabs.Panel id="payments" className="mt-4 space-y-4">
                            {loading ? (
                                <div className="text-sm text-tertiary">Loading payments...</div>
                            ) : (
                                <>
                                    {/* Ledger totals: credits in, debits out, profit = Cr − Dr. */}
                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                        <div className="rounded-lg border border-secondary bg-primary p-3">
                                            <div className="text-xs text-tertiary">Credits (client paid)</div>
                                            <div className="mt-0.5 text-lg font-semibold text-success-primary">{inr(paymentTotals.credit)}</div>
                                        </div>
                                        <div className="rounded-lg border border-secondary bg-primary p-3">
                                            <div className="text-xs text-tertiary">Debits (service paid)</div>
                                            <div className="mt-0.5 text-lg font-semibold text-error-primary">{inr(paymentTotals.debit)}</div>
                                        </div>
                                        <div className="rounded-lg border border-secondary bg-primary p-3">
                                            <div className="text-xs text-tertiary">Profit</div>
                                            <div className={`mt-0.5 text-lg font-semibold ${paymentTotals.profit < 0 ? "text-error-primary" : "text-primary"}`}>
                                                {inr(paymentTotals.profit)}
                                            </div>
                                        </div>
                                    </div>

                                    <FloatingHeaderTable className="rounded border border-secondary">
                                        <table className="w-full border-collapse text-left text-sm">
                                            <thead>
                                                <tr className="border-b border-secondary">
                                                    <th className="sticky left-0 z-20 bg-secondary px-3 py-2 font-semibold text-primary shadow-[4px_0_8px_-6px_rgba(0,0,0,0.35)]">Receipt</th>
                                                    <th className="bg-secondary px-3 py-2 font-semibold text-primary">Payment Date</th>
                                                    <th className="bg-secondary px-3 py-2 font-semibold text-primary">Type</th>
                                                    <th className="bg-secondary px-3 py-2 font-semibold text-primary">Amount</th>
                                                    <th className="bg-secondary px-3 py-2 font-semibold text-primary">Payment Mode</th>
                                                    <th className="bg-secondary px-3 py-2 font-semibold text-primary">Remarks</th>
                                                    <th className="sticky right-0 z-20 border-l border-secondary bg-secondary px-3 py-2 font-semibold text-primary shadow-[-4px_0_8px_-6px_rgba(0,0,0,0.35)]">Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {asArray(payments).map((payment: any) => {
                                                    // Legacy rows have no paymentType and are client credits.
                                                    const isDebit = payment?.paymentType === "Dr";
                                                    return (
                                                        <tr key={payment.id} className="border-b border-secondary">
                                                            <td className="sticky left-0 z-10 bg-primary px-3 py-2 text-primary shadow-[4px_0_8px_-6px_rgba(0,0,0,0.35)]">{payment?.receiptNo || "-"}</td>
                                                            <td className="px-3 py-2 text-primary">{formatDateTime(payment?.paymentDate)}</td>
                                                            <td className="px-3 py-2">
                                                                <Badge size="sm" color={isDebit ? "error" : "success"}>
                                                                    {isDebit ? "Dr · Service" : "Cr · Company"}
                                                                </Badge>
                                                            </td>
                                                            <td className={`px-3 py-2 font-medium ${isDebit ? "text-error-primary" : "text-primary"}`}>
                                                                {isDebit ? "−" : ""}₹{Number(payment?.amount || 0).toFixed(2)}
                                                            </td>
                                                            <td className="px-3 py-2 text-primary">{payment?.paymentStore?.title || "-"}</td>
                                                            <td className="px-3 py-2 text-primary">{payment?.remarks || "-"}</td>
                                                            <td className="sticky right-0 z-10 border-l border-secondary bg-primary px-3 py-2 text-primary shadow-[-4px_0_8px_-6px_rgba(0,0,0,0.35)]">
                                                                <div className="flex gap-1.5">
                                                                    <Button
                                                                        color="secondary"
                                                                        onClick={() => window.open(`/photography/payments-receipt/${payment?.id}`, "_blank")}
                                                                    >
                                                                        Receipt
                                                                    </Button>
                                                                    <Button color="secondary" onClick={() => openReceiptMail(String(payment?.id || ""))}>
                                                                        Mail
                                                                    </Button>
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    );
                                                })}
                                                {asArray(payments).length === 0 ? (
                                                    <tr>
                                                        <td colSpan={7} className="px-3 py-3 text-tertiary">
                                                            No payments found.
                                                        </td>
                                                    </tr>
                                                ) : null}
                                            </tbody>
                                        </table>
                                    </FloatingHeaderTable>
                                </>
                            )}
                        </Tabs.Panel>
                        <Tabs.Panel id="crew" className="mt-4 space-y-4">
                            {loading ? (
                                <div className="text-sm text-tertiary">Loading crew...</div>
                            ) : !editableEvents.length ? (
                                <div className="text-sm text-tertiary">No events on this booking. Add events to assign crew.</div>
                            ) : (
                                <div className="space-y-4">
                                    {editableEvents.map((event, eventIndex) => (
                                        <div key={`${event.title}-${eventIndex}`} className="space-y-3 rounded-lg border border-secondary p-3">
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <div>
                                                    <div className="text-sm font-semibold text-primary">{event.title || `Event ${eventIndex + 1}`}</div>
                                                    <div className="text-xs text-tertiary">
                                                        {formatDate(event.eventDate)} {event.timing ? `• ${formatEventTiming(event)}` : ""}
                                                    </div>
                                                </div>
                                                <div className="flex flex-wrap gap-1.5">
                                                    {CREW_ROLES.map((role) => {
                                                        const required = Number(event.requirements[role] || 0);
                                                        const assigned = assignedCount(event, role);
                                                        if (!required && !assigned) return null;
                                                        const underAssigned = assigned < required;
                                                        return (
                                                            <Badge key={role} size="sm" color={underAssigned ? "warning" : "success"}>
                                                                {roleLabel(role)} {assigned}/{required}
                                                            </Badge>
                                                        );
                                                    })}
                                                    {/* Equipment add-ons — quantity only, no operator assignment. */}
                                                    {EQUIPMENT_ADDONS.map((key) => {
                                                        const required = Number(event.requirements[key] || 0);
                                                        if (!required) return null;
                                                        return (
                                                            <Badge key={key} size="sm" color="purple">
                                                                {roleLabel(key)} x{required}
                                                            </Badge>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                            {event.assignments.map((assignment, assignmentIndex) => (
                                                <div key={assignmentIndex} className="grid grid-cols-1 items-center gap-3 rounded-md border border-secondary p-2 md:grid-cols-12">
                                                    <div className="md:col-span-6">
                                                        <Select
                                                            label="Crew Member"
                                                            selectedKey={assignment.crew || null}
                                                            onSelectionChange={(key) => updateAssignment(eventIndex, assignmentIndex, { crew: String(key) })}
                                                            items={crewOptionsFor(assignment.role)}
                                                        >
                                                            {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
                                                        </Select>
                                                    </div>
                                                    <div className="md:col-span-3">
                                                        <div className="space-y-1">
                                                            <div className="text-xs text-tertiary">Role</div>
                                                            <div className="flex items-center gap-1">
                                                                <Badge size="sm" color="brand">
                                                                    {roleLabel(assignment.role)}
                                                                </Badge>
                                                                {assignment.crew && assignment.crew === headFor(event) ? (
                                                                    <Badge size="sm" color="brand">
                                                                        Head
                                                                    </Badge>
                                                                ) : null}
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <div className="flex justify-end gap-1 md:col-span-3">
                                                        {assignment.crew ? (
                                                            <>
                                                                <Button
                                                                    color="secondary"
                                                                    size="sm"
                                                                    onClick={() => clearAssignment(eventIndex, assignmentIndex)}
                                                                >
                                                                    Clear
                                                                </Button>
                                                                <Button
                                                                    color="secondary"
                                                                    size="sm"
                                                                    onClick={() => openCrewWhatsapp(assignment.crew, event.title)}
                                                                >
                                                                    Notify
                                                                </Button>
                                                            </>
                                                        ) : null}
                                                        <CloseButton
                                                            size="sm"
                                                            onPress={() => removeAssignment(eventIndex, assignmentIndex)}
                                                            aria-label="Remove assignment"
                                                        />
                                                    </div>
                                                </div>
                                            ))}
                                            <div className="flex flex-wrap gap-2">
                                                {CREW_ROLES.map((role) => {
                                                    const required = Number(event.requirements[role] || 0);
                                                    const assigned = assignedCount(event, role);
                                                    const disabled = required > 0 && assigned >= required;
                                                    return (
                                                        <Button
                                                            key={role}
                                                            size="sm"
                                                            color="secondary"
                                                            isDisabled={disabled}
                                                            onClick={() => addAssignment(eventIndex, role)}
                                                        >
                                                            + {roleLabel(role)}
                                                        </Button>
                                                    );
                                                })}
                                            </div>
                                            {(() => {
                                                // Head is picked from the crew assigned above. When the
                                                // event has exactly one crew member, that person is the head.
                                                const assignedIds = assignedCrewIds(event);
                                                const headId = headFor(event);
                                                const isAutoHead = assignedIds.length === 1;
                                                return (
                                                    <div className="grid grid-cols-1 items-end gap-3 rounded-md border border-secondary bg-secondary/20 p-2 md:grid-cols-12">
                                                        <div className="md:col-span-5">
                                                            {isAutoHead ? (
                                                                <>
                                                                    <div className="text-sm font-medium text-secondary">Event Head</div>
                                                                    <div className="mt-2 text-sm font-semibold text-primary">
                                                                        {crewById.get(headId)?.name || "Assigned crew"}
                                                                    </div>
                                                                    <div className="mt-1 text-xs text-tertiary">
                                                                        Only one crew member on this event — they lead it and no head selection is needed.
                                                                    </div>
                                                                </>
                                                            ) : (
                                                                <>
                                                                    <Select
                                                                        label="Event Head *"
                                                                        isDisabled={!assignedIds.length}
                                                                        selectedKey={event.headCrew || null}
                                                                        onSelectionChange={(key) => updateHead(eventIndex, { headCrew: String(key) })}
                                                                        items={event.assignments
                                                                            .filter((assignment) => assignment.crew)
                                                                            .map((assignment) => ({
                                                                                id: assignment.crew,
                                                                                label: `${crewById.get(assignment.crew)?.name || "Unnamed"} (${roleLabel(assignment.role)})`,
                                                                            }))}
                                                                    >
                                                                        {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
                                                                    </Select>
                                                                    <div className="mt-1 text-xs text-tertiary">
                                                                        {assignedIds.length
                                                                            ? "Pick the lead from the assigned crew above. Leads the event and carries its inventory kit."
                                                                            : "Select a crew member above first, then choose the event head."}
                                                                    </div>
                                                                </>
                                                            )}
                                                        </div>
                                                        {headId ? (
                                                            <>
                                                                <div className="md:col-span-3">
                                                                    <Input
                                                                        label="Head Call Time"
                                                                        value={event.headCallTime}
                                                                        onChange={(value) => updateHead(eventIndex, { headCallTime: String(value) })}
                                                                        placeholder="e.g. 08:30"
                                                                    />
                                                                </div>
                                                                <div className="md:col-span-4">
                                                                    <Input
                                                                        label="Head Notes"
                                                                        value={event.headNotes}
                                                                        onChange={(value) => updateHead(eventIndex, { headNotes: String(value) })}
                                                                    />
                                                                </div>
                                                            </>
                                                        ) : (
                                                            <div className="pb-2 text-xs text-tertiary md:col-span-7">
                                                                {assignedIds.length > 1
                                                                    ? "Select an event head to set the head call time and notes."
                                                                    : ""}
                                                            </div>
                                                        )}
                                                    </div>
                                                );
                                            })()}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </Tabs.Panel>
                        <Tabs.Panel id="inventory" className="mt-4 space-y-4">
                            {loading ? (
                                <div className="text-sm text-tertiary">Loading inventory...</div>
                            ) : !asArray(booking?.event).length ? (
                                <div className="text-sm text-tertiary">No events on this booking. Inventory is handed out per event to its head.</div>
                            ) : (
                                <div className="space-y-4">
                                    {!canManageInventory ? (
                                        <div className="rounded border border-warning-solid bg-warning-bg px-3 py-2 text-xs text-warning-text">
                                            Only managers and admins can hand out or receive inventory. You can view the kit below.
                                        </div>
                                    ) : null}
                                    {editableEvents.map((event, index) => {
                                        const eventKit = kitForEvent(event.id);
                                        const openKit = eventKit.filter((row) => row?.status === "assigned");
                                        return (
                                            <div key={event.id || index} className="space-y-3 rounded-lg border border-secondary p-3">
                                                <div className="flex flex-wrap items-center justify-between gap-2">
                                                    <div>
                                                        <div className="text-sm font-semibold text-primary">
                                                            {event.title || `Event ${index + 1}`}
                                                            {eventKit.length ? <span className="ml-2 text-xs font-normal text-tertiary">{eventKit.length} item row(s)</span> : null}
                                                        </div>
                                                        <div className="text-xs text-tertiary">
                                                            Head: {event.headCrew ? crewById.get(event.headCrew)?.name || "Assigned" : "Not assigned"} · {formatDate(event.eventDate)}
                                                        </div>
                                                    </div>
                                                    <div className="flex flex-wrap gap-2">
                                                        {canManageInventory && event.headCrew ? (
                                                            <Button size="sm" color="primary" onClick={() => openAssignModal(event)}>
                                                                Hand Out Items
                                                            </Button>
                                                        ) : null}
                                                        {canManageInventory && openKit.length ? (
                                                            <Button size="sm" color="secondary" onClick={() => receiveAllForEvent(event.id)}>
                                                                Receive All ({openKit.length})
                                                            </Button>
                                                        ) : null}
                                                    </div>
                                                </div>
                                                {!event.headCrew ? (
                                                    <div className="rounded border border-secondary bg-secondary/30 px-3 py-2 text-xs text-tertiary">
                                                        Assign an event head in the Crew tab first — inventory is handed to the head.
                                                    </div>
                                                ) : null}
                                                {eventKit.length ? (
                                                    <FloatingHeaderTable className="rounded border border-secondary">
                                                        <table className="w-full border-collapse text-left text-sm">
                                                            <thead>
                                                                <tr className="border-b border-secondary">
                                                                    <th className="bg-secondary px-3 py-2 font-semibold text-primary">Item</th>
                                                                    <th className="bg-secondary px-3 py-2 font-semibold text-primary">Handed</th>
                                                                    <th className="bg-secondary px-3 py-2 font-semibold text-primary">Received</th>
                                                                    <th className="bg-secondary px-3 py-2 font-semibold text-primary">Status</th>
                                                                    <th className="bg-secondary px-3 py-2 font-semibold text-primary">Notes</th>
                                                                </tr>
                                                            </thead>
                                                            <tbody>
                                                                {eventKit.map((row: any) => (
                                                                    <tr key={row.id} className="border-b border-secondary">
                                                                        <td className="px-3 py-2 text-primary">{row?.item?.name || "-"}</td>
                                                                        <td className="px-3 py-2 text-primary">{row?.assignedQty ?? 0}</td>
                                                                        <td className="px-3 py-2 text-primary">{row?.returnedQty ?? 0}</td>

                                                                        <td className="px-3 py-2">
                                                                            <Badge size="sm" color={row?.status === "assigned" ? "warning" : row?.status === "returned" ? "success" : "error"}>
                                                                                {row?.status === "assigned" ? "Out" : row?.status === "returned" ? "Returned" : row?.status}
                                                                            </Badge>
                                                                        </td>
                                                                        <td className="px-3 py-2 text-tertiary">{row?.notes || row?.conditionNotes || "-"}</td>
                                                                    </tr>
                                                                ))}
                                                            </tbody>
                                                        </table>
                                                    </FloatingHeaderTable>
                                                ) : (
                                                    <div className="px-1 text-xs text-tertiary">No inventory handed out for this event yet.</div>
                                                )}
                                            </div>
                                        );
                                    })}
                                    <div className="text-xs text-tertiary">Full receive / repair history lives in Photography → Inventory → Assignments & Receipt.</div>
                                </div>
                            )}
                        </Tabs.Panel>
                    </Tabs>
                </div>
            </TableCard.Root>

            <ModalOverlay isOpen={paymentModalOpen} onOpenChange={setPaymentModalOpen} isDismissable>
                <Modal className="w-full max-w-xl rounded-xl bg-primary p-0 shadow-xl ring-1 ring-secondary">
                    <Dialog>
                        {({ close }) => (
                            <div className="space-y-4 p-4">
                                <div>
                                    <h3 className="text-base font-semibold">Add Payment</h3>
                                    <p className="mt-0.5 text-xs text-tertiary">
                                        Received from the client (Cr) or paid out for services (Dr). Profit is credits minus debits.
                                    </p>
                                </div>
                                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                                    <Select
                                        label="Payment For *"
                                        selectedKey={paymentForm.paymentTo}
                                        onSelectionChange={(key) => setPaymentForm((prev: any) => ({ ...prev, paymentTo: String(key) }))}
                                        items={[
                                            { id: "paymentToCompany", label: "To Company (client payment · Cr)" },
                                            { id: "paymentForService", label: "For Service (payout · Dr)" },
                                        ]}
                                    >
                                        {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
                                    </Select>
                                    <Input
                                        label="Payment Date *"
                                        type="datetime-local"
                                        value={paymentForm.paymentDate}
                                        onChange={(value) => setPaymentForm((prev: any) => ({ ...prev, paymentDate: value }))}
                                    />
                                    <Input
                                        label={
                                            paymentForm.paymentTo === "paymentForService"
                                                ? "Amount * (service payout)"
                                                : `Amount * (Pending ₹${Number(booking?.pendingAmount || 0).toFixed(2)})`
                                        }
                                        type="number"
                                        value={String(paymentForm.amount || "")}
                                        onChange={(value) => setPaymentForm((prev: any) => ({ ...prev, amount: value }))}
                                    />
                                    <Select
                                        label="Payment Mode"
                                        selectedKey={paymentForm.paymentStore}
                                        onSelectionChange={(key) => setPaymentForm((prev: any) => ({ ...prev, paymentStore: String(key) }))}
                                        items={paymentStores.map((item: any) => ({ id: String(item.id || item._id), label: String(item.title || "") }))}
                                    >
                                        {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
                                    </Select>
                                    <Input
                                        label="Payment Image"
                                        type="file"
                                        onChange={(value) => setPaymentForm((prev: any) => ({ ...prev, paymentImg: value as any }))}
                                    />
                                </div>
                                <Input
                                    label="Remarks"
                                    value={paymentForm.remarks}
                                    onChange={(value) => setPaymentForm((prev: any) => ({ ...prev, remarks: value }))}
                                />
                                {paymentError ? <div className="text-sm text-error">{paymentError}</div> : null}
                                <div className="flex justify-end gap-2">
                                    <Button color="secondary" onClick={close}>
                                        Cancel
                                    </Button>
                                    <Button color="primary" onClick={savePayment} isDisabled={savingPayment}>
                                        {savingPayment ? "Saving..." : "Save Payment"}
                                    </Button>
                                </div>
                            </div>
                        )}
                    </Dialog>
                </Modal>
            </ModalOverlay>

            {whatsappOpen ? (
                <WhatsappSendModal
                    key={`${whatsappHeader}-${whatsappPhone}`}
                    isOpen={whatsappOpen}
                    onClose={() => setWhatsappOpen(false)}
                    phone={whatsappPhone}
                    message={whatsappMessage}
                    header={whatsappHeader}
                />
            ) : null}

            <ModalOverlay isOpen={mailModalOpen} onOpenChange={setMailModalOpen}>
                {() => (
                    <Modal className="max-w-4xl">
                        <Dialog>
                            <div className="relative w-full rounded-xl border border-secondary bg-primary p-6 shadow-lg">
                                <CloseButton onPress={() => setMailModalOpen(false)} className="absolute right-4 top-4" size="sm" />
                                <MailConfirmation
                                    selectedId={mailSelectedId || id}
                                    email={String(booking?.client?.email || "")}
                                    header="Send Photography Mail"
                                    modalClose={() => setMailModalOpen(false)}
                                    sendMailFnName={mailFunction}
                                    showPreview={true}
                                />
                            </div>
                        </Dialog>
                    </Modal>
                )}
            </ModalOverlay>

            <ModalOverlay isOpen={assignOpen} onOpenChange={setAssignOpen} isDismissable>
                <Modal className="w-full max-w-2xl rounded-xl bg-primary p-0 shadow-xl ring-1 ring-secondary">
                    <Dialog>
                        {({ close }) => (
                            <div className="space-y-4 p-4">
                                <h3 className="text-base font-semibold">
                                    Hand Out Inventory — {assignEvent?.title || "Event"}
                                </h3>
                                <div className="rounded border border-secondary bg-secondary/30 px-3 py-2 text-xs text-tertiary">
                                    Items go to the event head: {assignEvent?.headCrew ? crewById.get(assignEvent.headCrew)?.name || "-" : "-"}.
                                    {inventoryItems.length ? " Stock shown is what is currently free." : " Loading stock..."}
                                </div>
                                {assignLines.map((line, index) => {
                                    const item = inventoryItems.find((entry: any) => String(entry?.id) === String(line.item));
                                    const available = Number(item?.availableQty ?? 0);
                                    const over = line.item && Number(line.qty || 0) > available;
                                    return (
                                        <div key={index} className="grid grid-cols-1 items-end gap-3 md:grid-cols-12">
                                            <div className="md:col-span-6">
                                                <Select
                                                    label={index === 0 ? "Item *" : "Item"}
                                                    selectedKey={line.item || null}
                                                    onSelectionChange={(key) =>
                                                        setAssignLines((prev) => prev.map((entry, i) => (i === index ? { ...entry, item: String(key) } : entry)))
                                                    }
                                                    items={inventoryItems.map((entry: any) => ({
                                                        id: String(entry?.id),
                                                        label: `${entry?.name || "Item"} (${entry?.availableQty ?? 0}/${entry?.totalQty ?? 0} free)`,
                                                    }))}
                                                >
                                                    {(entry) => <Select.Item id={entry.id}>{entry.label}</Select.Item>}
                                                </Select>
                                            </div>
                                            <div className="md:col-span-2">
                                                <Input
                                                    label="Qty *"
                                                    type="number"
                                                    value={line.qty}
                                                    onChange={(value) => setAssignLines((prev) => prev.map((entry, i) => (i === index ? { ...entry, qty: String(value) } : entry)))}
                                                    isInvalid={Boolean(over)}
                                                    hint={over ? `Only ${available} free` : undefined}
                                                />
                                            </div>
                                            <div className="md:col-span-3">
                                                <Input
                                                    label="Notes"
                                                    value={line.notes}
                                                    onChange={(value) => setAssignLines((prev) => prev.map((entry, i) => (i === index ? { ...entry, notes: String(value) } : entry)))}
                                                />
                                            </div>
                                            <div className="flex justify-end md:col-span-1">
                                                {assignLines.length > 1 ? (
                                                    <CloseButton
                                                        size="sm"
                                                        onPress={() => setAssignLines((prev) => prev.filter((_, i) => i !== index))}
                                                        aria-label="Remove line"
                                                    />
                                                ) : null}
                                            </div>
                                        </div>
                                    );
                                })}
                                <Button
                                    size="sm"
                                    color="secondary"
                                    onClick={() => setAssignLines((prev) => [...prev, { item: "", qty: "1", notes: "" }])}
                                >
                                    + Add Another Item
                                </Button>
                                {assignError ? <div className="text-sm text-error">{assignError}</div> : null}
                                <div className="flex justify-end gap-2">
                                    <Button color="secondary" onClick={close}>
                                        Cancel
                                    </Button>
                                    <Button color="primary" onClick={submitAssign} isDisabled={assigning}>
                                        {assigning ? "Handing out..." : "Hand Out to Head"}
                                    </Button>
                                </div>
                            </div>
                        )}
                    </Dialog>
                </Modal>
            </ModalOverlay>
        </DefaultLayout>
    );
}
