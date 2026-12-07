import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { DefaultLayout } from "@/layouts/DefaultLayout";
import { TableCard } from "@/components/application/table/table";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { Select } from "@/components/base/select/select";
import { TextArea } from "@/components/base/textarea/textarea";
import { useStoreSnackbar } from "@/store/snackbar";
import { createPhotographyInventoryItem, getPhotographyInventoryItemById, updatePhotographyInventoryItemById } from "@/utils/services/photographyInventoryService";
import { INVENTORY_CATEGORIES, categoryLabel } from "@/pages/photography/inventory";

type FormState = {
    name: string;
    category: string;
    brand: string;
    model: string;
    serialNo: string;
    totalQty: string;
    purchaseDate: string;
    purchasePrice: string;
    notes: string;
};

const emptyForm: FormState = {
    name: "",
    category: "camera",
    brand: "",
    model: "",
    serialNo: "",
    totalQty: "1",
    purchaseDate: "",
    purchasePrice: "0",
    notes: "",
};

export default function PhotographyInventoryFormPage({ mode }: { mode: "add" | "edit" }) {
    const navigate = useNavigate();
    const params = useParams();
    const { showSnackbar } = useStoreSnackbar();
    const id = String(params.id || "");
    const [loading, setLoading] = useState(mode === "edit");
    const [saving, setSaving] = useState(false);
    const [form, setForm] = useState<FormState>(emptyForm);
    const [errors, setErrors] = useState<Record<string, string>>({});

    useEffect(() => {
        const run = async () => {
            if (mode !== "edit" || !id) {
                setLoading(false);
                return;
            }
            setLoading(true);
            try {
                const response: any = await getPhotographyInventoryItemById(id);
                const data = response?.data ?? response;
                setForm({
                    name: String(data?.name || ""),
                    category: String(data?.category || "other"),
                    brand: String(data?.brand || ""),
                    model: String(data?.model || ""),
                    serialNo: String(data?.serialNo || ""),
                    totalQty: String(data?.totalQty ?? 1),
                    purchaseDate: data?.purchaseDate ? String(data.purchaseDate).slice(0, 10) : "",
                    purchasePrice: String(data?.purchasePrice ?? 0),
                    notes: String(data?.notes || ""),
                });
            } catch (error: any) {
                showSnackbar({ title: "Error", description: error?.error?.message || error?.message || "Failed to load item", color: "danger" });
            } finally {
                setLoading(false);
            }
        };
        run();
    }, [mode, id, showSnackbar]);

    const validate = () => {
        const next: Record<string, string> = {};
        if (!form.name.trim()) next.name = "Item name is required";
        const qty = Number(form.totalQty || 0);
        if (!Number.isFinite(qty) || qty < 1) next.totalQty = "Quantity must be at least 1";
        setErrors(next);
        return !Object.keys(next).length;
    };

    const save = async () => {
        if (!validate()) return;
        setSaving(true);
        try {
            const payload = {
                name: form.name.trim(),
                category: form.category,
                brand: form.brand.trim(),
                model: form.model.trim(),
                serialNo: form.serialNo.trim(),
                totalQty: Number(form.totalQty || 1),
                purchaseDate: form.purchaseDate || undefined,
                purchasePrice: Number(form.purchasePrice || 0),
                notes: form.notes.trim(),
            };
            if (mode === "edit") {
                await updatePhotographyInventoryItemById(id, payload);
                showSnackbar({ title: "Success", description: "Inventory item updated", color: "success" });
                navigate(`/photography/inventory/view/${id}`);
            } else {
                await createPhotographyInventoryItem(payload);
                showSnackbar({ title: "Success", description: "Inventory item created", color: "success" });
                navigate("/photography/inventory");
            }
        } catch (error: any) {
            showSnackbar({ title: "Error", description: error?.error?.message || error?.message || "Failed to save item", color: "danger" });
        } finally {
            setSaving(false);
        }
    };

    return (
        <DefaultLayout>
            <TableCard.Root>
                <TableCard.Header title={mode === "edit" ? "Edit Inventory Item" : "Add Inventory Item"} />
                <div className="space-y-4 bg-primary px-4 py-5 md:px-6">
                    {loading ? (
                        <div className="text-sm text-tertiary">Loading...</div>
                    ) : (
                        <>
                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                <Input
                                    label="Item Name *"
                                    value={form.name}
                                    onChange={(value) => setForm((prev) => ({ ...prev, name: String(value) }))}
                                    hint={errors.name}
                                    isInvalid={Boolean(errors.name)}
                                    placeholder="e.g. Sony A7 IV Body"
                                />
                                <Select
                                    label="Category"
                                    selectedKey={form.category}
                                    onSelectionChange={(key) => setForm((prev) => ({ ...prev, category: String(key) }))}
                                    items={INVENTORY_CATEGORIES.map((category) => ({ id: category, label: categoryLabel(category) }))}
                                >
                                    {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
                                </Select>
                                <Input label="Brand" value={form.brand} onChange={(value) => setForm((prev) => ({ ...prev, brand: String(value) }))} placeholder="e.g. Sony" />
                                <Input label="Model" value={form.model} onChange={(value) => setForm((prev) => ({ ...prev, model: String(value) }))} placeholder="e.g. ILCE-7M4" />
                                <Input label="Serial No" value={form.serialNo} onChange={(value) => setForm((prev) => ({ ...prev, serialNo: String(value) }))} />
                                <Input
                                    label="Total Quantity *"
                                    type="number"
                                    value={form.totalQty}
                                    onChange={(value) => setForm((prev) => ({ ...prev, totalQty: String(value) }))}
                                    hint={errors.totalQty || "Units of this item owned. Cannot go below units currently assigned."}
                                    isInvalid={Boolean(errors.totalQty)}
                                />
                                <Input
                                    label="Purchase Date"
                                    type="date"
                                    value={form.purchaseDate}
                                    onChange={(value) => setForm((prev) => ({ ...prev, purchaseDate: String(value) }))}
                                />
                                <Input
                                    label="Purchase Price (INR)"
                                    type="number"
                                    value={form.purchasePrice}
                                    onChange={(value) => setForm((prev) => ({ ...prev, purchasePrice: String(value) }))}
                                />
                            </div>
                            <TextArea label="Notes" value={form.notes} onChange={(value) => setForm((prev) => ({ ...prev, notes: String(value) }))} placeholder="Accessories bundled, storage location, etc." />
                            <div className="flex gap-2">
                                <Button color="secondary" onClick={() => navigate("/photography/inventory")}>
                                    Back
                                </Button>
                                <Button color="primary" onClick={save} isDisabled={saving}>
                                    {saving ? "Saving..." : mode === "edit" ? "Update Item" : "Create Item"}
                                </Button>
                            </div>
                        </>
                    )}
                </div>
            </TableCard.Root>
        </DefaultLayout>
    );
}
