import { Component, type ErrorInfo, type ReactNode } from "react";

type Props = { children: ReactNode };
type State = { hasError: boolean; message: string };

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: "" };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error?.message || "Unexpected application error." };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("[Tarot ErrorBoundary]", error, info);
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="flex min-h-screen items-center justify-center bg-void px-6 text-bone">
        <div className="obsidian-panel max-w-lg space-y-5 p-8">
          <p className="font-mono text-[10px] uppercase tracking-label text-ochre">
            Archive Recovery
          </p>
          <h1 className="font-display text-2xl font-medium text-bone">
            The current view encountered an interruption.
          </h1>
          <p className="font-mono text-xs leading-relaxed text-muted">{this.state.message}</p>
          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={() => window.location.assign("/")}
              className="border border-ochre/60 bg-blood/30 px-4 py-2 font-mono text-[11px] uppercase tracking-archive text-bone transition hover:border-ochre hover:bg-blood/45"
            >
              Return to Library
            </button>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: "" })}
              className="border border-line bg-inset px-4 py-2 font-mono text-[11px] uppercase tracking-archive text-muted transition hover:text-bone"
            >
              Retry view
            </button>
          </div>
        </div>
      </div>
    );
  }
}
