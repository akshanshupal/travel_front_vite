import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { DefaultLayout } from "@/layouts/DefaultLayout";
import { CompactPagination } from "@/components/application/pagination/pagination";
import { StickyTable, Table, TableCard } from "@/components/application/table/table";
import { Badge } from "@/components/base/badges/badges";
import { ButtonUtility } from "@/components/base/buttons/button-utility";
import { Input } from "@/components/base/input/input";
import { Button } from "@/components/base/buttons/button";
import { getPhotographyCrew } from "@/utils/services/photographyCrewService";
import { Edit01, Eye, Plus, RefreshCw01, SearchLg } from "@untitledui/icons";

// Only roles a person is assigned to. Drone and gimbal are equipment add-ons —
// any photographer or videographer can operate them, so they carry a required count
// but never their own crew assignment row.
export const CREW_ROLES = ["photographer", "videographer"] as const;
export type CrewRole = (typeof CREW_ROLES)[number];

/** Equipment add-on requirement keys (quantity only, no operator). */
export const EQUIPMENT_ADDONS = ["drone", "gimbal"] as const;
export type EquipmentAddon = (typeof EQUIPMENT_ADDONS)[number];

/** Every requirement key, crew first then add-ons. */
export const REQUIREMENT_KEYS = [...CREW_ROLES, ...EQUIPMENT_ADDONS] as const;

export const roleLabel = (role: string) => {
    const labels: Record<string, string> = {
        photographer: "Photographer",
        videographer: "Videographer",
        drone: "Drone",
        gimbal: "Gimbal",
    };
    return labels[String(role || "").toLowerCase()] || String(role || "-");
};

export const employmentLabel = (type: string) => {
    const labels: Record<string, string> = { permanent: "Permanent", outsourced: "Outsourced" };
    return labels[String(type || "").toLowerCase()] || String(type || "-");
};

export const normalizeRoles = (roles: unknown): string[] => {
    if (Array.isArray(roles)) return roles.map((role) => String(role || "").toLowerCase()).filter((role) => (CREW_ROLES as readonly string[]).includes(role));
    if (typeof roles === "string" && roles) return roles.split(",").map((role) => role.trim().toLowerCase()).filter((role) => (CREW_ROLES as readonly string[]).includes(role));
    return [];
};

export default function PhotographyCrewPage() {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [crew, setCrew] = useState<any[]>([]);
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

    const fetchCrew = async () => {
        setLoading(true);
        setLoadError(null);
        try {
            const response: any = await getPhotographyCrew({ limit: "all" });
            const resolved = response?.data ?? response;
            const list = Array.isArray(resolved?.data) ? resolved.data : Array.isArray(resolved) ? resolved : [];
            setCrew(list);
        } catch (error: any) {
            setCrew([]);
            setLoadError(error?.error?.message || error?.message || "Failed to load crew");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCrew();
    }, [refreshTick]);

    const filteredCrew = useMemo(() => {
        const q = String(debouncedSearch || "").toLowerCase().trim();
        if (!q) return crew;
        return crew.filter((item) => {
            const name = String(item?.name || "").toLowerCase();
            const phone = String(item?.phone || "").toLowerCase();
            const email = String(item?.email || "").toLowerCase();
            const roles = normalizeRoles(item?.roles).map(roleLabel).join(" ").toLowerCase();
            const employmentType = String(item?.employmentType || "").toLowerCase();
            return name.includes(q) || phone.includes(q) || email.includes(q) || roles.includes(q) || employmentType.includes(q);
        });
    }, [crew, debouncedSearch]);

    const totalRecords = filteredCrew.length;
    const totalPages = Math.max(1, Math.ceil(totalRecords / limit));
    const pagedCrew = useMemo(() => {
        const start = (page - 1) * limit;
        return filteredCrew.slice(start, start + limit);
    }, [filteredCrew, limit, page]);

    const columns = [
        { id: "name", name: "Name", widthRatio: 20, minWidth: 170 },
        { id: "roles", name: "Roles", widthRatio: 22, minWidth: 220 },
        { id: "employmentType", name: "Type", widthRatio: 12, minWidth: 110 },
        { id: "phone", name: "Phone", widthRatio: 14, minWidth: 140 },
        { id: "whatsappNumber", name: "WhatsApp", widthRatio: 14, minWidth: 140 },
        { id: "email", name: "Email", widthRatio: 18, minWidth: 180 },
        { id: "actions", name: "Actions", widthRatio: 10, minWidth: 90, className: "pr-4 pl-4 whitespace-nowrap" },
    ] as { id: string; name: string; className?: string; widthRatio?: number; minWidth?: number }[];

    return (
        <DefaultLayout>
            <div>
                <TableCard.Root className="w-full">
                    <TableCard.Header
                        title="Photography - Crew"
                        badge={loading ? "..." : totalRecords}
                        contentTrailing={
                            <Button size="sm" color="primary" iconLeading={Plus} onClick={() => navigate("/photography/crew/add")}>
                                Add Crew Member
                            </Button>
                        }
                    />
                    <div className="border-b border-secondary bg-primary px-4 py-4 md:px-6">
                        <div className="flex flex-col gap-3 justify-between md:flex-row md:items-center">
                            <Input
                                placeholder="Search name, role, phone, email"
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
                            ariaLabel="Photography crew"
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
                        <StickyTable ariaLabel="Photography crew" columns={columns} items={pagedCrew} loading={loading}>
                            {(item) => (
                                <Table.Row id={item.id} columns={columns}>
                                    {(column) => (
                                        <Table.Cell className={`${column?.className || ""} ${column.id === "actions" ? "whitespace-nowrap" : ""}`.trim()}>
                                            {column.id === "name" ? (
                                                <button
                                                    type="button"
                                                    onClick={() => navigate(`/photography/crew/view/${item.id}`)}
                                                    className="text-left text-sm font-semibold text-primary hover:underline"
                                                >
                                                    {item?.name || "-"}
                                                </button>
                                            ) : column.id === "roles" ? (
                                                <div className="flex flex-wrap gap-1">
                                                    {normalizeRoles(item?.roles).map((role) => (
                                                        <Badge key={role} size="sm" color="brand">
                                                            {roleLabel(role)}
                                                        </Badge>
                                                    ))}
                                                    {!normalizeRoles(item?.roles).length && <span className="text-sm text-tertiary">-</span>}
                                                </div>
                                            ) : column.id === "employmentType" ? (
                                                <Badge size="sm" color={String(item?.employmentType) === "outsourced" ? "warning" : "success"}>
                                                    {employmentLabel(item?.employmentType)}
                                                </Badge>
                                            ) : column.id === "phone" ? (
                                                <span className="text-sm text-tertiary">{item?.phone || "-"}</span>
                                            ) : column.id === "whatsappNumber" ? (
                                                <span className="text-sm text-tertiary">{item?.whatsappNumber || "-"}</span>
                                            ) : column.id === "email" ? (
                                                <span className="text-sm text-tertiary">{item?.email || "-"}</span>
                                            ) : (
                                                <div className="flex w-full items-center justify-end gap-1.5">
                                                    <ButtonUtility
                                                        tooltip="View"
                                                        tooltipPlacement="bottom"
                                                        icon={Eye}
                                                        onClick={() => navigate(`/photography/crew/view/${item.id}`)}
                                                        color="brand"
                                                    />
                                                    <ButtonUtility
                                                        tooltip="Edit"
                                                        tooltipPlacement="bottom"
                                                        icon={Edit01}
                                                        onClick={() => navigate(`/photography/crew/edit/${item.id}`)}
                                                        color="warning"
                                                    />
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
                        itemCount={pagedCrew.length}
                        totalCount={filteredCrew.length}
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
