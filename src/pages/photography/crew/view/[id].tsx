import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { DefaultLayout } from "@/layouts/DefaultLayout";
import { TableCard } from "@/components/application/table/table";
import { Badge } from "@/components/base/badges/badges";
import { Button } from "@/components/base/buttons/button";
import { getPhotographyCrewById } from "@/utils/services/photographyCrewService";
import { employmentLabel, normalizeRoles, roleLabel } from "@/pages/photography/crew";

export default function PhotographyCrewViewPage() {
    const navigate = useNavigate();
    const params = useParams();
    const id = String(params.id || "");
    const [loading, setLoading] = useState(true);
    const [crew, setCrew] = useState<any>(null);

    useEffect(() => {
        const run = async () => {
            if (!id) return;
            setLoading(true);
            try {
                const response: any = await getPhotographyCrewById(id);
                setCrew(response?.data ?? response);
            } finally {
                setLoading(false);
            }
        };
        run();
    }, [id]);

    return (
        <DefaultLayout>
            <TableCard.Root>
                <TableCard.Header
                    title="View Crew Member"
                    contentTrailing={
                        <Button color="secondary" onClick={() => navigate("/photography/crew")}>
                            Back
                        </Button>
                    }
                />
                <div className="space-y-3 bg-primary px-4 py-5 md:px-6">
                    <div>
                        <div className="text-xs text-tertiary">Name</div>
                        <div className="text-sm text-primary">{loading ? "Loading..." : crew?.name || "-"}</div>
                    </div>
                    <div>
                        <div className="text-xs text-tertiary">Roles</div>
                        <div className="mt-1 flex flex-wrap gap-1">
                            {loading ? (
                                <span className="text-sm text-tertiary">Loading...</span>
                            ) : normalizeRoles(crew?.roles).length ? (
                                normalizeRoles(crew?.roles).map((role) => (
                                    <Badge key={role} size="sm" color="brand">
                                        {roleLabel(role)}
                                    </Badge>
                                ))
                            ) : (
                                <span className="text-sm text-tertiary">-</span>
                            )}
                        </div>
                    </div>
                    <div>
                        <div className="text-xs text-tertiary">Employment Type</div>
                        <div className="mt-1">
                            {loading ? (
                                <span className="text-sm text-tertiary">Loading...</span>
                            ) : (
                                <Badge size="sm" color={String(crew?.employmentType) === "outsourced" ? "warning" : "success"}>
                                    {employmentLabel(crew?.employmentType)}
                                </Badge>
                            )}
                        </div>
                    </div>
                    <div>
                        <div className="text-xs text-tertiary">Phone Number</div>
                        <div className="text-sm text-primary">{loading ? "Loading..." : crew?.phone || "-"}</div>
                    </div>
                    <div>
                        <div className="text-xs text-tertiary">WhatsApp Number</div>
                        <div className="text-sm text-primary">{loading ? "Loading..." : crew?.whatsappNumber || "-"}</div>
                    </div>
                    <div>
                        <div className="text-xs text-tertiary">Email</div>
                        <div className="text-sm text-primary">{loading ? "Loading..." : crew?.email || "-"}</div>
                    </div>
                    <div>
                        <div className="text-xs text-tertiary">Default Rate</div>
                        <div className="text-sm text-primary">{loading ? "Loading..." : `₹${Number(crew?.defaultRate || 0).toFixed(2)}`}</div>
                    </div>
                    <div>
                        <div className="text-xs text-tertiary">Aadhaar Card</div>
                        <div className="text-sm text-primary">
                            {loading ? "Loading..." : crew?.aadhaarDoc ? <a href={String(crew.aadhaarDoc)} target="_blank" rel="noreferrer" className="text-brand underline">View Document</a> : "-"}
                        </div>
                    </div>
                    <div>
                        <div className="text-xs text-tertiary">PAN Card</div>
                        <div className="text-sm text-primary">
                            {loading ? "Loading..." : crew?.panDoc ? <a href={String(crew.panDoc)} target="_blank" rel="noreferrer" className="text-brand underline">View Document</a> : "-"}
                        </div>
                    </div>
                    <div>
                        <div className="text-xs text-tertiary">Voter ID Card</div>
                        <div className="text-sm text-primary">
                            {loading ? "Loading..." : crew?.voterIdDoc ? <a href={String(crew.voterIdDoc)} target="_blank" rel="noreferrer" className="text-brand underline">View Document</a> : "-"}
                        </div>
                    </div>
                    <div>
                        <div className="text-xs text-tertiary">Driving License</div>
                        <div className="text-sm text-primary">
                            {loading ? "Loading..." : crew?.drivingLicenseDoc ? <a href={String(crew.drivingLicenseDoc)} target="_blank" rel="noreferrer" className="text-brand underline">View Document</a> : "-"}
                        </div>
                    </div>
                    <div>
                        <div className="text-xs text-tertiary">Notes</div>
                        <div className="text-sm text-primary">{loading ? "Loading..." : crew?.notes || "-"}</div>
                    </div>
                </div>
            </TableCard.Root>
        </DefaultLayout>
    );
}
