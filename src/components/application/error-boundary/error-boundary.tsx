import { Component, type ErrorInfo, type ReactNode } from "react";

type Props = {
    children: ReactNode;
};

type State = {
    error: Error | null;
};

/**
 * Top-level error boundary.
 *
 * Without this, one thrown error inside a route blanks the entire app. Here the
 * shell (theme, snackbar, navigation) stays mounted and only the failing subtree
 * is replaced, with a way to recover instead of a white screen.
 *
 * React still requires a class component for componentDidCatch.
 */
export class ErrorBoundary extends Component<Props, State> {
    static displayName = "ErrorBoundary";

    state: State = { error: null };

    static getDerivedStateFromError(error: Error): State {
        return { error };
    }

    componentDidCatch(error: Error, info: ErrorInfo) {
        // Kept as console.error so the failure is visible in monitoring/console.
        console.error("Unhandled UI error:", error, info.componentStack);
    }

    private reset = () => {
        this.setState({ error: null });
    };

    private reload = () => {
        window.location.reload();
    };

    render() {
        const { error } = this.state;
        if (!error) return this.props.children;

        return (
            <div className="flex min-h-dvh items-center justify-center bg-secondary p-6">
                <div className="w-full max-w-lg rounded-xl border border-secondary bg-primary p-6 shadow-lg">
                    <div className="flex items-start gap-3">
                        <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-error-primary text-lg" aria-hidden="true">
                            !
                        </div>
                        <div className="min-w-0">
                            <h1 className="text-base font-semibold text-primary">Something went wrong</h1>
                            <p className="mt-1 text-sm text-tertiary">
                                This screen hit an unexpected error. Your data is safe — you can retry, or head back to the dashboard.
                            </p>
                        </div>
                    </div>

                    {import.meta.env.DEV && error?.message ? (
                        <pre className="mt-4 max-h-40 overflow-auto rounded-md bg-secondary p-3 text-xs text-error-primary whitespace-pre-wrap">
                            {error.message}
                        </pre>
                    ) : null}

                    <div className="mt-5 flex flex-wrap gap-2">
                        <button
                            type="button"
                            onClick={this.reset}
                            className="rounded-lg bg-brand-solid px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-solid_hover"
                        >
                            Try again
                        </button>
                        <button
                            type="button"
                            onClick={this.reload}
                            className="rounded-lg border border-secondary px-4 py-2 text-sm font-semibold text-secondary transition hover:bg-secondary"
                        >
                            Reload page
                        </button>
                        <a
                            href="/dashboard"
                            className="rounded-lg border border-secondary px-4 py-2 text-sm font-semibold text-secondary transition hover:bg-secondary"
                        >
                            Go to dashboard
                        </a>
                    </div>
                </div>
            </div>
        );
    }
}
