import type { ReactNode } from "react";
import { cx } from "@/utils/cx";

/* ------------------------------------------------------------------ */
/*  Shared building blocks for the photography guide infographics       */
/* ------------------------------------------------------------------ */

export const GuideShell = ({ children }: { children: ReactNode }) => (
    <div className="space-y-8">{children}</div>
);

/** Section heading with an index badge. */
export const GuideSection = ({ step, title, lead, children }: { step?: string; title: string; lead?: string; children: ReactNode }) => (
    <section className="space-y-4">
        <div className="flex items-start gap-3">
            {step ? (
                <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-solid text-sm font-bold text-white">{step}</span>
            ) : null}
            <div className="min-w-0">
                <h2 className="text-lg font-semibold text-primary">{title}</h2>
                {lead ? <p className="mt-0.5 text-sm text-tertiary">{lead}</p> : null}
            </div>
        </div>
        {children}
    </section>
);

/** A single card in a flow. */
export const FlowCard = ({
    icon,
    title,
    detail,
    tone = "default",
}: {
    icon?: ReactNode;
    title: string;
    detail?: string;
    tone?: "default" | "brand" | "success" | "warning";
}) => {
    const tones = {
        default: "border-secondary bg-primary",
        brand: "border-brand-200 bg-brand-50",
        success: "border-success-200 bg-success-primary",
        warning: "border-warning-200 bg-warning-primary",
    }[tone];
    return (
        <div className={cx("rounded-xl border p-3 shadow-xs", tones)}>
            {icon ? <div className="mb-1.5 text-brand-secondary">{icon}</div> : null}
            <div className="text-sm font-semibold text-primary">{title}</div>
            {detail ? <div className="mt-0.5 text-xs leading-relaxed text-tertiary">{detail}</div> : null}
        </div>
    );
};

/** Horizontal flow on desktop, vertical on mobile. */
export const Flow = ({ children, columns = 3 }: { children: ReactNode; columns?: number }) => (
    <div className={cx("grid grid-cols-1 gap-3 sm:grid-cols-2", columns === 3 && "lg:grid-cols-3", columns === 4 && "lg:grid-cols-4")}>{children}</div>
);

/** Arrow between flow steps — hidden on the last column via `last`. */
export const Arrow = ({ last }: { last?: boolean }) => (
    <div className={cx("hidden items-center justify-center lg:flex", last && "invisible")}>
        <svg viewBox="0 0 24 24" className="size-4 text-fg-quaternary" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    </div>
);

/** Numbered instruction list. */
export const Steps = ({ items }: { items: Array<{ title: string; detail?: string; note?: string }> }) => (
    <ol className="space-y-3">
        {items.map((item, index) => (
            <li key={item.title} className="flex gap-3 rounded-xl border border-secondary bg-primary p-3 shadow-xs">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-bold text-secondary">{index + 1}</span>
                <div className="min-w-0">
                    <div className="text-sm font-semibold text-primary">{item.title}</div>
                    {item.detail ? <div className="mt-0.5 text-xs leading-relaxed text-tertiary">{item.detail}</div> : null}
                    {item.note ? (
                        <div className="mt-1.5 rounded-md bg-secondary/60 px-2 py-1 text-[11px] leading-relaxed text-tertiary">{item.note}</div>
                    ) : null}
                </div>
            </li>
        ))}
    </ol>
);

/** Small labelled callout. */
export const Tip = ({ children, tone = "info" }: { children: ReactNode; tone?: "info" | "warning" | "success" }) => {
    const tones = {
        info: "border-brand-200 bg-brand-50 text-brand-700",
        warning: "border-warning-200 bg-warning-primary text-warning-text",
        success: "border-success-200 bg-success-primary text-success-text",
    }[tone];
    return <div className={cx("rounded-lg border px-3 py-2 text-xs leading-relaxed", tones)}>{children}</div>;
};

/** Two-column key/value reference grid. */
export const Reference = ({ title, rows }: { title: string; rows: Array<[string, string]> }) => (
    <div className="overflow-hidden rounded-xl border border-secondary bg-primary shadow-xs">
        <div className="border-b border-secondary bg-secondary/40 px-3 py-2 text-xs font-semibold uppercase tracking-wide text-secondary">{title}</div>
        <dl className="divide-y divide-secondary">
            {rows.map(([label, value]) => (
                <div key={label} className="flex items-start justify-between gap-4 px-3 py-2">
                    <dt className="text-xs text-tertiary">{label}</dt>
                    <dd className="text-right text-xs font-medium text-primary">{value}</dd>
                </div>
            ))}
        </dl>
    </div>
);
