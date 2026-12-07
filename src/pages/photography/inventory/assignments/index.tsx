import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { DefaultLayout } from "@/layouts/DefaultLayout";
import { CompactPagination } from "@/components/application/pagination/pagination";
import { StickyTable, Table, TableCard } from "@/components/application/table/table";
import { Badge } from "@/components/base/badges/badges";
import { Button } from "@/components/base/buttons/button";
import { ButtonUtility } from "@/components/base/buttons/button-utility";
import { Input } from "@/components/base/input/input";
import { Select } from "@/components/base/select/select";
import { TextArea } from "@/components/base/textarea/textarea";
import { Dialog, Modal, ModalOverlay } from "@/components/application/modals/modal";
import { useStoreSnackbar } from "@/store/snackbar";
import { useAccess } from "@/hooks/use-access";
import {
    cancelPhotographyInventoryAssignment,
    getPhotographyInventoryAssignments,
    receivePhotographyInventory,
    repairPhotographyInventory,
} from "@/utils/services/photographyInventoryService";

const statusTone: Record<string, "success" | "warning" | "error" | "brand"> = {
    assigned: "warning",
    returned: "success",
    damaged: "error",
    lost: "error",
};

const statusLabel = (value: string) => {
    const labels: Record<string, string> = { assigned: "Out", returned: "Returned", damaged: "Damaged", lost: "Lost" };
    return labels[String(value || "").toLowerCase()] || String(value || "-");
};

const formatDate = (value: any) => {
    if (!value) return "-";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return String(value);
    return `${d.getDate().toString().padStart(2, "0")}-${d.toLocaleString("en-US", { month: "short" })}-${d.getFullYear()}`;
};

type ReceiveForm = { status: string; returnedQty: string; conditionNotes: string };

export default function PhotographyInventoryAssignmentsPage() {
    const navigate = useNavigate();
    const { can, isAdmin } = useAccess();
    const { showSnackbar } = useStoreSnackbar();
    const [loading, setLoading] = useState(true);
    const [rows, setRows] = useState<any[]>([]);
    const [statusFilter, setStatusFilter] = useState("assigned");
    const [search, setSearch] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);
    const [receiveTarget, setReceiveTarget] = useState<any>(null);
    const [receiveForm, setReceiveForm] = useState<ReceiveForm>({ status: "returned", returnedQty: "", conditionNotes: "" });
    const [savingReceive, setSavingReceive] = useState(false);

    const canManage = isAdmin || can("photographyinventory", "edit") || can("photographyinventory", "add");

    useEffect(() => {
        const timer = window.setTimeout(() => setDebouncedSearch(search), 400);
        return () => window.clearTimeout(timer);
    }, [search]);

    const fetchRows = async () => {
        setLoading(true);
        try {
            const response: any = await getPhotographyInventoryAssignments({ status: statusFilter, limit: "all" });
            const resolved = response?.data ?? response;
            const list = Array.isArray(resolved?.data) ? resolved.data : Array.isArray(resolved) ? resolved : [];
            setRows(list);
        } catch (error: any) {
            setRows([]);
            showSnackbar({ title: "Error", description: error?.error?.message || error?.message || "Failed to load assignments", color: "danger" });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchRows();
    }, [statusFilter]);

    const filteredRows = useMemo(() => {
        const q = String(debouncedSearch || "").toLowerCase().trim();
        if (!q) return rows;
        return rows.filter((row) =>
            [row?.item?.name, row?.booking?.bookingNumber, row?.booking?.client?.name, row?.headCrew?.name, row?.booking?.eventTitle]
                .map((value) => String(value || "").toLowerCase())
                .some((value) => value.includes(q)),
        );
    }, [rows, debouncedSearch]);

    const totalRecords = filteredRows.length;
    const totalPages = Math.max(1, Math.ceil(totalRecords / limit));
    const pagedRows = useMemo(() => {
        const start = (page - 1) * limit;
        return filteredRows.slice(start, start + limit);
    }, [filteredRows, limit, page]);

    const openReceive = (row: any) => {
        const outstanding = Math.max(0, Number(row?.assignedQty || 0) - Number(row?.returnedQty || 0));
        setReceiveForm({ status: "returned", returnedQty: String(outstanding), conditionNotes: "" });
        setReceiveTarget(row);
    };

    const submitReceive = async () => {
        if (!receiveTarget) return;
        const outstanding = Math.max(0, Number(receiveTarget?.assignedQty || 0) - Number(receiveTarget?.returnedQty || 0));
        const qty = Number(receiveForm.returnedQty || 0);
        if (!Number.isFinite(qty) || qty < 0 || qty > outstanding) {
            showSnackbar({ title: "Validation Error", description: `Returned quantity must be between 0 and ${outstanding}`, color: "danger" });
            return;
        }
        setSavingReceive(true);
        try {
            await receivePhotographyInventory(receiveTarget.id, {
                status: receiveForm.status,
                returnedQty: qty,
                conditionNotes: receiveForm.conditionNotes,
            });
            showSnackbar({ title: "Success", description: "Item received", color: "success" });
            setReceiveTarget(null);
            fetchRows();
        } catch (error: any) {
            showSnackbar({ title: "Error", description: error?.error?.message || error?.message || "Failed to receive item", color: "danger" });
        } finally {
            setSavingReceive(false);
        }
    };

    const markRepaired = async (row: any) => {
        try {
            await repairPhotographyInventory(row.id);
            showSnackbar({ title: "Success", description: "Unit marked repaired and back in stock", color: "success" });
            fetchRows();
        } catch (error: any) {
            showSnackbar({ title: "Error", description: error?.error?.message || error?.message || "Failed to mark repaired", color: "danger" });
        }
    };

    const cancelRow = async (row: any) => {
        if (!window.confirm(`Cancel this hand-out of "${row?.item?.name}" and release the unit(s) back to stock?`)) return;
        try {
            await cancelPhotographyInventoryAssignment(row.id);
            showSnackbar({ title: "Success", description: "Hand-out cancelled", color: "success" });
            fetchRows();
        } catch (error: any) {
            showSnackbar({ title: "Error", description: error?.error?.message || error?.message || "Failed to cancel hand-out", color: "danger" });
        }
    };

    const columns = [
        { id: "item", name: "Item", widthRatio: 18, minWidth: 160 },
        { id: "event", name: "Event", widthRatio: 18, minWidth: 170 },
        { id: "booking", name: "Booking", widthRatio: 12, minWidth: 120 },
        { id: "head", name: "Event Head", widthRatio: 14, minWidth: 140 },
        { id: "qty", name: "Qty", widthRatio: 8, minWidth: 80 },
        { id: "assignedAt", name: "Handed Out", widthRatio: 11, minWidth: 110 },
        { id: "status", name: "Status", widthRatio: 9, minWidth: 100 },
        { id: "actions", name: "Actions", widthRatio: 14, minWidth: 160, className: "pr-4 pl-4 whitespace-nowrap" },
    ] as { id: string; name: string; className?: string; widthRatio?: number; minWidth?: number }[];

    return (
        <DefaultLayout>
            <TableCard.Root className="w-full">
                <TableCard.Header
                    title="Inventory Assignments & Receipt"
                    badge={loading ? "..." : totalRecords}
                    contentTrailing={
                        <Button size="sm" color="secondary" onClick={() => navigate("/photography/inventory")}>
                            Inventory Items
                        </Button>
                    }
                />
                <div className="border-b border-secondary bg-primary px-4 py-4 md:px-6">
                    <div className="flex flex-col gap-3 justify-between md:flex-row md:items-center">
                        <div className="flex flex-1 flex-col gap-3 md:flex-row md:items-center">
                            <Input placeholder="Search item, booking, head" value={search} onChange={(value) => setSearch(String(value))} className="w-full md:w-72" />
                            <Select
                                label="Status"
                                selectedKey={statusFilter}
                                onSelectionChange={(key) => {
                                    setStatusFilter(String(key));
                                    setPage(1);
                                }}
                                items={[
                                    { id: "assigned", label: "Out (pending receipt)" },
                                    { id: "returned", label: "Returned" },
                                    { id: "damaged", label: "Damaged" },
                                    { id: "lost", label: "Lost" },
                                    { id: "all", label: "All" },
                                ]}
                                className="w-full md:w-56"
                            >
                                {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
                            </Select>
                        </div>
                    </div>
                    {!canManage ? (
                        <div className="mt-3 rounded border border-warning-solid bg-warning-bg px-3 py-2 text-xs text-warning-text">
                            You can view assignments, but only managers and admins can hand out or receive inventory.
                        </div>
                    ) : null}
                </div>
                {loading ? (
                    <StickyTable ariaLabel="Inventory assignments" columns={columns} items={Array.from({ length: 4 }).map((_, i) => ({ id: `s-${i}` }))} loading={loading}>
                        {(item) => (
                            <Table.Row id={item.id} columns={columns}>
                                {() => (
                                    <Table.Cell>
                                        <div className="animate-pulse">
                                            <div className="h-4 w-full rounded bg-secondary" />
                                        </div>
                                    </Table.Cell>
                                )}
                            </Table.Row>
                        )}
                    </StickyTable>
                ) : (
                    <StickyTable ariaLabel="Inventory assignments" columns={columns} items={pagedRows} loading={loading}>
                        {(row) => {
                            return (
                                <Table.Row id={row.id} columns={columns}>
                                    {(column: any) => (
                                        <Table.Cell className={`${column?.className || ""} ${column.id === "actions" ? "whitespace-nowrap" : ""}`.trim()}>
                                            {column.id === "item" ? (
                                                <div>
                                                    <div className="text-sm font-semibold text-primary">{row?.item?.name || "-"}</div>
                                                    {row?.conditionNotes ? <div className="text-xs text-tertiary">{row.conditionNotes}</div> : null}
                                                </div>
                                            ) : column.id === "event" ? (
                                                <div>
                                                    <div className="text-sm text-primary">{row?.booking?.eventTitle || row?.eventTitle || "-"}</div>
                                                    <div className="text-xs text-tertiary">{formatDate(row?.booking?.eventDate || row?.eventDate)}</div>
                                                </div>
                                            ) : column.id === "booking" ? (
                                                <button
                                                    type="button"
                                                    onClick={() => row?.booking?.id && navigate(`/photography/booking/view/${row.booking.id}`)}
                                                    className="text-left text-sm text-primary hover:underline"
                                                >
                                                    {row?.booking?.bookingNumber || "-"}
                                                </button>
                                            ) : column.id === "head" ? (
                                                <div>
                                                    <div className="text-sm text-primary">{row?.headCrew?.name || "-"}</div>
                                                    {row?.assignedBy?.name ? <div className="text-xs text-tertiary">by {row.assignedBy.name}</div> : null}
                                                </div>
                                            ) : column.id === "qty" ? (
                                                <span className="text-sm text-primary">
                                                    {row?.returnedQty || row?.returnedQty === 0 ? `${row?.returnedQty ?? 0}/` : ""}
                                                    {row?.assignedQty ?? 0}
                                                </span>
                                            ) : column.id === "assignedAt" ? (
                                                <span className="text-sm text-tertiary">{formatDate(row?.assignedAt)}</span>
                                            ) : column.id === "status" ? (
                                                <Badge size="sm" color={statusTone[String(row?.status)] || "brand"}>
                                                    {statusLabel(row?.status)}
                                                </Badge>
                                            ) : (
                                                <div className="flex w-full items-center justify-end gap-1.5">
                                                    {canManage && row?.status === "assigned" ? (
                                                        <>
                                                            <Button size="sm" color="primary" onClick={() => openReceive(row)}>
                                                                Receive
                                                            </Button>
                                                            <ButtonUtility tooltip="Cancel hand-out" onClick={() => cancelRow(row)} color="error" />
                                                        </>
                                                    ) : null}
                                                    {canManage && (row?.status === "damaged" || row?.status === "lost") ? (
                                                        <Button size="sm" color="secondary" onClick={() => markRepaired(row)}>
                                                            Mark Repaired
                                                        </Button>
                                                    ) : null}
                                                </div>
                                            )}
                                        </Table.Cell>
                                    )}
                                </Table.Row>
                            );
                        }}
                    </StickyTable>
                )}
                <CompactPagination
                    page={page}
                    limit={limit}
                    itemCount={pagedRows.length}
                    totalCount={totalRecords}
                    pageSizeOptions={[10, 25, 50]}
                    onPageChange={(nextPage) => setPage(Math.min(totalPages, Math.max(1, nextPage)))}
                    onLimitChange={(nextLimit) => {
                        setLimit(nextLimit);
                        setPage(1);
                    }}
                />
            </TableCard.Root>

            <ModalOverlay isOpen={Boolean(receiveTarget)} onOpenChange={(open) => !open && setReceiveTarget(null)} isDismissable>
                <Modal className="w-full max-w-lg rounded-xl bg-primary p-0 shadow-xl ring-1 ring-secondary">
                    <Dialog>
                        {({ close }) => (
                            <div className="space-y-4 p-4">
                                <h3 className="text-base font-semibold">Receive "{receiveTarget?.item?.name}"</h3>
                                <div className="text-sm text-tertiary">
                                    Outstanding: {outstandingText(receiveTarget)} · Event: {receiveTarget?.booking?.eventTitle || "-"} · Head: {receiveTarget?.headCrew?.name || "-"}
                                </div>
                                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                                    <Input
                                        label="Units Returned *"
                                        type="number"
                                        value={receiveForm.returnedQty}
                                        onChange={(value) => setReceiveForm((prev) => ({ ...prev, returnedQty: String(value) }))}
                                    />
                                    <Select
                                        label="Condition"
                                        selectedKey={receiveForm.status}
                                        onSelectionChange={(key) => setReceiveForm((prev) => ({ ...prev, status: String(key) }))}
                                        items={[
                                            { id: "returned", label: "Good (back in stock)" },
                                            { id: "damaged", label: "Damaged" },
                                            { id: "lost", label: "Lost" },
                                        ]}
                                    >
                                        {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
                                    </Select>
                                </div>
                                <TextArea
                                    label="Condition Notes"
                                    value={receiveForm.conditionNotes}
                                    onChange={(value) => setReceiveForm((prev) => ({ ...prev, conditionNotes: String(value) }))}
                                    placeholder="Scratches, missing caps, etc."
                                    rows={3}
                                />
                                {receiveForm.status !== "returned" ? (
                                    <div className="rounded border border-warning-solid bg-warning-bg px-3 py-2 text-xs text-warning-text">
                                        Damaged/lost units stay out of the available stock until marked repaired.
                                    </div>
                                ) : null}
                                <div className="flex justify-end gap-2">
                                    <Button
                                        color="secondary"
                                        onClick={() => {
                                            setReceiveTarget(null);
                                            close();
                                        }}
                                    >
                                        Cancel
                                    </Button>
                                    <Button color="primary" onClick={submitReceive} isDisabled={savingReceive}>
                                        {savingReceive ? "Saving..." : "Receive"}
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

const outstandingText = (row: any) => {
    const outstanding = Math.max(0, Number(row?.assignedQty || 0) - Number(row?.returnedQty || 0));
    return `${outstanding} of ${row?.assignedQty ?? 0}`;
};
