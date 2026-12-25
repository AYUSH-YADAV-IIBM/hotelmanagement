import { Component } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

/**
 * Production ErrorBoundary prevents exposing raw stack traces or crashing
 * the entire app into a blank screen when an unexpected render error occurs.
 */
export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-[#F5EBDD] px-6 text-center text-[#292724]">
          <div className="max-w-md rounded-2xl border border-[#542D26]/15 bg-white p-8 shadow-sm">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#B91C1C]/10 text-[#B91C1C]">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <h1 className="mt-4 font-display text-2xl font-semibold text-[#292724]">
              Something went wrong
            </h1>
            <p className="mt-2 text-sm text-[#6C655B]">
              We ran into an unexpected display error. Please reload the page to continue.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#254638] px-5 py-2.5 text-sm font-semibold text-[#F5EBDD] hover:bg-[#1B3429] cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
