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
      <div className="flex min-h-dvh flex-col items-center justify-center gap-5 px-6 text-center">
        <img src="/art/magpie.webp" alt="" className="w-56" />
        <h1 className="font-display text-4xl">Something went wrong</h1>
        <p className="max-w-md text-muted">{this.state.message}</p>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => this.setState({ hasError: false, message: "" })}
            className="btn btn-ink"
          >
            Try again
          </button>
          <button type="button" onClick={() => window.location.assign("/")} className="btn">
            Go home
          </button>
        </div>
      </div>
    );
  }
}
