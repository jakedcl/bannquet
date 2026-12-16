'use client';

import { chipClass } from '@/components/hub/Button';

export function FilterPills({
  label,
  value,
  options,
  onChange,
  showLabel = true,
}: {
  label: string;
  value: string;
  options: Array<{ id: string; label: string }>;
  onChange: (id: string) => void;
  /** When true, shows a small caps label before the pills (default). */
  showLabel?: boolean;
}) {
  return (
    <div className="filter-pills-row" role="group" aria-label={label}>
      {showLabel ? <span className="filter-pills-label">{label}</span> : null}
      {options.map((option) => {
        const on = option.id === value;
        return (
          <button
            key={option.id}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(option.id)}
            className={chipClass(on, 'min-h-10 shrink-0')}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}