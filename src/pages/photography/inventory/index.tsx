import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { DefaultLayout } from "@/layouts/DefaultLayout";
import { CompactPagination } from "@/components/application/pagination/pagination";
import { StickyTable, Table, TableCard } from "@/components/application/table/table";
import { Badge } from "@/components/base/badges/badges";
import { ButtonUtility } from "@/components/base/buttons/button-utility";
import { Input } from "@/components/base/input/input";
import { Button } from "@/components/base/buttons/button";
import { getPhotographyInventoryItems } from "@/utils/services/photographyInventoryService";
import { useAccess } from "@/hooks/use-access";
import { Edit01, Eye, Plus, RefreshCw01, SearchLg, Trash01 } from "@untitledui/icons";
import { useStoreSnackbar } from "@/store/snackbar";
import { deletePhotographyInventoryItemById } from "@/utils/services/photographyInventoryService";

export const INVENTORY_CATEGORIES = ["camera", "lens", "drone", "gimbal", "lighting", "audio", "storage", "power", "accessory", "other"] as const;

export const categoryLabel = (value: string) => {
    const labels: Record<string, string> = {
        camera: "Camera",
        lens: "Lens",
        drone: "Drone",
        gimbal: "Gimbal",
        lighting: "Lighting",
        audio: "Audio",
        storage: "Storage",
        power: "Power",
        accessory: "Accessory",
        other: "Other",
    };
    return labels[String(value || "").toLowerCase()] || String(value || "-");
};

export default function PhotographyInventoryPage() {
    const navigate = useNavigate();
    const { can } = useAccess();
    const { showSnackbar } = useStoreSnackbar();
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [items, setItems] = useState<any[]>([]);
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);
    const [refreshTick, setRefreshTick] = useState(0);
    const [search, setSearch] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");

    useEffect(() => {
        const timer = window.setTimeout(() => {
            setDebouncedSearch(search);
            setPage(1);
        }, 400);
        return () => window.clearTimeout(timer);
    }, [search]);

    const fetchItems = async () => {
        setLoading(true);
        setLoadError(null);
        try {
            const response: any = await getPhotographyInventoryItems({ limit: "all" });
            const resolved = response?.data ?? response;
            const list = Array.isArray(resolved?.data) ? resolved.data : Array.isArray(resolved) ? resolved : [];
            setItems(list);
        } catch (error: any) {
            setItems([]);
            setLoadError(error?.error?.message || error?.message || "Failed to load inventory");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchItems();
    }, [refreshTick]);

    const filteredItems = useMemo(() => {
        const q = String(debouncedSearch || "").toLowerCase().trim();
        if (!q) return items;
        return items.filter((item) =>
            [item?.name, item?.brand, item?.model, item?.serialNo, categoryLabel(item?.category)]
                .map((value) => String(value || "").toLowerCase())
                .some((value) => value.includes(q)),
        );
    }, [items, debouncedSearch]);

    const removeItem = async (item: any) => {
        if (!window.confirm(`Delete "${item?.name}" from inventory?`)) return;
        try {
            await deletePhotographyInventoryItemById(item.id);
            showSnackbar({ title: "Success", description: "Inventory item deleted", color: "success" });
            fetchItems();
        } catch (error: any) {
            showSnackbar({ title: "Error", description: error?.error?.message || error?.message || "Failed to delete item", color: "danger" });
        }
    };

    const totalRecords = filteredItems.length;
    const totalPages = Math.max(1, Math.ceil(totalRecords / limit));
    const pagedItems = useMemo(() => {
        const start = (page - 1) * limit;
        return filteredItems.slice(start, start + limit);
    }, [filteredItems, limit, page]);

    const columns = [
        { id: "name", name: "Item", widthRatio: 24, minWidth: 200 },
        { id: "category", name: "Category", widthRatio: 12, minWidth: 110 },
        { id: "brandModel", name: "Brand / Model", widthRatio: 16, minWidth: 150 },
        { id: "serialNo", name: "Serial No", widthRatio: 12, minWidth: 120 },
        { id: "stock", name: "Stock", widthRatio: 14, minWidth: 130 },
        { id: "notes", name: "Notes", widthRatio: 12, minWidth: 130 },
        { id: "actions", name: "Actions", widthRatio: 10, minWidth: 110, className: "pr-4 pl-4 whitespace-nowrap" },
    ] as { id: string; name: string; className?: string; widthRatio?: number; minWidth?: number }[];

    return (
        <DefaultLayout>
            <div>
                <TableCard.Root className="w-full">
                    <TableCard.Header
                        title="Photography - Inventory"
                        badge={loading ? "..." : totalRecords}
                        contentTrailing={
                            <div className="flex gap-2">
                                <Button size="sm" color="secondary" onClick={() => navigate("/photography/inventory/assignments")}>
                                    Assignments & Receipt
                                </Button>
                                {can("photographyinventory", "add") ? (
                                    <Button size="sm" color="primary" iconLeading={Plus} onClick={() => navigate("/photography/inventory/add")}>
                                        Add Item
                                    </Button>
                                ) : null}
                            </div>
                        }
                    />
                    <div className="border-b border-secondary bg-primary px-4 py-4 md:px-6">
                        <div className="flex flex-col gap-3 justify-between md:flex-row md:items-center">
                            <Input
                                placeholder="Search name, brand, model, serial"
                                value={search}
                                onChange={(value) => setSearch(String(value))}
                                icon={SearchLg}
                                className="w-full md:w-80"
                            />
                            <ButtonUtility
                                icon={RefreshCw01}
                                onClick={() => {
                                    setSearch("");
                                    setDebouncedSearch("");
                                    setRefreshTick((prev) => prev + 1);
                                }}
                                color="secondary"
                                className="px-3"
                                tooltip="Refresh"
                            />
                        </div>
                    </div>
                    {loading ? (
                        <StickyTable
                            ariaLabel="Photography inventory"
                            columns={columns}
                            items={Array.from({ length: 5 }).map((_, i) => ({ id: `skeleton-${i}` }))}
                            loading={loading}
                        >
                            {(item) => (
                                <Table.Row id={item.id} columns={columns}>
                                    {(column) => (
                                        <Table.Cell className={`${column?.className || ""}`.trim()}>
                                            <div className="animate-pulse">
                                                <div className="h-4 w-full rounded bg-secondary" />
                                            </div>
                                        </Table.Cell>
                                    )}
                                </Table.Row>
                            )}
                        </StickyTable>
                    ) : loadError ? (
                        <div className="px-4 py-10 text-sm text-error md:px-6">{loadError}</div>
                    ) : (
                        <StickyTable ariaLabel="Photography inventory" columns={columns} items={pagedItems} loading={loading}>
                            {(item) => (
                                <Table.Row id={item.id} columns={columns}>
                                    {(column) => (
                                        <Table.Cell className={`${column?.className || ""} ${column.id === "actions" ? "whitespace-nowrap" : ""}`.trim()}>
                                            {column.id === "name" ? (
                                                <button
                                                    type="button"
                                                    onClick={() => navigate(`/photography/inventory/view/${item.id}`)}
                                                    className="text-left text-sm font-semibold text-primary hover:underline"
                                                >
                                                    {item?.name || "-"}
                                                </button>
                                            ) : column.id === "category" ? (
                                                <Badge size="sm" color="brand">
                                                    {categoryLabel(item?.category)}
                                                </Badge>
                                            ) : column.id === "brandModel" ? (
                                                <span className="text-sm text-tertiary">
                                                    {[item?.brand, item?.model].filter(Boolean).join(" ") || "-"}
                                                </span>
                                            ) : column.id === "serialNo" ? (
                                                <span className="text-sm text-tertiary">{item?.serialNo || "-"}</span>
                                            ) : column.id === "stock" ? (
                                                <div className="flex items-center gap-1.5">
                                                    <Badge size="sm" color={Number(item?.availableQty) > 0 ? "success" : "warning"}>
                                                        {item?.availableQty ?? 0}/{item?.totalQty ?? 0} free
                                                    </Badge>
                                                    {Number(item?.assignedQty) > 0 ? (
                                                        <span className="text-xs text-tertiary">{item.assignedQty} out</span>
                                                    ) : null}
                                                </div>
                                            ) : column.id === "notes" ? (
                                                <span className="text-sm text-tertiary">{item?.notes || "-"}</span>
                                            ) : (
                                                <div className="flex w-full items-center justify-end gap-1.5">
                                                    <ButtonUtility
                                                        tooltip="View"
                                                        tooltipPlacement="bottom"
                                                        icon={Eye}
                                                        onClick={() => navigate(`/photography/inventory/view/${item.id}`)}
                                                        color="brand"
                                                    />
                                                    {can("photographyinventory", "edit") ? (
                                                        <ButtonUtility
                                                            tooltip="Edit"
                                                            tooltipPlacement="bottom"
                                                            icon={Edit01}
                                                            onClick={() => navigate(`/photography/inventory/edit/${item.id}`)}
                                                            color="warning"
                                                        />
                                                    ) : null}
                                                    {can("photographyinventory", "delete") ? (
                                                        <ButtonUtility tooltip="Delete" tooltipPlacement="bottom" icon={Trash01} onClick={() => removeItem(item)} color="error" />
                                                    ) : null}
                                                </div>
                                            )}
                                        </Table.Cell>
                                    )}
                                </Table.Row>
                            )}
                        </StickyTable>
                    )}
                    <CompactPagination
                        page={page}
                        limit={limit}
                        itemCount={pagedItems.length}
                        totalCount={filteredItems.length}
                        pageSizeOptions={[10, 25, 50]}
                        onPageChange={(nextPage) => setPage(Math.min(totalPages, Math.max(1, nextPage)))}
                        onLimitChange={(nextLimit) => {
                            setLimit(nextLimit);
                            setPage(1);
                        }}
                    />
                </TableCard.Root>
            </div>
        </DefaultLayout>
    );
}
