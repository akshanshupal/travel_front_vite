import { useEffect, useState } from "react";
import { DefaultLayout } from "@/layouts/DefaultLayout";
import { TableCard } from "@/components/application/table/table";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { Label } from "@/components/base/input/label";
import { TextArea } from "@/components/base/textarea/textarea";
import { FileUploadDropZone } from "@/components/application/file-upload/file-upload-base";
import { useStoreSnackbar } from "@/store/snackbar";
import { getFileUploadUrl } from "@/utils/services/fileService";
import {
    getPhotographyCompanyInfo,
    savePhotographyCompanyInfo,
    type PhotographyCompanyInfo,
} from "@/utils/services/photographyCompanyInfoService";

const emptyForm: PhotographyCompanyInfo = {
    name: "",
    gst: "",
    address: "",
    location: "",
    logo: "",
    favicon: "",
};

/** Uploads a freshly picked file and returns its stored URL; passes strings through. */
const uploadFile = async (file: File | string) => {
    if (!file || typeof file === "string") return file;
    const fd = new FormData();
    fd.append("fmFile", file, file.name);
    const res: any = await getFileUploadUrl(fd);
    if (res?.error) throw new Error(typeof res.error === "string" ? res.error : "File upload failed");
    // The upload endpoint answers with a bare URL string; some variants wrap it.
    if (typeof res === "string") return res;
    return String(res?.data || res?.url || res?.location || "");
};

export default function PhotographyCompanyInfoPage() {
    const { showSnackbar } = useStoreSnackbar();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [form, setForm] = useState<PhotographyCompanyInfo>(emptyForm);

    // Picked files are kept aside until save, so the preview can show them instantly.
    const [logoFile, setLogoFile] = useState<File | null>(null);
    const [faviconFile, setFaviconFile] = useState<File | null>(null);

    useEffect(() => {
        const run = async () => {
            setLoading(true);
            try {
                const response: any = await getPhotographyCompanyInfo();
                const data = response?.data ?? response;
                setForm({
                    name: String(data?.name || ""),
                    gst: String(data?.gst || ""),
                    address: String(data?.address || ""),
                    location: String(data?.location || ""),
                    logo: String(data?.logo || ""),
                    favicon: String(data?.favicon || ""),
                });
            } catch (error: any) {
                showSnackbar({
                    title: "Error",
                    description: error?.error?.message || error?.message || "Failed to load photography company info",
                    color: "danger",
                });
            } finally {
                setLoading(false);
            }
        };
        run();
    }, [showSnackbar]);

    const save = async () => {
        const next: Record<string, string> = {};
        if (!form.name.trim()) next.name = "Company name is required";
        if (form.gst.trim() && !/^[0-9A-Z]{15}$/i.test(form.gst.trim())) next.gst = "GSTIN should be 15 characters";
        setErrors(next);
        if (Object.keys(next).length) return;

        setSaving(true);
        try {
            const logo = await uploadFile(logoFile ?? form.logo);
            const favicon = await uploadFile(faviconFile ?? form.favicon);
            // Never overwrite a saved image with an empty string because an upload failed.
            if (logoFile && !logo) throw new Error("Logo upload failed — please try again");
            if (faviconFile && !favicon) throw new Error("Favicon upload failed — please try again");
            const payload = {
                name: form.name.trim(),
                gst: form.gst.trim().toUpperCase(),
                address: form.address.trim(),
                location: form.location.trim(),
                logo: String(logo || ""),
                favicon: String(favicon || ""),
            };
            await savePhotographyCompanyInfo(payload);
            setForm(payload);
            setLogoFile(null);
            setFaviconFile(null);
            showSnackbar({ title: "Success", description: "Photography company info saved", color: "success" });
        } catch (error: any) {
            showSnackbar({
                title: "Error",
                description: error?.error?.message || error?.message || "Failed to save photography company info",
                color: "danger",
            });
        } finally {
            setSaving(false);
        }
    };

    const logoPreview = logoFile ? URL.createObjectURL(logoFile) : form.logo;
    const faviconPreview = faviconFile ? URL.createObjectURL(faviconFile) : form.favicon;

    return (
        <DefaultLayout>
            <TableCard.Root>
                <TableCard.Header
                    title="Photography Company Info"
                    contentTrailing={
                        <Button color="primary" onClick={save} isDisabled={saving || loading}>
                            {saving ? "Saving..." : "Save"}
                        </Button>
                    }
                />
                <div className="space-y-5 bg-primary px-4 py-5 md:px-6">
                    <p className="text-sm text-tertiary">
                        These details are used in the photography e-mails and WhatsApp messages. They are kept separately from
                        the main company configuration.
                    </p>

                    {loading ? (
                        <div className="text-sm text-tertiary">Loading...</div>
                    ) : (
                        <>
                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                <Input
                                    label="Company Name *"
                                    value={form.name}
                                    onChange={(value) => setForm((prev) => ({ ...prev, name: String(value) }))}
                                    hint={errors.name}
                                    isInvalid={Boolean(errors.name)}
                                    placeholder="Capturing Moments"
                                />
                                <Input
                                    label="GST"
                                    value={form.gst}
                                    onChange={(value) => setForm((prev) => ({ ...prev, gst: String(value) }))}
                                    hint={errors.gst || "15-character GSTIN"}
                                    isInvalid={Boolean(errors.gst)}
                                    placeholder="09ABCDE1234F1Z5"
                                />
                            </div>

                            <TextArea
                                label="Address"
                                value={form.address}
                                onChange={(value) => setForm((prev) => ({ ...prev, address: String(value) }))}
                                rows={3}
                                placeholder="Street, city, state, PIN"
                            />

                            <Input
                                label="Location"
                                value={form.location}
                                onChange={(value) => setForm((prev) => ({ ...prev, location: String(value) }))}
                                placeholder="e.g. Noida, Uttar Pradesh"
                            />

                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                <div className="flex flex-col gap-2">
                                    <Label>Logo</Label>
                                    <FileUploadDropZone
                                        onDropFiles={(files) => setLogoFile(files[0] || null)}
                                        allowsMultiple={false}
                                        accept="image/*"
                                    />
                                    {logoFile ? (
                                        <span className="text-xs text-tertiary">Selected: {logoFile.name}</span>
                                    ) : form.logo ? (
                                        <span className="text-xs text-tertiary">Uploaded</span>
                                    ) : null}
                                    {logoPreview ? (
                                        <div className="mt-1 inline-block rounded-lg border border-secondary bg-secondary p-3">
                                            <img src={logoPreview} alt="Logo preview" className="block h-auto max-h-24 w-auto max-w-[200px]" />
                                        </div>
                                    ) : null}
                                </div>

                                <div className="flex flex-col gap-2">
                                    <Label>Favicon</Label>
                                    <FileUploadDropZone
                                        onDropFiles={(files) => setFaviconFile(files[0] || null)}
                                        allowsMultiple={false}
                                        accept="image/*"
                                    />
                                    {faviconFile ? (
                                        <span className="text-xs text-tertiary">Selected: {faviconFile.name}</span>
                                    ) : form.favicon ? (
                                        <span className="text-xs text-tertiary">Uploaded</span>
                                    ) : null}
                                    {faviconPreview ? (
                                        <div className="mt-1 inline-block rounded-lg border border-secondary bg-secondary p-3">
                                            <img src={faviconPreview} alt="Favicon preview" className="block size-10 rounded" />
                                        </div>
                                    ) : null}
                                </div>
                            </div>
                        </>
                    )}
                </div>
            </TableCard.Root>
        </DefaultLayout>
    );
}
