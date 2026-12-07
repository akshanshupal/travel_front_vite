import { useEffect, useState } from "react";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { Select } from "@/components/base/select/select";
import { TextArea } from "@/components/base/textarea/textarea";
import { Modal, ModalOverlay, Dialog } from "@/components/application/modals/modal";
import { CloseButton } from "@/components/base/buttons/close-button";
import { Badge } from "@/components/base/badges/badges";
import { useStoreSnackbar } from "@/store/snackbar";
import { getPhotographyBookingById, updatePhotographyBookingById } from "@/utils/services/photographyBookingService";
import { getPhotographyCrew } from "@/utils/services/photographyCrewService";
import { assignPhotographyInventory, getPhotographyInventoryItems } from "@/utils/services/photographyInventoryService";
import { CREW_ROLES, EQUIPMENT_ADDONS, normalizeRoles, roleLabel } from "@/pages/photography/crew";
import { CREW_COLORS, HEAD_COLORS, KIT_COLORS } from "@/pages/photography/shared/event-status";
import { emptyRequirements, normalizeRequirements, type CrewRequirements } from "@/pages/photography/shared/templates";
import { Plus } from "@untitledui/icons";

export type ManageableEvent = {
    bookingId: string;
    eventId: string;
    eventTitle: string;
    eventDate: string;
    bookingNumber: string;
};

type Props = {
    event: ManageableEvent | null;
    onClose: () => void;
    /** Called after a successful save so the caller can reload. */
    onSaved: () => void;
};

type AssignmentRow = { crew: string; role: string; callTime: string; notes: string };

const emptyAssignment = (role: string): AssignmentRow => ({ crew: "", role, callTime: "", notes: "" });

/**
 * Assign the event head, crew members and hand out inventory for a single event.
 *
 * The booking API replaces the whole `event` array on update, so this loads the
 * booking, patches only the selected event, and writes it back.
 */
export const ManageEventModal = ({ event, onClose, onSaved }: Props) => {
    const { showSnackbar } = useStoreSnackbar();
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [crewMembers, setCrewMembers] = useState<any[]>([]);
    const [inventoryItems, setInventoryItems] = useState<any[]>([]);

    const [headCrew, setHeadCrew] = useState("");
    const [headCallTime, setHeadCallTime] = useState("");
    const [headNotes, setHeadNotes] = useState("");
    const [assignments, setAssignments] = useState<AssignmentRow[]>([]);
    const [requirements, setRequirements] = useState<CrewRequirements>(emptyRequirements);

    const [kitLines, setKitLines] = useState<{ item: string; qty: string }[]>([]);
    const [kitError, setKitError] = useState("");
    const [assigningKit, setAssigningKit] = useState(false);

    useEffect(() => {
        if (!event) return;
        const run = async () => {
            setLoading(true);
            setError("");
            try {
                const [bookingRes, crewRes, itemsRes] = await Promise.all([
                    getPhotographyBookingById(event.bookingId),
                    getPhotographyCrew({ limit: "all" }),
                    getPhotographyInventoryItems({ limit: "all" }).catch(() => null),
                ]);

                const booking = bookingRes?.data ?? bookingRes;
                const target = (Array.isArray(booking?.event) ? booking.event : []).find(
                    (entry: any) => String(entry?.id) === String(event.eventId) || String(entry?.title) === String(event.eventTitle),
                );

                setHeadCrew(String(target?.head?.crew?.id || target?.head?.crew || ""));
                setHeadCallTime(String(target?.head?.callTime || ""));
                setHeadNotes(String(target?.head?.notes || ""));
                // Requirements drive the crew counts and equipment add-ons shown in this modal.
                setRequirements(normalizeRequirements(target?.requirements));
                setAssignments(
                    (Array.isArray(target?.assignments) ? target.assignments : []).map((assignment: any) => ({
                        crew: String(assignment?.crew?.id || assignment?.crew || ""),
                        role: String(assignment?.role || ""),
                        callTime: String(assignment?.callTime || ""),
                        notes: String(assignment?.notes || ""),
                    })),
                );

                const crewResolved = crewRes?.data ?? crewRes;
                setCrewMembers(Array.isArray(crewResolved?.data) ? crewResolved.data : Array.isArray(crewResolved) ? crewResolved : []);

                const itemsResolved = itemsRes?.data ?? itemsRes;
                setInventoryItems(Array.isArray(itemsResolved?.data) ? itemsResolved.data : Array.isArray(itemsResolved) ? itemsResolved : []);
            } catch (err: any) {
                setError(err?.error?.message || err?.message || "Failed to load event details");
            } finally {
                setLoading(false);
            }
        };
        run();
    }, [event]);

    if (!event) return null;

    const assignedIds = Array.from(new Set(assignments.map((row) => row.crew).filter(Boolean)));
    const effectiveHead = headCrew && assignedIds.includes(headCrew) ? headCrew : assignedIds.length === 1 ? assignedIds[0] : "";

    const saveCrew = async () => {
        if (assignments.some((row) => !row.crew)) {
            setError("Every crew row needs a member — or remove the row.");
            return;
        }
        setSaving(true);
        setError("");
        try {
            const bookingRes: any = await getPhotographyBookingById(event.bookingId);
            const booking = bookingRes?.data ?? bookingRes;
            const events = Array.isArray(booking?.event) ? booking.event : [];

            const payload = events.map((entry: any) => {
                const isTarget = String(entry?.id) === String(event.eventId) || String(entry?.title) === String(event.eventTitle);
                if (!isTarget) {
                    // Untouched events must be sent back unchanged.
                    return {
                        id: entry?.id,
                        title: entry?.title,
                        eventDate: entry?.eventDate,
                        timing: entry?.timing || entry?.startTime,
                        startTime: entry?.startTime,
                        deliverables: entry?.deliverables,
                        requirements: entry?.requirements,
                        assignments: (entry?.assignments || []).map((assignment: any) => ({
                            crew: assignment?.crew?.id || assignment?.crew,
                            role: assignment?.role,
                            callTime: assignment?.callTime,
                            notes: assignment?.notes,
                        })),
                        head: entry?.head ? { crew: entry.head?.crew?.id || entry.head?.crew, callTime: entry.head?.callTime, notes: entry.head?.notes } : null,
                    };
                }
                return {
                    id: entry?.id,
                    title: entry?.title,
                    eventDate: entry?.eventDate,
                    timing: entry?.timing || entry?.startTime,
                    startTime: entry?.startTime,
                    deliverables: entry?.deliverables,
                    requirements: entry?.requirements,
                    assignments,
                    head: effectiveHead ? { crew: effectiveHead, callTime: headCallTime, notes: headNotes } : null,
                };
            });

            await updatePhotographyBookingById(event.bookingId, { event: payload });
            showSnackbar({ title: "Success", description: "Crew and head saved", color: "success" });
            onSaved();
            onClose();
        } catch (err: any) {
            setError(err?.error?.message || err?.message || "Failed to save crew assignments");
        } finally {
            setSaving(false);
        }
    };

    const submitKit = async () => {
        const items = kitLines
            .map((line) => ({ item: line.item, qty: Number(line.qty || 0) }))
            .filter((line) => line.item && line.qty > 0);
        if (!items.length) {
            setKitError("Select at least one item with a quantity");
            return;
        }
        setAssigningKit(true);
        setKitError("");
        try {
            await assignPhotographyInventory({ booking: event.bookingId, eventId: event.eventId, items });
            showSnackbar({ title: "Success", description: "Inventory handed to the event head", color: "success" });
            setKitLines([]);
            onSaved();
        } catch (err: any) {
            setKitError(err?.error?.message || err?.message || "Failed to assign inventory");
        } finally {
            setAssigningKit(false);
        }
    };

    const crewOptionsFor = (role: string) =>
        crewMembers
            .filter((member) => normalizeRoles(member?.roles).includes(role))
            .map((member) => ({ id: String(member.id), label: member.name || "Unnamed" }));

    return (
        <ModalOverlay isOpen onOpenChange={(open) => (open ? null : onClose())} isDismissable>
            <Modal className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl bg-primary p-0 shadow-xl ring-1 ring-secondary">
                <Dialog>
                    <div className="relative space-y-5 p-5">
                        <CloseButton onPress={onClose} className="absolute right-4 top-4" size="sm" />
                        <div>
                            <h3 className="text-base font-semibold text-primary">Manage event</h3>
                            <p className="mt-0.5 text-sm text-tertiary">
                                {event.eventTitle || "Event"} · {event.bookingNumber}
                            </p>
                        </div>

                        {loading ? (
                            <div className="py-8 text-center text-sm text-tertiary">Loading...</div>
                        ) : (
                            <>
                                {error ? <div className="rounded-md border border-error-subtle bg-error-primary px-3 py-2 text-sm text-error-primary">{error}</div> : null}

                                {/* Crew */}
                                <section className="space-y-2">
                                    <div className="flex items-center gap-2">
                                        <h4 className="text-sm font-semibold text-primary">Crew</h4>
                                        <Badge size="sm" color={assignedIds.length ? CREW_COLORS.assigned : CREW_COLORS.missing}>
                                            {assignedIds.length ? `${assignedIds.length} assigned` : "None assigned"}
                                        </Badge>
                                    </div>
                                    {assignments.length ? (
                                        <div className="space-y-2">
                                            {assignments.map((row, index) => (
                                                <div key={index} className="grid grid-cols-1 items-end gap-2 rounded-md border border-secondary p-2 md:grid-cols-12">
                                                    <div className="md:col-span-4">
                                                        <Select
                                                            label={index === 0 ? "Crew member" : undefined}
                                                            selectedKey={row.crew || null}
                                                            onSelectionChange={(key) =>
                                                                setAssignments((prev) => prev.map((entry, i) => (i === index ? { ...entry, crew: String(key) } : entry)))
                                                            }
                                                            items={crewOptionsFor(row.role)}
                                                        >
                                                            {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
                                                        </Select>
                                                    </div>
                                                    <div className="md:col-span-2">
                                                        <div className="text-xs text-tertiary">Role</div>
                                                        <div className="pt-1">
                                                            <Badge size="sm" color="gray">
                                                                {roleLabel(row.role)}
                                                            </Badge>
                                                        </div>
                                                    </div>
                                                    <div className="md:col-span-3">
                                                        <Input
                                                            label={index === 0 ? "Call time" : undefined}
                                                            value={row.callTime}
                                                            placeholder="09:00 AM"
                                                            onChange={(value) =>
                                                                setAssignments((prev) => prev.map((entry, i) => (i === index ? { ...entry, callTime: String(value) } : entry)))
                                                            }
                                                        />
                                                    </div>
                                                    <div className="flex justify-end md:col-span-3">
                                                        <Button
                                                            color="secondary"
                                                            size="sm"
                                                            onClick={() => setAssignments((prev) => prev.filter((_, i) => i !== index))}
                                                        >
                                                            Remove
                                                        </Button>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <p className="text-sm text-tertiary">No crew rows yet. Add one below.</p>
                                    )}
                                    <div className="flex flex-wrap gap-2">
                                        {CREW_ROLES.map((role) => (
                                            <Button
                                                key={role}
                                                size="sm"
                                                color="secondary"
                                                iconLeading={Plus}
                                                onClick={() => setAssignments((prev) => [...prev, emptyAssignment(role)])}
                                            >
                                                {roleLabel(role)}
                                            </Button>
                                        ))}
                                    </div>
                                </section>

                                {/* Head */}
                                <section className="space-y-2 border-t border-secondary pt-4">
                                    <div className="flex items-center gap-2">
                                        <h4 className="text-sm font-semibold text-primary">Event head</h4>
                                        <Badge size="sm" color={effectiveHead ? HEAD_COLORS.assigned : HEAD_COLORS.missing}>
                                            {effectiveHead ? "Assigned" : "Not assigned"}
                                        </Badge>
                                    </div>
                                    {assignedIds.length <= 1 ? (
                                        <p className="text-sm text-tertiary">
                                            {assignedIds.length === 1
                                                ? "Only one crew member — they are the head automatically."
                                                : "Assign a crew member first, then choose the head."}
                                        </p>
                                    ) : (
                                        <Select
                                            label="Head"
                                            selectedKey={headCrew || null}
                                            onSelectionChange={(key) => setHeadCrew(String(key))}
                                            items={crewMembers
                                                .filter((member) => assignedIds.includes(String(member.id)))
                                                .map((member) => ({ id: String(member.id), label: member.name || "Unnamed" }))}
                                        >
                                            {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
                                        </Select>
                                    )}
                                    <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                                        <Input label="Head call time" value={headCallTime} onChange={(value) => setHeadCallTime(String(value))} placeholder="08:30" />
                                        <TextArea label="Head notes" value={headNotes} onChange={(value) => setHeadNotes(String(value))} rows={2} />
                                    </div>
                                </section>

                                {/* Inventory */}
                                <section className="space-y-2 border-t border-secondary pt-4">
                                    <div className="flex items-center gap-2">
                                        <h4 className="text-sm font-semibold text-primary">Hand out inventory</h4>
                                        <Badge size="sm" color={kitLines.length ? KIT_COLORS.assigned : KIT_COLORS.missing}>
                                            {kitLines.length ? `${kitLines.length} line(s)` : "Nothing staged"}
                                        </Badge>
                                    </div>
                                    {/* Equipment add-ons from the event requirements — issue these units to the head. */}
                                    {EQUIPMENT_ADDONS.some((key) => Number(requirements[key] || 0) > 0) ? (
                                        <div className="flex flex-wrap items-center gap-1.5 rounded-md bg-secondary/40 px-3 py-2">
                                            <span className="text-xs text-tertiary">Add-ons expected:</span>
                                            {EQUIPMENT_ADDONS.filter((key) => Number(requirements[key] || 0) > 0).map((key) => (
                                                <Badge key={key} size="sm" color="purple">
                                                    {roleLabel(key)} x{requirements[key]}
                                                </Badge>
                                            ))}
                                        </div>
                                    ) : null}
                                    {kitError ? <p className="text-sm text-error-primary">{kitError}</p> : null}
                                    {kitLines.map((line, index) => {
                                        const item = inventoryItems.find((entry) => String(entry?.id) === String(line.item));
                                        const free = Number(item?.availableQty ?? 0);
                                        const over = Boolean(line.item) && Number(line.qty || 0) > free;
                                        return (
                                            <div key={index} className="grid grid-cols-1 items-end gap-2 md:grid-cols-12">
                                                <div className="md:col-span-8">
                                                    <Select
                                                        label={index === 0 ? "Item" : undefined}
                                                        selectedKey={line.item || null}
                                                        onSelectionChange={(key) => setKitLines((prev) => prev.map((entry, i) => (i === index ? { ...entry, item: String(key) } : entry)))}
                                                        items={inventoryItems.map((entry) => ({
                                                            id: String(entry?.id),
                                                            label: `${entry?.name || "Item"} (${entry?.availableQty ?? 0}/${entry?.totalQty ?? 0} free)`,
                                                        }))}
                                                    >
                                                        {(entry) => <Select.Item id={entry.id}>{entry.label}</Select.Item>}
                                                    </Select>
                                                </div>
                                                <div className="md:col-span-2">
                                                    <Input
                                                        label={index === 0 ? "Qty" : undefined}
                                                        type="number"
                                                        value={line.qty}
                                                        isInvalid={over}
                                                        hint={over ? `Only ${free} free` : undefined}
                                                        onChange={(value) => setKitLines((prev) => prev.map((entry, i) => (i === index ? { ...entry, qty: String(value) } : entry)))}
                                                    />
                                                </div>
                                                <div className="flex justify-end md:col-span-2">
                                                    <Button color="secondary" size="sm" onClick={() => setKitLines((prev) => prev.filter((_, i) => i !== index))}>
                                                        Remove
                                                    </Button>
                                                </div>
                                            </div>
                                        );
                                    })}
                                    <div className="flex flex-wrap gap-2">
                                        <Button size="sm" color="secondary" iconLeading={Plus} onClick={() => setKitLines((prev) => [...prev, { item: "", qty: "1" }])}>
                                            Add item
                                        </Button>
                                        <Button size="sm" color="primary" onClick={submitKit} isDisabled={assigningKit || !kitLines.length}>
                                            {assigningKit ? "Assigning..." : "Hand out"}
                                        </Button>
                                    </div>
                                </section>

                                <div className="flex justify-end gap-2 border-t border-secondary pt-4">
                                    <Button color="secondary" onClick={onClose}>
                                        Cancel
                                    </Button>
                                    <Button color="primary" onClick={saveCrew} isDisabled={saving}>
                                        {saving ? "Saving..." : "Save crew & head"}
                                    </Button>
                                </div>
                            </>
                        )}
                    </div>
                </Dialog>
            </Modal>
        </ModalOverlay>
    );
};

ManageEventModal.displayName = "ManageEventModal";
