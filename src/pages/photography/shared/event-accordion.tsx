import { useState, type ReactNode } from "react";
import { ChevronDown } from "@untitledui/icons";
import { cx } from "@/utils/cx";

type Props = {
    /** Always-visible header content (title, badges, etc). */
    summary: ReactNode;
    children: ReactNode;
    defaultOpen?: boolean;
    className?: string;
};

/**
 * Minimal disclosure panel.
 *
 * Deliberately uncontrolled by default so multiple accordions can stay open at
 * once — scanning a list of events is easier when nothing collapses behind you.
 */
export const EventAccordion = ({ summary, children, defaultOpen = false, className }: Props) => {
    const [open, setOpen] = useState(defaultOpen);

    return (
        <div className={cx("overflow-hidden rounded-lg border border-secondary bg-primary shadow-xs", className)}>
            <button
                type="button"
                onClick={() => setOpen((prev) => !prev)}
                aria-expanded={open}
                className="flex w-full items-start gap-3 px-4 py-3 text-left outline-focus-ring transition hover:bg-secondary focus-visible:outline-2 focus-visible:-outline-offset-2"
            >
                <div className="min-w-0 flex-1">{summary}</div>
                <ChevronDown className={cx("mt-0.5 size-4 shrink-0 text-fg-quaternary transition duration-150", open && "rotate-180")} />
            </button>
            {open ? <div className="border-t border-secondary px-4 py-3">{children}</div> : null}
        </div>
    );
};

EventAccordion.displayName = "EventAccordion";
