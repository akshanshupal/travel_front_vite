import { useEffect, useRef, useState } from "react";
import { findSpellingIssues, type SpellIssue } from "@/utils/spellcheck";

const DEBOUNCE_MS = 250;

type State = {
    /** The exact text the issues were computed from. */
    text: string;
    issues: SpellIssue[];
};

/**
 * Debounced offline spell check for a controlled field value.
 *
 * Issues are only exposed while `value` still equals the text they were found in,
 * because offsets are indices into that text.
 */
export const useSpellcheck = (value: string, enabled: boolean) => {
    const [state, setState] = useState<State>({ text: "", issues: [] });
    const [isChecking, setIsChecking] = useState(false);
    const mounted = useRef(true);
    const runId = useRef(0);

    useEffect(() => {
        mounted.current = true;
        return () => {
            mounted.current = false;
        };
    }, []);

    useEffect(() => {
        if (!enabled || value.trim().length < 3) {
            setState({ text: value, issues: [] });
            setIsChecking(false);
            return;
        }

        const id = ++runId.current;
        const timer = setTimeout(async () => {
            setIsChecking(true);
            try {
                const issues = await findSpellingIssues(value);
                // Ignore results from a superseded run (user kept typing).
                if (mounted.current && id === runId.current) setState({ text: value, issues });
            } finally {
                if (mounted.current && id === runId.current) setIsChecking(false);
            }
        }, DEBOUNCE_MS);

        return () => clearTimeout(timer);
    }, [value, enabled]);

    const issues = state.text === value ? state.issues : [];

    return { issues, isChecking };
};
