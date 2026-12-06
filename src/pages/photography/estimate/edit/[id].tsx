import { useParams } from "react-router";
import { EstimateWizard } from "@/pages/photography/shared/estimate-wizard";

export default function PhotographyEstimateEditPage() {
    const params = useParams();
    const id = String(params.id || "");
    return <EstimateWizard mode="edit" estimateId={id} />;
}
