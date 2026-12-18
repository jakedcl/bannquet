'use client';

import { Component, type ReactNode } from 'react';

type Props = {
  children: ReactNode;
  label?: string;
};

type State = { failed: boolean };

/**
 * Keeps a MapLibre client failure on the map strip instead of the route-level error page.
 */
export class MapClientBoundary extends Component<Props, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  render() {
    if (this.state.failed) {
      const label = this.props.label ?? 'Interactive map';
      return (
        <div className="flex h-full min-h-48 w-full flex-col items-center justify-center border border-brown/40 bg-surface-gray/90 p-4 text-center">
          <p className="text-sm font-bold text-ink">{label} did not load</p>
          <p className="mt-2 max-w-md text-sm text-ink-2">
            The rest of this page should still work. Try refreshing, or open the full map from the preview chip.
          </p>
        </div>
      );
    }
    return this.props.children;
  }
}