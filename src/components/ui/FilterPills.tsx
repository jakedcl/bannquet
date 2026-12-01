'use client';

import { chipClass } from '@/components/hub/Button';

export function FilterPills({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: Array<{ id: string; label: string }>;
  onChange: (id: string) => void;
}) {
  return (
    <div className="flex gap-2 max-md:flex-nowrap max-md:gap-1 max-md:overflow-x-auto md:flex-wrap" role="group" aria-label={label}>
      {options.map((option) => {
        const on = option.id === value;
        return (
          <button
            key={option.id}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(option.id)}
            className={chipClass(on, 'min-h-10')}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
