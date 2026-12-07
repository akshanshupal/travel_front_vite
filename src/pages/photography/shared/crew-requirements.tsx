import { Input } from "@/components/base/input/input";
import { CREW_ROLES, EQUIPMENT_ADDONS, roleLabel } from "@/pages/photography/crew";
import { emptyRequirements, normalizeRequirements, type CrewRequirements } from "@/pages/photography/shared/templates";

const CREW_FIELDS = CREW_ROLES.map((key) => ({ key, label: roleLabel(key) }));
const ADDON_FIELDS = EQUIPMENT_ADDONS.map((key) => ({ key, label: roleLabel(key) }));

type Props = {
    requirements: CrewRequirements | Record<string, unknown>;
    onChange?: (next: CrewRequirements) => void;
    readOnly?: boolean;
};

export const CrewRequirementsEditor = ({ requirements, onChange, readOnly }: Props) => {
    const value = normalizeRequirements(requirements);

    if (readOnly) {
        const crew = CREW_FIELDS.filter((field) => value[field.key] > 0).map((field) => `${field.label}: ${value[field.key]}`);
        const addons = ADDON_FIELDS.filter((field) => value[field.key] > 0).map((field) => `${field.label}: ${value[field.key]}`);
        return (
            <span className="text-sm text-tertiary">
                {[crew.join(", "), addons.length ? `Add-ons: ${addons.join(", ")}` : ""].filter(Boolean).join(" · ") || "-"}
            </span>
        );
    }

    const update = (key: keyof CrewRequirements, next: string) => {
        const parsed = Number(next);
        onChange?.({ ...value, [key]: Number.isFinite(parsed) && parsed > 0 ? parsed : 0 });
    };

    return (
        <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                {CREW_FIELDS.map((field) => (
                    <Input
                        key={field.key}
                        label={`${field.label} *`}
                        type="number"
                        value={String(value[field.key] ?? 0)}
                        onChange={(next) => update(field.key, String(next))}
                    />
                ))}
            </div>
            {/* Equipment add-ons: quantity only — any photographer/videographer can operate them. */}
            <div className="rounded-lg border border-secondary bg-secondary/20 p-3">
                <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-tertiary">Equipment add-ons</div>
                <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                    {ADDON_FIELDS.map((field) => (
                        <Input
                            key={field.key}
                            label={field.label}
                            type="number"
                            value={String(value[field.key] ?? 0)}
                            onChange={(next) => update(field.key, String(next))}
                            hint="Quantity issued to the event head"
                        />
                    ))}
                </div>
            </div>
        </div>
    );
};

export { emptyRequirements };