import React from "react";

interface RouteErrorBoundaryProps {
  children: React.ReactNode;
  resetKey?: string;
}

interface RouteErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class RouteErrorBoundary extends React.Component<
  RouteErrorBoundaryProps,
  RouteErrorBoundaryState
> {
  constructor(props: RouteErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error: Error): RouteErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || "Unexpected rendering error in this module.",
    };
  }

  componentDidUpdate(prevProps: RouteErrorBoundaryProps): void {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false, message: "" });
    }
  }

  render() {
    if (this.state.hasError) {
      const isChunkMismatch =
        this.state.message.includes("dynamically imported module") ||
        this.state.message.includes("ChunkLoadError") ||
        this.state.message.includes("Loading chunk");
      return (
        <div className="min-h-[50vh] flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-rose-alert/40 p-6 flex flex-col gap-3 text-center shadow-lg">
            <span className="material-symbols-outlined text-rose-alert text-3xl mx-auto" aria-hidden="true">
              {isChunkMismatch ? "system_update" : "error_outline"}
            </span>
            <h2 className="font-headline text-headline-sm">
              {isChunkMismatch ? "New App Version Available" : "Module Recovery Mode"}
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isChunkMismatch
                ? "A newer EcoSync Nexus build was just deployed. Reload once to fetch the latest bundle."
                : this.state.message}
            </p>
            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  if (isChunkMismatch) {
                    window.location.reload();
                  } else {
                    this.setState({ hasError: false, message: "" });
                  }
                }}
                className="px-4 py-2 rounded-full bg-emerald-green text-on-emerald-green font-label text-label-md hover:brightness-105"
              >
                {isChunkMismatch ? "Reload App" : "Retry Module"}
              </button>
              <a
                href="/overview"
                className="px-4 py-2 rounded-full border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md hover:border-emerald-green/50"
              >
                Go to Overview
              </a>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
