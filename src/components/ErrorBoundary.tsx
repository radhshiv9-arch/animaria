import { Component, type ErrorInfo, type ReactNode } from "react";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: "" };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || "Unable to initialize the 3D WebGL scene.",
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error("Animaria Scene Error:", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full items-center justify-center bg-[#18263b] p-6 text-center text-[#f7f2e8]">
          <div className="glass-panel max-w-md rounded-2xl p-6">
            <h1 className="font-display text-3xl font-semibold tracking-wide text-[#ffdca2]">
              Animaria
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#e7e1d4]/85">
              We couldn&apos;t start the WebGL renderer on this device. Please ensure hardware
              acceleration is enabled or try another browser.
            </p>
            <p className="mt-3 rounded-lg bg-black/25 px-3 py-2 font-mono text-xs text-white/60">
              {this.state.message}
            </p>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
