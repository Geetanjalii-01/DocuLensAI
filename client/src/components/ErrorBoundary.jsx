// Purpose: Catches rendering errors and shows the app fallback UI.

import { Component } from "react";

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    console.error("[ErrorBoundary] Caught a render error:", error, errorInfo);
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[var(--dl-canvas)] px-4 text-[var(--dl-text)]">
          <div className="text-center max-w-sm">
            <h1 className="text-xl font-semibold mb-2">Something went wrong</h1>
            <p className="mb-6 text-sm text-[var(--dl-muted)]">
              An unexpected error occurred. Reloading usually fixes this.
            </p>
            <button
              onClick={this.handleReload}
              className="dl-primary cursor-pointer rounded-xl px-6 py-2.5 text-sm font-semibold transition-all"
            >
              Reload App
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;