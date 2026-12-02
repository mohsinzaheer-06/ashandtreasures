import React from 'react';
import { RefreshCw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[60vh] flex items-center justify-center px-4 py-16">
          <div className="max-w-md w-full bg-white border border-[#E8DDCC] rounded-2xl p-6 sm:p-8 text-center space-y-4">
            <h1 className="font-serif text-2xl sm:text-3xl font-medium text-[#263B32]">
              Let&apos;s Refresh This Page
            </h1>
            <p className="text-sm text-[#57534E] leading-relaxed">
              Something unexpected interrupted this view. Reloading will restore your Ash &amp;
              Treasures browsing session cleanly.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center pt-1">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#263B32] text-white text-sm font-semibold hover:bg-[#10251D]"
              >
                <RefreshCw className="w-4 h-4 text-[#B69A65]" />
                Reload Page
              </button>
              <a
                href="/shop"
                className="min-h-[44px] inline-flex items-center justify-center px-5 py-2.5 rounded-lg border-[1.5px] border-[#B69A65] text-[#263B32] text-sm font-semibold hover:bg-[#E8DDCC]/40"
              >
                Browse Shop
              </a>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
