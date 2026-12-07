import { Fragment, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { DefaultLayout } from "@/layouts/DefaultLayout";
import { TableCard } from "@/components/application/table/table";
import { Input } from "@/components/base/input/input";
import { Select } from "@/components/base/select/select";
import { Button } from "@/components/base/buttons/button";
import { CloseButton } from "@/components/base/buttons/close-button";
import { Dialog, Modal, ModalOverlay } from "@/components/application/modals/modal";
import { useStoreSnackbar } from "@/store/snackbar";
import { useStoreLogin } from "@/store/login";
import {
    createPhotographyEstimate,
    updatePhotographyEstimateById,
    getPhotographyEstimateById,
} from "@/utils/services/photographyEstimateService";
import { getPhotographyClients } from "@/utils/services/photographyClientService";
import { getUser } from "@/utils/services/userService";
import { getPhotographyDeliverables } from "@/utils/services/photographyDeliverableService";
import { getPhotographyCompanyInfo } from "@/utils/services/photographyCompanyInfoService";
import { loadPhotographyTemplates, normalizeRequirements, type CrewRequirements } from "@/pages/photography/shared/templates";
import { DeliverablesDnd, type DeliverableCollectionItem } from "@/pages/photography/shared/deliverables-dnd";
import { Toggle } from "@/components/base/toggle/toggle";
import { CrewRequirementsEditor } from "@/pages/photography/shared/crew-requirements";
import { WhatsappSendModal } from "@/pages/photography/shared/whatsapp-send";
import { formatDurationLabel, formatEventTimingFromStart } from "@/pages/photography/shared/duration";
import { buildPhotographyEstimatePdf } from "@/pages/photography/estimate/pdf";
import MailConfirmation from "@/components/application/mail-confirmation/mail-confirmation";
import { FaCheck, FaEnvelope, FaFilePdf, FaWhatsapp } from "react-icons/fa6";

export type EstimateItem = {
    mainEventName: string;
    eventDate: string;
    startTime: string;
    durationHours: number;
    durationMinutes: number;
    address: string;
    location: string;
    deliverables: string[];
    requirements: CrewRequirements;
    packageCost: number;
};

type Client = { id: string; name: string; phone: string; address: string; email?: string; whatsappNumber?: string };
type AgentUser = { id: string; name: string; email?: string };

const STEPS = ["Basic Details", "Crew", "Deliverables", "Pricing", "Preview"];

const emptyItem = (): EstimateItem => ({
    mainEventName: "",
    eventDate: "",
    startTime: "",
    durationHours: 0,
    durationMinutes: 0,
    address: "",
    location: "",
    deliverables: [],
    requirements: normalizeRequirements(undefined),
    packageCost: 0,
});

const toDateInputValue = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
};

const formatDate = (value?: string) => {
    if (!value) return "-";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return value;
    return `${d.getDate().toString().padStart(2, "0")}-${d.toLocaleString("en-US", { month: "short" })}-${d.getFullYear()}`;
};

const inr = (value: number) => `₹${Number(value || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

type Props = {
    mode: "create" | "edit";
    estimateId?: string;
};

export const EstimateWizard = ({ mode, estimateId }: Props) => {
    const navigate = useNavigate();
    const { user } = useStoreLogin();
    const { showSnackbar } = useStoreSnackbar();

    const [loading, setLoading] = useState(mode === "edit");
    const [saving, setSaving] = useState(false);
    const [step, setStep] = useState(0);
    const [maxVisited, setMaxVisited] = useState(0);

    const [clients, setClients] = useState<Client[]>([]);
    const [agents, setAgents] = useState<AgentUser[]>([]);
    const [collection, setCollection] = useState<DeliverableCollectionItem[]>([]);
    const [templates, setTemplates] = useState(loadPhotographyTemplates());

    const [selectedClient, setSelectedClient] = useState("");
    const [selectedAgent, setSelectedAgent] = useState((user as any)?.type === "AGENT" ? String((user as any)?.id || "") : "");
    const [estimateDate, setEstimateDate] = useState(toDateInputValue(new Date()));
    const [validUntil, setValidUntil] = useState("");
    const [gstPercent, setGstPercent] = useState("0");
    const [showBreakup, setShowBreakup] = useState(true);
    // Photography brand for outgoing messages — never the travel company brand.
    const [photographyInfo, setPhotographyInfo] = useState<any>(null);
    const [items, setItems] = useState<EstimateItem[]>([]);

    const [savedId, setSavedId] = useState(mode === "edit" ? estimateId || "" : "");

    const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
    const [selectedTemplate, setSelectedTemplate] = useState("");
    const [templateEventDate, setTemplateEventDate] = useState("");

    const [whatsappOpen, setWhatsappOpen] = useState(false);
    const [whatsappPhone, setWhatsappPhone] = useState("");
    const [whatsappMessage, setWhatsappMessage] = useState("");
    const [mailModalOpen, setMailModalOpen] = useState(false);

    const client = useMemo(() => clients.find((item) => item.id === selectedClient), [clients, selectedClient]);
    const gstPercentValue = useMemo(() => {
        const parsed = Number(gstPercent || 0);
        return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
    }, [gstPercent]);
    const baseAmount = useMemo(() => items.reduce((sum, item) => sum + Number(item.packageCost || 0), 0), [items]);
    // GST is entered as a percentage; the payable amount is derived and rounded to 2dp.
    const gstAmount = useMemo(() => Math.round(baseAmount * gstPercentValue) / 100, [baseAmount, gstPercentValue]);
    const grandTotal = baseAmount + gstAmount;

    useEffect(() => {
        const run = async () => {
            try {
                const [clientsRes, agentsRes, collectionRes, templatesLoaded, photographyRes] = await Promise.all([
                    getPhotographyClients({ limit: "all" }),
                    getUser({ limit: "all", type: "AGENT", select: "name,email,type" }),
                    getPhotographyDeliverables({ limit: "all" }),
                    Promise.resolve(loadPhotographyTemplates()),
                    getPhotographyCompanyInfo().catch(() => null),
                ]);
                setPhotographyInfo((photographyRes as any)?.data ?? photographyRes ?? null);
                const clientsResolved = clientsRes?.data ?? clientsRes;
                setClients(Array.isArray(clientsResolved?.data) ? clientsResolved.data : Array.isArray(clientsResolved) ? clientsResolved : []);
                const agentsResolved = agentsRes?.data ?? agentsRes;
                setAgents(
                    (Array.isArray(agentsResolved?.data) ? agentsResolved.data : Array.isArray(agentsResolved) ? agentsResolved : [])
                        .map((item: any) => ({ id: String(item?.id || item?._id || ""), name: String(item?.name || ""), email: String(item?.email || "") }))
                        .filter((item: AgentUser) => item.id),
                );
                const collectionResolved = collectionRes?.data ?? collectionRes;
                const list = Array.isArray(collectionResolved?.data) ? collectionResolved.data : Array.isArray(collectionResolved) ? collectionResolved : [];
                setCollection(list.map((item: any) => ({ id: String(item.id), title: String(item.title || "") })));
                setTemplates(templatesLoaded);
            } catch {
                showSnackbar({ title: "Error", description: "Failed to load form data", color: "danger" });
            }
        };
        run();
    }, [showSnackbar]);

    useEffect(() => {
        if (mode !== "edit" || !estimateId) return;
        const run = async () => {
            setLoading(true);
            try {
                const response: any = await getPhotographyEstimateById(estimateId);
                const estimate = response?.data ?? response;
                setSelectedClient(String(estimate?.client?.id || estimate?.client || ""));
                setSelectedAgent(String(estimate?.agent?.id || estimate?.agent || ""));
                setEstimateDate(String(estimate?.estimateDate || "").slice(0, 10));
                setValidUntil(String(estimate?.validUntil || "").slice(0, 10));
                const loadedItems = (estimate?.items || []).map((item: any) => ({
                    mainEventName: String(item?.mainEventName || ""),
                    eventDate: String(item?.eventDate || "").slice(0, 10),
                    startTime: String(item?.startTime || (/^\d{2}:\d{2}$/.test(String(item?.timing || "")) ? item.timing : "")).slice(0, 5),
                    durationHours: Number(item?.durationHours || 0),
                    durationMinutes: Number(item?.durationMinutes || 0),
                    address: String(item?.address || ""),
                    location: String(item?.location || ""),
                    deliverables: Array.isArray(item?.deliverables) ? item.deliverables.map((entry: any) => String(entry || "")).filter(Boolean) : [],
                    requirements: normalizeRequirements(item?.requirements),
                    packageCost: Number(item?.packageCost || 0),
                }));
                setItems(loadedItems);
                // The API stores the GST *amount*; recover the percentage for display.
                const storedGst = Number(estimate?.gst || 0);
                const loadedBase = loadedItems.reduce((sum: number, item: any) => sum + Number(item.packageCost || 0), 0);
                setGstPercent(loadedBase > 0 ? String(Math.round((storedGst / loadedBase) * 100 * 100) / 100) : "0");
                setShowBreakup(estimate?.showBreakup !== false);
            } catch {
                showSnackbar({ title: "Error", description: "Failed to load estimate", color: "danger" });
            } finally {
                setLoading(false);
            }
        };
        run();
    }, [mode, estimateId, showSnackbar]);

    useEffect(() => {
        if ((user as any)?.type === "AGENT") setSelectedAgent(String((user as any)?.id || ""));
    }, [user]);

    const updateItem = (index: number, patch: Partial<EstimateItem>) => {
        setItems((prev) => prev.map((item, i) => (i === index ? { ...item, ...patch } : item)));
    };

    const addItem = () => setItems((prev) => [...prev, emptyItem()]);

    const removeItem = (index: number) => setItems((prev) => prev.filter((_, i) => i !== index));

    const goTo = (next: number) => {
        if (next > step && !validateStep(step)) return;
        setStep(next);
        setMaxVisited((prev) => Math.max(prev, next));
    };

    const validateStep = (target: number): boolean => {
        if (target === 0) {
            if (!selectedClient) {
                showSnackbar({ title: "Validation Error", description: "Please select client", color: "danger" });
                return false;
            }
            if (!selectedAgent) {
                showSnackbar({ title: "Validation Error", description: "Please select agent", color: "danger" });
                return false;
            }
            if (!estimateDate) {
                showSnackbar({ title: "Validation Error", description: "Estimate date is required", color: "danger" });
                return false;
            }
            if (!items.length) {
                showSnackbar({ title: "Validation Error", description: "Please add at least one event", color: "danger" });
                return false;
            }
            const missing = items.findIndex((item) => !item.mainEventName.trim() || !item.eventDate);
            if (missing >= 0) {
                showSnackbar({
                    title: "Validation Error",
                    description: `Event #${missing + 1} needs a name and event date`,
                    color: "danger",
                });
                return false;
            }
        }
        return true;
    };

    const applyTemplate = () => {
        const template = templates.find((item) => item.id === selectedTemplate);
        if (!template) {
            showSnackbar({ title: "Validation Error", description: "Please select template", color: "danger" });
            return;
        }
        if (!templateEventDate) {
            showSnackbar({ title: "Validation Error", description: "Please select event date", color: "danger" });
            return;
        }
        setItems((prev) => [
            ...prev,
            {
                ...emptyItem(),
                mainEventName: template.mainEventName,
                eventDate: templateEventDate,
                deliverables: Array.isArray(template.deliverables) ? [...template.deliverables] : [],
                requirements: normalizeRequirements(template.defaultRequirements),
                packageCost: template.packageCost,
            },
        ]);
        setSelectedTemplate("");
        setTemplateEventDate("");
        setIsTemplateModalOpen(false);
    };

    const buildPayloadItems = () =>
        items.map((item) => ({
            ...item,
            timing: item.startTime,
        }));

    const saveEstimate = async (): Promise<string | null> => {
        if (savedId && mode === "edit") {
            return await persistUpdate();
        }
        if (savedId) return savedId;
        if (!validateStep(0)) return null;
        setSaving(true);
        try {
            const response: any = await createPhotographyEstimate({
                client: selectedClient,
                agent: selectedAgent,
                estimateDate,
                validUntil,
                gst: gstAmount,
                grandTotal,
                showBreakup,
                items: buildPayloadItems(),
            });
            const created = response?.data ?? response;
            const newId = String(created?.id || "");
            setSavedId(newId);
            showSnackbar({ title: "Success", description: "Estimate created successfully", color: "success" });
            return newId;
        } catch (error: any) {
            showSnackbar({
                title: "Error",
                description: error?.error?.message || error?.message || "Failed to create estimate",
                color: "danger",
            });
            return null;
        } finally {
            setSaving(false);
        }
    };

    const persistUpdate = async (): Promise<string | null> => {
        if (!estimateId) return null;
        setSaving(true);
        try {
            await updatePhotographyEstimateById(estimateId, {
                client: selectedClient,
                agent: selectedAgent,
                estimateDate,
                validUntil,
                gst: gstAmount,
                grandTotal,
                showBreakup,
                items: buildPayloadItems(),
            });
            showSnackbar({ title: "Success", description: "Estimate updated", color: "success" });
            return estimateId;
        } catch (error: any) {
            showSnackbar({
                title: "Error",
                description: error?.error?.message || error?.message || "Failed to update estimate",
                color: "danger",
            });
            return null;
        } finally {
            setSaving(false);
        }
    };

    const saveAndExit = async () => {
        const id = await saveEstimate();
        if (id) navigate("/photography/estimate");
    };

    // Photography brand — never the travel company brand.
    const photographyBrandName = String(photographyInfo?.name || "").trim() || "Capturing Moments";

    const buildWhatsappMessage = () => {
        const eventLines = items
            .map((item, index) => {
                const duration = formatDurationLabel(item.durationHours, item.durationMinutes);
                const reqSummary = (Object.keys(item.requirements) as (keyof CrewRequirements)[])
                    .filter((role) => Number(item.requirements[role]) > 0)
                    .map((role) => `${role} x${item.requirements[role]}`)
                    .join(", ");
                return [
                    `${index + 1}. *${item.mainEventName}*`,
                    `🗓️ ${formatDate(item.eventDate)}${item.startTime ? ` | ⏰ ${formatEventTimingFromStart(item)}` : ""}`,
                    duration !== "-" ? `⌛ ${duration}` : "",
                    `📦 ${item.deliverables.length ? item.deliverables.join(", ") : "-"}`,
                    reqSummary ? `👥 ${reqSummary}` : "",
                    showBreakup ? `💰 ${inr(item.packageCost)}` : "",
                ]
                    .filter(Boolean)
                    .join("\n");
            })
            .join("\n\n");

        const totalLines = showBreakup
            ? `💰 Base: ${inr(baseAmount)} | GST (${gstPercentValue}%): ${inr(gstAmount)} | *Total: ${inr(grandTotal)}*`
            : `💰 *Total: ${inr(grandTotal)}*`;

        return [
            `📸 *Photography Estimate*`,
            `🧾 Estimate: ${savedId ? "saved" : "draft"}`,
            `👤 Client: ${client?.name || "-"}`,
            totalLines,
            `\n*Events*\n${eventLines || "-"}`,
            `— ${photographyBrandName}`,
        ].join("\n\n");
    };

    const openWhatsapp = () => {
        setWhatsappPhone(String(client?.whatsappNumber || client?.phone || ""));
        setWhatsappMessage(buildWhatsappMessage());
        setWhatsappOpen(true);
    };

    const openMail = async () => {
        const id = await saveEstimate();
        if (!id) return;
        setMailModalOpen(true);
    };

    const exportPdf = () => {
        buildPhotographyEstimatePdf({
            estimateNumber: savedId ? undefined : "Draft (auto on save)",
            estimateDate,
            validUntil,
            baseAmount,
            gst: gstAmount,
            gstPercent: gstPercentValue,
            grandTotal,
            showBreakup,
            client: client || null,
            items: items.map((item) => ({ ...item, timing: formatEventTimingFromStart(item) })),
            fileName: `Estimate-${Date.now()}.pdf`,
        });
    };

    const stepHeader = (title: string, subtitle: string) => (
        <div className="space-y-0.5">
            <div className="text-sm font-semibold text-primary">{title}</div>
            <div className="text-xs text-tertiary">{subtitle}</div>
        </div>
    );

    const eventCard = (index: number, children: React.ReactNode) => (
        <div key={index} className="rounded-lg border border-secondary p-3">
            <div className="mb-2 flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-primary">{index + 1}</span>
                    <span className="text-sm font-semibold text-primary">{items[index].mainEventName || `Event ${index + 1}`}</span>
                </div>
                <Button color="secondary-destructive" size="sm" onClick={() => removeItem(index)}>
                    Remove
                </Button>
            </div>
            {children}
        </div>
    );

    const renderStep = () => {
        if (step === 0) {
            return (
                <div className="space-y-4">
                    {stepHeader("Basic details", "Client, agent and estimate dates")}
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
                        <Select
                            label="Client *"
                            selectedKey={selectedClient}
                            onSelectionChange={(key) => setSelectedClient(String(key))}
                            items={clients.map((item) => ({ id: item.id, label: `${item.name} (${item.phone})` }))}
                        >
                            {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
                        </Select>
                        <Select
                            label="Agent *"
                            selectedKey={selectedAgent}
                            onSelectionChange={(key) => setSelectedAgent(String(key))}
                            isDisabled={(user as any)?.type === "AGENT"}
                            items={agents.map((item) => ({ id: item.id, label: item.email ? `${item.name} (${item.email})` : item.name }))}
                        >
                            {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
                        </Select>
                        <Input label="Estimate Date *" type="date" value={estimateDate} onChange={(value) => setEstimateDate(value)} />
                        <Input label="Valid Until" type="date" value={validUntil} onChange={(value) => setValidUntil(value)} />
                    </div>

                    <div className="space-y-3">
                        <div className="flex items-center justify-between">
                            {stepHeader("Events", "Event name, date, start time and duration")}
                            <div className="flex gap-2">
                                <Button color="secondary" size="sm" onClick={addItem}>
                                    Add Event
                                </Button>
                                <Button color="secondary" size="sm" onClick={() => setIsTemplateModalOpen(true)}>
                                    From Template
                                </Button>
                            </div>
                        </div>
                        {!items.length ? (
                            <div className="rounded-lg border border-dashed border-secondary p-6 text-center text-sm text-tertiary">
                                No events yet. Add an event or pick a template to get started.
                            </div>
                        ) : (
                            items.map((item, index) =>
                                eventCard(
                                    index,
                                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
                                        <Input label="Event Name *" value={item.mainEventName} onChange={(value) => updateItem(index, { mainEventName: value })} />
                                        <Input label="Event Date *" type="date" value={item.eventDate} onChange={(value) => updateItem(index, { eventDate: value })} />
                                        <Input label="Start Time" type="time" value={item.startTime} onChange={(value) => updateItem(index, { startTime: value })} />
                                        <div className="grid grid-cols-2 gap-3">
                                            <Input
                                                label="Duration (hrs)"
                                                type="number"
                                                value={String(item.durationHours || 0)}
                                                onChange={(value) => updateItem(index, { durationHours: Math.max(0, Number(value || 0)) })}
                                            />
                                            <Input
                                                label="Duration (mins)"
                                                type="number"
                                                value={String(item.durationMinutes || 0)}
                                                onChange={(value) => updateItem(index, { durationMinutes: Math.max(0, Number(value || 0)) })}
                                            />
                                        </div>
                                        <Input label="Address" value={item.address} onChange={(value) => updateItem(index, { address: value })} />
                                        <Input label="Location" value={item.location} onChange={(value) => updateItem(index, { location: value })} />
                                        {item.startTime ? (
                                            <div className="md:col-span-2 lg:col-span-3 rounded-md bg-secondary px-3 py-2 text-xs text-tertiary">
                                                Timing: {formatEventTimingFromStart(item)}
                                                {formatDurationLabel(item.durationHours, item.durationMinutes) !== "-"
                                                    ? ` (${formatDurationLabel(item.durationHours, item.durationMinutes)})`
                                                    : ""}
                                            </div>
                                        ) : null}
                                    </div>,
                                ),
                            )
                        )}
                    </div>
                </div>
            );
        }

        if (step === 1) {
            return (
                <div className="space-y-4">
                    {stepHeader("Crew & equipment", "Photographer/videographer headcount per event, plus drone and gimbal units to hand out")}
                    {items.map((item, index) =>
                        eventCard(
                            index,
                            <div className="space-y-3">
                                <CrewRequirementsEditor requirements={item.requirements} onChange={(requirements) => updateItem(index, { requirements })} />
                                <div className="text-xs text-tertiary">
                                    Total crew: {(Object.keys(item.requirements) as (keyof CrewRequirements)[]).reduce((sum, role) => sum + Number(item.requirements[role] || 0), 0)}
                                </div>
                            </div>,
                        ),
                    )}
                </div>
            );
        }

        if (step === 2) {
            return (
                <div className="space-y-4">
                    {stepHeader("Deliverables", "What the client receives for each event")}
                    {items.map((item, index) =>
                        eventCard(
                            index,
                            <DeliverablesDnd collection={collection} deliverables={item.deliverables || []} onChange={(deliverables) => updateItem(index, { deliverables })} title="Deliverables" />,
                        ),
                    )}
                </div>
            );
        }

        if (step === 3) {
            return (
                <div className="space-y-4">
                    {stepHeader("Pricing & GST", "Package cost per event and GST as a percentage")}
                    <div className="space-y-3">
                        {items.map((item, index) =>
                            eventCard(
                                index,
                                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                                    <Input
                                        label="Package Cost (INR)"
                                        type="number"
                                        value={String(item.packageCost || 0)}
                                        onChange={(value) => updateItem(index, { packageCost: Math.max(0, Number(value || 0)) })}
                                    />
                                    <div className="flex items-end pb-2 text-sm text-tertiary">{inr(item.packageCost)}</div>
                                </div>,
                            ),
                        )}
                    </div>
                    <div className="grid grid-cols-1 gap-4 rounded-lg border border-secondary p-3 md:grid-cols-2 lg:grid-cols-4">
                        <Input label="GST (%)" type="number" value={gstPercent} onChange={(value) => setGstPercent(String(value))} />
                        <div className="space-y-1">
                            <div className="text-xs text-tertiary">GST Amount</div>
                            <div className="text-sm font-semibold text-primary">{inr(gstAmount)}</div>
                            <div className="text-xs text-tertiary">
                                {gstPercentValue}% of {inr(baseAmount)}
                            </div>
                        </div>
                        <div className="space-y-1">
                            <div className="text-xs text-tertiary">Base Amount</div>
                            <div className="text-sm font-semibold text-primary">{inr(baseAmount)}</div>
                        </div>
                        <div className="space-y-1">
                            <div className="text-xs text-tertiary">Grand Total</div>
                            <div className="text-base font-semibold text-primary">{inr(grandTotal)}</div>
                        </div>
                    </div>
                    <div className="flex items-start justify-between gap-4 rounded-lg border border-secondary p-3">
                        <div>
                            <div className="text-sm font-medium text-primary">Client sees only the grand total</div>
                            <div className="mt-1 text-xs text-tertiary">
                                {showBreakup
                                    ? "Off — the client sees the cost of each event on the PDF, email and WhatsApp."
                                    : "On — the client sees only the grand total."}
                            </div>
                        </div>
                        <Toggle
                            size="sm"
                            isSelected={!showBreakup}
                            onChange={(isSelected) => setShowBreakup(!isSelected)}
                            aria-label="Client sees only the grand total"
                        />
                    </div>
                </div>
            );
        }

        return (
            <div className="space-y-4">
                {stepHeader("Preview", "Review everything, then save, export PDF or send to the client")}
                <div className="grid grid-cols-2 gap-3 rounded-lg border border-secondary p-3 md:grid-cols-4">
                    <div>
                        <div className="text-xs text-tertiary">Client</div>
                        <div className="text-sm font-semibold text-primary">{client?.name || "-"}</div>
                    </div>
                    <div>
                        <div className="text-xs text-tertiary">Estimate Date</div>
                        <div className="text-sm font-semibold text-primary">{formatDate(estimateDate)}</div>
                    </div>
                    <div>
                        <div className="text-xs text-tertiary">Valid Until</div>
                        <div className="text-sm font-semibold text-primary">{formatDate(validUntil)}</div>
                    </div>
                    <div>
                        <div className="text-xs text-tertiary">Events</div>
                        <div className="text-sm font-semibold text-primary">{items.length}</div>
                    </div>
                </div>

                <div className="overflow-x-auto rounded-lg border border-secondary">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-secondary text-xs text-tertiary">
                            <tr>
                                <th className="px-3 py-2 font-semibold">Event</th>
                                <th className="px-3 py-2 font-semibold">Date</th>
                                <th className="px-3 py-2 font-semibold">Timing</th>
                                <th className="px-3 py-2 font-semibold">Crew</th>
                                <th className="px-3 py-2 font-semibold">Deliverables</th>
                                <th className="px-3 py-2 text-right font-semibold">Cost</th>
                            </tr>
                        </thead>
                        <tbody>
                            {items.map((item, index) => {
                                const reqSummary = (Object.keys(item.requirements) as (keyof CrewRequirements)[])
                                    .filter((role) => Number(item.requirements[role]) > 0)
                                    .map((role) => `${role} x${item.requirements[role]}`)
                                    .join(", ");
                                return (
                                    <tr key={index} className="border-t border-secondary">
                                        <td className="px-3 py-2 font-medium text-primary">{item.mainEventName}</td>
                                        <td className="px-3 py-2 text-tertiary">{formatDate(item.eventDate)}</td>
                                        <td className="px-3 py-2 text-tertiary">
                                            {formatEventTimingFromStart(item)}
                                            {formatDurationLabel(item.durationHours, item.durationMinutes) !== "-"
                                                ? ` (${formatDurationLabel(item.durationHours, item.durationMinutes)})`
                                                : ""}
                                        </td>
                                        <td className="px-3 py-2 text-tertiary">{reqSummary || "-"}</td>
                                        <td className="max-w-[220px] truncate px-3 py-2 text-tertiary" title={item.deliverables.join(", ")}>
                                            {item.deliverables.length ? item.deliverables.join(", ") : "-"}
                                        </td>
                                        <td className="px-3 py-2 text-right text-primary">{inr(item.packageCost)}</td>
                                    </tr>
                                );
                            })}
                        </tbody>
                        <tfoot className="border-t border-secondary bg-secondary">
                            <tr>
                                <td colSpan={5} className="px-3 py-1.5 text-right text-xs text-tertiary">Base Amount</td>
                                <td className="px-3 py-1.5 text-right text-sm text-primary">{inr(baseAmount)}</td>
                            </tr>
                            <tr>
                                <td colSpan={5} className="px-3 py-1.5 text-right text-xs text-tertiary">GST ({gstPercentValue}%)</td>
                                <td className="px-3 py-1.5 text-right text-sm text-primary">{inr(gstAmount)}</td>
                            </tr>
                            <tr>
                                <td colSpan={5} className="px-3 py-1.5 text-right text-xs font-semibold text-primary">Grand Total</td>
                                <td className="px-3 py-1.5 text-right text-sm font-semibold text-primary">{inr(grandTotal)}</td>
                            </tr>
                        </tfoot>
                    </table>
                </div>

                <div className="flex flex-wrap gap-2">
                    <Button color="secondary" size="sm" iconLeading={FaFilePdf} onClick={exportPdf}>
                        Download PDF
                    </Button>
                    <Button color="secondary" size="sm" iconLeading={FaWhatsapp} onClick={openWhatsapp} isDisabled={!client}>
                        WhatsApp Client
                    </Button>
                    <Button color="secondary" size="sm" iconLeading={FaEnvelope} onClick={openMail} isDisabled={!client?.email && !selectedClient} isLoading={saving}>
                        Email Client
                    </Button>
                </div>
                {!client?.email ? (
                    <div className="text-xs text-tertiary">
                        This client has no email saved — you can still type one in the mail dialog after saving.
                    </div>
                ) : null}
            </div>
        );
    };

    const isLast = step === STEPS.length - 1;

    return (
        <DefaultLayout>
            <TableCard.Root>
                <TableCard.Header title={mode === "edit" ? "Edit Photography Estimate" : "Add Photography Estimate"} />
                <div className="space-y-5 bg-primary px-4 py-5 md:px-6">
                    {loading ? (
                        <div className="py-10 text-center text-sm text-tertiary">Loading estimate...</div>
                    ) : (
                        <>
                            <div className="flex items-start">
                                {STEPS.map((label, index) => (
                                    <Fragment key={label}>
                                        <button
                                            type="button"
                                            onClick={() => index <= maxVisited && goTo(index)}
                                            disabled={index > maxVisited}
                                            className="flex w-20 flex-col items-center gap-1.5 disabled:cursor-not-allowed md:w-24"
                                        >
                                            <span
                                                className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold transition-colors ${
                                                    index < step
                                                        ? "bg-brand-solid text-white"
                                                        : index === step
                                                          ? "bg-brand-solid text-white ring-4 ring-brand"
                                                          : "bg-secondary text-tertiary"
                                                }`}
                                            >
                                                {index < step ? <FaCheck className="h-3.5 w-3.5" /> : index + 1}
                                            </span>
                                            <span className={`text-center text-xs font-medium ${index === step ? "text-primary" : "text-tertiary"}`}>{label}</span>
                                        </button>
                                        {index < STEPS.length - 1 ? <div className={`mt-4 h-0.5 flex-1 ${index < step ? "bg-brand-solid" : "bg-secondary"}`} /> : null}
                                    </Fragment>
                                ))}
                            </div>

                            <div className="rounded-lg border border-secondary p-4">{renderStep()}</div>

                            <div className="flex items-center justify-between gap-2">
                                <Button color="secondary" onClick={() => navigate("/photography/estimate")}>
                                    Back to List
                                </Button>
                                <div className="flex gap-2">
                                    {!isLast ? (
                                        <>
                                            <Button color="secondary" onClick={() => goTo(step - 1)} isDisabled={step === 0}>
                                                Previous
                                            </Button>
                                            <Button color="primary" onClick={() => goTo(step + 1)}>
                                                Next
                                            </Button>
                                        </>
                                    ) : (
                                        <>
                                            <Button color="secondary" onClick={() => goTo(step - 1)}>
                                                Previous
                                            </Button>
                                            <Button color="primary" onClick={saveAndExit} isLoading={saving} showTextWhileLoading>
                                                {mode === "edit" ? "Update & Exit" : savedId ? "Done" : "Save & Exit"}
                                            </Button>
                                        </>
                                    )}
                                </div>
                            </div>
                        </>
                    )}
                </div>
            </TableCard.Root>

            <ModalOverlay isOpen={isTemplateModalOpen} onOpenChange={setIsTemplateModalOpen}>
                <Modal>
                    <Dialog>
                        {({ close }) => (
                            <div className="relative w-full rounded-xl bg-primary p-5 ring-1 ring-secondary">
                                <CloseButton onPress={close} className="absolute right-4 top-4" size="sm" />
                                <div className="space-y-4">
                                    <div className="space-y-1">
                                        <h2 className="text-lg font-semibold text-primary">Add Event from Template</h2>
                                        <p className="text-sm text-tertiary">Template prefills deliverables and crew requirements.</p>
                                    </div>
                                    <Select
                                        label="Template *"
                                        selectedKey={selectedTemplate}
                                        onSelectionChange={(key) => setSelectedTemplate(String(key))}
                                        items={templates.map((item) => ({ id: item.id, label: item.name }))}
                                    >
                                        {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
                                    </Select>
                                    <Input label="Event Date *" type="date" value={templateEventDate} onChange={(value) => setTemplateEventDate(value)} />
                                    <div className="flex justify-end gap-3">
                                        <Button color="secondary" onClick={close}>
                                            Cancel
                                        </Button>
                                        <Button
                                            color="primary"
                                            onClick={() => {
                                                applyTemplate();
                                                close();
                                            }}
                                        >
                                            Add Event
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        )}
                    </Dialog>
                </Modal>
            </ModalOverlay>

            <WhatsappSendModal isOpen={whatsappOpen} onClose={() => setWhatsappOpen(false)} phone={whatsappPhone} message={whatsappMessage} header="Send WhatsApp to Client" />

            <ModalOverlay isOpen={mailModalOpen} onOpenChange={setMailModalOpen}>
                <Modal>
                    <Dialog>
                        {({ close }) => (
                            <div className="relative w-full rounded-xl bg-primary p-5 ring-1 ring-secondary">
                                <CloseButton onPress={close} className="absolute right-4 top-4" size="sm" />
                                <MailConfirmation
                                    email={client?.email || ""}
                                    selectedId={savedId}
                                    modalClose={close}
                                    sendMailFnName="sendPhotographyEstimateMail"
                                    extraData={{ showBreakup }}
                                    header="Email Estimate to Client"
                                />
                            </div>
                        )}
                    </Dialog>
                </Modal>
            </ModalOverlay>
        </DefaultLayout>
    );
};
