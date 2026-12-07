import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { DefaultLayout } from "@/layouts/DefaultLayout";
import { TableCard } from "@/components/application/table/table";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { Select } from "@/components/base/select/select";
import { Checkbox } from "@/components/base/checkbox/checkbox";
import { FileUploadDropZone } from "@/components/application/file-upload/file-upload-base";
import { useStoreSnackbar } from "@/store/snackbar";
import { createPhotographyCrew, getPhotographyCrewById, updatePhotographyCrewById } from "@/utils/services/photographyCrewService";
import { getFileUploadUrl } from "@/utils/services/fileService";
import { CREW_ROLES, employmentLabel, roleLabel } from "@/pages/photography/crew";

type CrewFormState = {
    name: string;
    phone: string;
    whatsappNumber: string;
    email: string;
    roles: string[];
    employmentType: string;
    defaultRate: string;
    aadhaarDoc: File | string | null;
    panDoc: File | string | null;
    voterIdDoc: File | string | null;
    drivingLicenseDoc: File | string | null;
    notes: string;
};

const emptyForm: CrewFormState = {
    name: "",
    phone: "",
    whatsappNumber: "",
    email: "",
    roles: [],
    employmentType: "permanent",
    defaultRate: "0",
    aadhaarDoc: null,
    panDoc: null,
    voterIdDoc: null,
    drivingLicenseDoc: null,
    notes: "",
};

const IDENTITY_DOCS: { key: "aadhaarDoc" | "panDoc" | "voterIdDoc" | "drivingLicenseDoc"; label: string; accept: string }[] = [
    { key: "aadhaarDoc", label: "Aadhaar Card", accept: "image/*,.pdf" },
    { key: "panDoc", label: "PAN Card", accept: "image/*,.pdf" },
    { key: "voterIdDoc", label: "Voter ID Card", accept: "image/*,.pdf" },
    { key: "drivingLicenseDoc", label: "Driving License", accept: "image/*,.pdf" },
];

export default function PhotographyCrewFormPage({ mode }: { mode: "add" | "edit" }) {
    const navigate = useNavigate();
    const params = useParams();
    const { showSnackbar } = useStoreSnackbar();
    const id = String(params.id || "");
    const [loading, setLoading] = useState(mode === "edit");
    const [saving, setSaving] = useState(false);
    const [form, setForm] = useState<CrewFormState>(emptyForm);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [docEnabled, setDocEnabled] = useState<Record<string, boolean>>({});

    useEffect(() => {
        const run = async () => {
            if (mode !== "edit" || !id) {
                setLoading(false);
                return;
            }
            setLoading(true);
            try {
                const response: any = await getPhotographyCrewById(id);
                const data = response?.data ?? response;
                setForm({
                    name: String(data?.name || ""),
                    phone: String(data?.phone || ""),
                    whatsappNumber: String(data?.whatsappNumber || ""),
                    email: String(data?.email || ""),
                    roles: Array.isArray(data?.roles) ? data.roles.map((role: any) => String(role)) : [],
                    employmentType: String(data?.employmentType || "permanent"),
                    defaultRate: String(data?.defaultRate ?? 0),
                    aadhaarDoc: data?.aadhaarDoc ? String(data.aadhaarDoc) : null,
                    panDoc: data?.panDoc ? String(data.panDoc) : null,
                    voterIdDoc: data?.voterIdDoc ? String(data.voterIdDoc) : null,
                    drivingLicenseDoc: data?.drivingLicenseDoc ? String(data.drivingLicenseDoc) : null,
                    notes: String(data?.notes || ""),
                });
                setDocEnabled({
                    aadhaarDoc: Boolean(data?.aadhaarDoc),
                    panDoc: Boolean(data?.panDoc),
                    voterIdDoc: Boolean(data?.voterIdDoc),
                    drivingLicenseDoc: Boolean(data?.drivingLicenseDoc),
                });
            } catch (error: any) {
                showSnackbar({
                    title: "Error",
                    description: error?.error?.message || error?.message || "Failed to load crew member",
                    color: "danger",
                });
            } finally {
                setLoading(false);
            }
        };
        run();
    }, [mode, id, showSnackbar]);

    const toggleRole = (role: string) => {
        setForm((prev) => ({
            ...prev,
            roles: prev.roles.includes(role) ? prev.roles.filter((entry) => entry !== role) : [...prev.roles, role],
        }));
    };

    const validate = () => {
        const next: Record<string, string> = {};
        if (!form.name.trim()) next.name = "Name is required";
        if (!form.roles.length) next.roles = "Select at least one role";
        if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) next.email = "Enter a valid email";
        setErrors(next);
        return !Object.keys(next).length;
    };

    const save = async () => {
        if (!validate()) return;
        setSaving(true);
        try {
            const payload = {
                name: form.name.trim(),
                phone: form.phone.trim(),
                whatsappNumber: form.whatsappNumber.trim(),
                email: form.email.trim(),
                roles: form.roles,
                employmentType: form.employmentType,
                defaultRate: Number(form.defaultRate || 0),
                notes: form.notes.trim(),
            };

            const uploadDoc = async (key: keyof CrewFormState, fileOrUrl: File | string | null) => {
                if (!docEnabled[String(key)]) return null;
                if (!fileOrUrl || typeof fileOrUrl === "string") return fileOrUrl;
                const fd = new FormData();
                fd.append("fmFile", fileOrUrl, fileOrUrl.name);
                const res = await getFileUploadUrl(fd);
                return res?.data || res?.url || res;
            };

            try {
                const finalPayload = {
                    ...payload,
                    aadhaarDoc: await uploadDoc("aadhaarDoc", form.aadhaarDoc),
                    panDoc: await uploadDoc("panDoc", form.panDoc),
                    voterIdDoc: await uploadDoc("voterIdDoc", form.voterIdDoc),
                    drivingLicenseDoc: await uploadDoc("drivingLicenseDoc", form.drivingLicenseDoc),
                };
                if (mode === "edit") {
                    await updatePhotographyCrewById(id, finalPayload);
                    showSnackbar({ title: "Success", description: "Crew member updated successfully", color: "success" });
                    navigate(`/photography/crew/view/${id}`);
                } else {
                    await createPhotographyCrew(finalPayload);
                    showSnackbar({ title: "Success", description: "Crew member created successfully", color: "success" });
                    navigate("/photography/crew");
                }
            } catch (uploadError: any) {
                showSnackbar({
                    title: "Error",
                    description: uploadError?.error?.message || uploadError?.message || "Failed to upload identity documents",
                    color: "danger",
                });
                setSaving(false);
                return;
            }
        } catch (error: any) {
            showSnackbar({
                title: "Error",
                description: error?.error?.message || error?.message || "Failed to save crew member",
                color: "danger",
            });
        } finally {
            setSaving(false);
        }
    };

    return (
        <DefaultLayout>
            <TableCard.Root>
                <TableCard.Header title={mode === "edit" ? "Edit Crew Member" : "Add Crew Member"} />
                <div className="space-y-4 bg-primary px-4 py-5 md:px-6">
                    {loading ? (
                        <div className="text-sm text-tertiary">Loading...</div>
                    ) : (
                        <>
                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                <Input
                                    label="Name *"
                                    value={form.name}
                                    onChange={(value) => setForm((prev) => ({ ...prev, name: String(value) }))}
                                    hint={errors.name}
                                    isInvalid={Boolean(errors.name)}
                                />
                                <Select
                                    label="Employment Type"
                                    selectedKey={form.employmentType}
                                    onSelectionChange={(key) => setForm((prev) => ({ ...prev, employmentType: String(key) }))}
                                    items={[
                                        { id: "permanent", label: employmentLabel("permanent") },
                                        { id: "outsourced", label: employmentLabel("outsourced") },
                                    ]}
                                >
                                    {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
                                </Select>
                                <Input label="Phone" value={form.phone} onChange={(value) => setForm((prev) => ({ ...prev, phone: String(value) }))} />
                                <Input
                                    label="WhatsApp Number"
                                    value={form.whatsappNumber}
                                    onChange={(value) => setForm((prev) => ({ ...prev, whatsappNumber: String(value) }))}
                                />
                                <Input
                                    label="Email"
                                    type="email"
                                    value={form.email}
                                    onChange={(value) => setForm((prev) => ({ ...prev, email: String(value) }))}
                                    hint={errors.email}
                                    isInvalid={Boolean(errors.email)}
                                />
                                <Input
                                    label="Default Rate (INR)"
                                    type="number"
                                    value={form.defaultRate}
                                    onChange={(value) => setForm((prev) => ({ ...prev, defaultRate: String(value) }))}
                                />
                            </div>
                            <div className="space-y-2">
                                <div className="text-sm font-medium text-primary">Identity Documents</div>
                                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                    {IDENTITY_DOCS.map(({ key, label, accept }) => {
                                        const enabled = Boolean(docEnabled[key]);
                                        return (
                                            <div key={key} className="flex flex-col gap-2">
                                                <Checkbox
                                                    label={label}
                                                    isSelected={enabled}
                                                    onChange={() => {
                                                        setDocEnabled((prev) => ({ ...prev, [key]: !prev[key] }));
                                                        if (enabled) setForm((prev) => ({ ...prev, [key]: null }));
                                                    }}
                                                />
                                                {enabled && (
                                                    <>
                                                        <FileUploadDropZone
                                                            onDropFiles={(files) => setForm((prev) => ({ ...prev, [key]: files[0] || null }))}
                                                            allowsMultiple={false}
                                                            accept={accept}
                                                        />
                                                        {form[key] && typeof form[key] !== "string" && <span className="text-xs text-tertiary">Selected: {(form[key] as File).name}</span>}
                                                        {form[key] && typeof form[key] === "string" && <span className="text-xs text-tertiary">Uploaded: {form[key]}</span>}
                                                    </>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                            <div className="space-y-2">
                                <div className="text-sm font-medium text-primary">
                                    Roles <span className="text-error">*</span>
                                </div>
                                <div className="flex flex-wrap gap-4">
                                    {CREW_ROLES.map((role) => (
                                        <Checkbox key={role} label={roleLabel(role)} isSelected={form.roles.includes(role)} onChange={() => toggleRole(role)} />
                                    ))}
                                </div>
                                {/* Drone/gimbal are equipment, not roles — note them here if a member operates them. */}
                                <p className="text-xs text-tertiary">Drone and gimbal are equipment add-ons issued per event; mention operating them in Notes.</p>
                                {errors.roles ? <div className="text-sm text-error">{errors.roles}</div> : null}
                            </div>
                            <Input
                                label="Notes"
                                value={form.notes}
                                onChange={(value) => setForm((prev) => ({ ...prev, notes: String(value) }))}
                                placeholder="Any additional details"
                            />
                            <div className="flex gap-2">
                                <Button color="secondary" onClick={() => navigate("/photography/crew")}>
                                    Back
                                </Button>
                                <Button color="primary" onClick={save} isDisabled={saving}>
                                    {saving ? "Saving..." : mode === "edit" ? "Update Crew Member" : "Create Crew Member"}
                                </Button>
                            </div>
                        </>
                    )}
                </div>
            </TableCard.Root>
        </DefaultLayout>
    );
}
