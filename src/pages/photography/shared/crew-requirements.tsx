import { Input } from "@/components/base/input/input";
import { emptyRequirements, normalizeRequirements, type CrewRequirements } from "@/pages/photography/shared/templates";

const REQUIREMENT_FIELDS: { key: keyof CrewRequirements; label: string }[] = [
    { key: "photographer", label: "Photographer" },
    { key: "videographer", label: "Videographer" },
    { key: "drone", label: "Drone" },
    { key: "gimbal", label: "Gimbal" },
];

type Props = {
    requirements: CrewRequirements | Record<string, unknown>;
    onChange?: (next: CrewRequirements) => void;
    readOnly?: boolean;
};

export const CrewRequirementsEditor = ({ requirements, onChange, readOnly }: Props) => {
    const value = normalizeRequirements(requirements);

    if (readOnly) {
        const assigned = REQUIREMENT_FIELDS.filter((field) => value[field.key] > 0)
            .map((field) => `${field.label}: ${value[field.key]}`)
            .join(", ");
        return <span className="text-sm text-tertiary">{assigned || "-"}</span>;
    }

    return (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {REQUIREMENT_FIELDS.map((field) => (
                <Input
                    key={field.key}
                    label={field.label}
                    type="number"
                    value={String(value[field.key] ?? 0)}
                    onChange={(next) => {
                        const parsed = Number(next);
                        onChange?.({ ...value, [field.key]: Number.isFinite(parsed) && parsed > 0 ? parsed : 0 });
                    }}
                />
            ))}
        </div>
    );
};

export { emptyRequirements };
