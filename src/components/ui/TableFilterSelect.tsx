'use client';

export type TableFilterOption = { id: string; label: string };

/** Compact labeled `<select>` for table toolbars (matches freshwater Type filter). */
export function TableFilterSelect({
  label,
  value,
  onChange,
  options,
  className = '',
}: {
  label: string;
  value: string;
  onChange: (id: string) => void;
  options: TableFilterOption[];
  className?: string;
}) {
  return (
    <label className={`flex min-h-10 shrink-0 items-center gap-2 text-sm font-bold ${className}`.trim()}>
      <span className="filter-pills-label">{label}</span>
      <select
        className="min-h-10 max-w-[14rem] rounded-sm border border-hairline bg-white px-3 text-sm font-bold"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}