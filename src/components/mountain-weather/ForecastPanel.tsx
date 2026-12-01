import type { ReactNode } from 'react';
import { Tag } from '@/components/hub/Button';
import { CollapsibleSection } from '@/components/mountain-weather/CollapsibleSection';
import type { ForecastPanelMeta } from '@/lib/mountain-weather/forecast-panel';
import { forecastPanelSubtitle } from '@/lib/mountain-weather/forecast-panel';

/** Small label: these sections are predictions, not live readings. */
export function PredictionTag() {
  return (
    <Tag kind="green" className="shrink-0 normal-case tracking-normal">
      Prediction
    </Tag>
  );
}

export function forecastPanelTitle(title: string): ReactNode {
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <span>{title}</span>
      <PredictionTag />
    </span>
  );
}

type SectionProps = {
  title: string;
  meta: ForecastPanelMeta;
  subtitleExtra?: string;
  defaultOpen?: boolean;
  children: ReactNode;
};

/** Forecast panel with a consistent title bar, Prediction tag, and subtitle line. */
export function ForecastCollapsibleSection({ title, meta, subtitleExtra, defaultOpen, children }: SectionProps) {
  const detail = [meta.detail, subtitleExtra].filter((part) => part?.trim()).join(' · ');
  const subtitle = forecastPanelSubtitle({ ...meta, detail: detail || meta.detail });
  return (
    <CollapsibleSection title={forecastPanelTitle(title)} subtitle={subtitle} defaultOpen={defaultOpen}>
      {children}
    </CollapsibleSection>
  );
}

/** Non-collapsible forecast block (e.g. Next 48 hours strip). */
export function ForecastOpenPanel({ title, meta, children }: { title: string; meta: ForecastPanelMeta; children: ReactNode }) {
  const subtitle = forecastPanelSubtitle(meta);
  return (
    <section className="panel">
      <div className="panel-bar flex-wrap gap-2">{forecastPanelTitle(title)}</div>
      <p className="border-b border-hairline bg-surface-cream px-3.5 py-1.5 text-caption text-ink-2 sm:px-4">{subtitle}</p>
      <div className="space-y-3 px-3.5 py-3 sm:px-4">{children}</div>
    </section>
  );
}

/** One line above forecast tab content on a place page. */
export function ForecastTabIntro() {
  return (
    <p className="panel flex flex-wrap items-center gap-2 px-3.5 py-2.5 text-meta text-ink-2">
      <PredictionTag />
      <span>Everything on this tab is a forecast or forecaster discussion — not a live station reading.</span>
    </p>
  );
}