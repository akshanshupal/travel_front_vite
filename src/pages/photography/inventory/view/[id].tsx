import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { DefaultLayout } from "@/layouts/DefaultLayout";
import { TableCard } from "@/components/application/table/table";
import { Badge } from "@/components/base/badges/badges";
import { Button } from "@/components/base/buttons/button";
import { getPhotographyInventoryItemById } from "@/utils/services/photographyInventoryService";
import { categoryLabel } from "@/pages/photography/inventory";

export default function PhotographyInventoryViewPage() {
    const navigate = useNavigate();
    const params = useParams();
    const id = String(params.id || "");
    const [loading, setLoading] = useState(true);
    const [item, setItem] = useState<any>(null);

    useEffect(() => {
        const run = async () => {
            if (!id) return;
            setLoading(true);
            try {
                const response: any = await getPhotographyInventoryItemById(id);
                setItem(response?.data ?? response);
            } finally {
                setLoading(false);
            }
        };
        run();
    }, [id]);

    const rows: [string, React.ReactNode][] = [
        ["Name", item?.name || "-"],
        ["Category", <Badge size="sm" color="brand">{categoryLabel(item?.category)}</Badge>],
        ["Brand / Model", [item?.brand, item?.model].filter(Boolean).join(" ") || "-"],
        ["Serial No", item?.serialNo || "-"],
        ["Stock", `${item?.availableQty ?? 0} free of ${item?.totalQty ?? 0} (${item?.assignedQty ?? 0} out)`],
        ["Purchase Date", item?.purchaseDate ? String(item.purchaseDate).slice(0, 10) : "-"],
        ["Purchase Price", `₹${Number(item?.purchasePrice || 0).toFixed(2)}`],
        ["Notes", item?.notes || "-"],
    ];

    return (
        <DefaultLayout>
            <TableCard.Root>
                <TableCard.Header
                    title="Inventory Item"
                    contentTrailing={
                        <Button color="secondary" onClick={() => navigate("/photography/inventory")}>
                            Back
                        </Button>
                    }
                />
                <div className="space-y-3 bg-primary px-4 py-5 md:px-6">
                    {loading ? (
                        <div className="text-sm text-tertiary">Loading...</div>
                    ) : (
                        rows.map(([label, value]) => (
                            <div key={label}>
                                <div className="text-xs text-tertiary">{label}</div>
                                <div className="text-sm text-primary">{value}</div>
                            </div>
                        ))
                    )}
                </div>
            </TableCard.Root>
        </DefaultLayout>
    );
}
