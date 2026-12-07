import { useEffect, useMemo, useState } from "react";
import { AlertCircle, Check, X } from "@untitledui/icons";
import { addPersonalWord, type SpellIssue } from "@/utils/spellcheck";
import { cx } from "@/utils/cx";

const issueKey = (issue: SpellIssue) => `${issue.offset}:${issue.word}`;

type Props = {
    issues: SpellIssue[];
    isChecking?: boolean;
    /** Current field value, used to build the corrected text. */
    value: string;
    /** Called with the full corrected value when the user accepts a suggestion. */
    onApply?: (nextValue: string) => void;
    className?: string;
};

/**
 * Inline offline spelling suggestions rendered under a text field.
 * "Ignore" remembers the word on this device so it is never flagged again.
 */
export const SpellingHints = ({ issues, isChecking = false, value, onApply, className }: Props) => {
    const [dismissed, setDismissed] = useState<string[]>([]);
    const [collapsed, setCollapsed] = useState(false);

    // New issues mean the text changed — bring suggestions back.
    useEffect(() => {
        setDismissed([]);
        setCollapsed(false);
    }, [issues]);

    const visible = useMemo(() => issues.filter((issue) => !dismissed.includes(issueKey(issue))), [issues, dismissed]);

    if (!visible.length) {
        if (!isChecking) return null;
        return <p className={cx("text-xs text-tertiary", className)}>Checking spelling…</p>;
    }

    if (collapsed) return null;

    const dismiss = (issue: SpellIssue) => setDismissed((prev) => [...prev, issueKey(issue)]);

    return (
        <div
            className={cx("flex w-full flex-col gap-1.5 rounded-lg bg-secondary p-2.5 ring-1 ring-secondary ring-inset", className)}
            role="status"
            aria-live="polite"
        >
            <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1 text-xs font-medium text-tertiary">
                    <AlertCircle className="size-3.5" />
                    {visible.length} spelling suggestion{visible.length === 1 ? "" : "s"}
                </span>
                <button
                    type="button"
                    onClick={() => {
                        setDismissed(issues.map(issueKey));
                        setCollapsed(true);
                    }}
                    className="rounded p-0.5 text-fg-quaternary transition duration-100 hover:bg-primary hover:text-fg-quaternary_hover"
                    aria-label="Hide all suggestions"
                >
                    <X className="size-3.5" />
                </button>
            </div>

            {visible.map((issue) => (
                <div key={issueKey(issue)} className="flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="font-medium text-primary">{issue.word}</span>
                    <span className="text-fg-quaternary">→</span>
                    {issue.suggestions.length ? (
                        issue.suggestions.map((suggestion) => (
                            <button
                                key={suggestion}
                                type="button"
                                onClick={() => {
                                    // Hide immediately: remaining issues were computed
                                    // against the old text and would corrupt it if applied.
                                    setDismissed(issues.map(issueKey));
                                    setCollapsed(true);
                                    onApply?.(`${value.slice(0, issue.offset)}${suggestion}${value.slice(issue.offset + issue.length)}`);
                                }}
                                className="inline-flex items-center gap-1 rounded-md bg-primary px-1.5 py-0.5 font-medium text-brand-secondary ring-1 ring-brand_alt ring-inset transition duration-100 hover:bg-brand-primary_alt"
                            >
                                <Check className="size-3" />
                                {suggestion}
                            </button>
                        ))
                    ) : (
                        <span className="text-tertiary">no suggestion</span>
                    )}
                    <button
                        type="button"
                        onClick={() => {
                            addPersonalWord(issue.word);
                            dismiss(issue);
                        }}
                        className="rounded px-1 py-0.5 font-medium text-tertiary underline-offset-2 transition duration-100 hover:text-secondary hover:underline"
                        aria-label={`Ignore ${issue.word}`}
                    >
                        Ignore
                    </button>
                </div>
            ))}
        </div>
    );
};

SpellingHints.displayName = "SpellingHints";
