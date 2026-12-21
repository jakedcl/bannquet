'use client';

import { Component, type ReactNode } from 'react';
import { Notice } from '@/components/hub/Notice';

/** Keeps a failed live-readings render from taking down the rest of the place page. */
export class PlaceLiveSectionErrorBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  render() {
    if (this.state.failed) {
      return (
        <Notice tone="warn">
          Live readings could not load. Forecast and snow sections on this page are still available — try again in a
          minute.
        </Notice>
      );
    }
    return this.props.children;
  }
}