'use client';

import { useRef } from 'react';
import { buttonClass } from '@/components/hub/Button';
import { CloseIcon } from '@/components/hub/Icons';

export function SearchBar({
  value,
  onChange,
  onSearch,
  onFocus,
  placeholder,
  label = 'Search',
  layout = 'toolbar',
}: {
  value: string;
  onChange: (value: string) => void;
  onSearch?: (value: string) => void;
  onFocus?: () => void;
  placeholder?: string;
  label?: string;
  /** `toolbar`: icon inside the field (default). `button`: separate yellow search button. */
  layout?: 'toolbar' | 'button';
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  const withButton = layout === 'button';

  return (
    <form
      role="search"
      className={withButton ? 'flex min-w-0 w-full items-stretch gap-2' : 'search-field w-full min-w-0'}
      onSubmit={(event) => {
        event.preventDefault();
        onSearch?.(inputRef.current?.value ?? value);
        inputRef.current?.blur();
      }}
    >
      {!withButton ? <SearchIcon className="search-field-icon" /> : null}
      <input
        ref={inputRef}
        type="search"
        enterKeyHint="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onFocus={onFocus}
        placeholder={placeholder}
        aria-label={label}
        className={withButton ? 'min-w-0 flex-1' : undefined}
      />
      {!withButton && value ? (
        <button
          type="button"
          aria-label="Clear search"
          className="search-field-clear"
          onClick={() => {
            onChange('');
            inputRef.current?.focus();
          }}
        >
          <CloseIcon className="h-4 w-4" />
        </button>
      ) : null}
      {withButton ? (
        <button
          type="submit"
          aria-label="Search"
          className={`${buttonClass('yellow', 'icon')} search-field-submit`}
        >
          <SearchIcon className="h-5 w-5" />
        </button>
      ) : null}
    </form>
  );
}

function SearchIcon({ className = '' }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className={className} aria-hidden="true">
      <path fillRule="evenodd" d="M9 3.5a5.5 5.5 0 104.227 9.027l2.873 2.873a.75.75 0 101.06-1.06l-2.873-2.874A5.5 5.5 0 009 3.5zM5 9a4 4 0 118 0 4 4 0 01-8 0z" clipRule="evenodd" />
    </svg>
  );
}