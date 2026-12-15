'use client';

import { useRef } from 'react';
import { buttonClass } from '@/components/hub/Button';

export function SearchBar({
  value,
  onChange,
  onSearch,
  onFocus,
  placeholder,
  label = 'Search',
}: {
  value: string;
  onChange: (value: string) => void;
  onSearch?: (value: string) => void;
  onFocus?: () => void;
  placeholder?: string;
  label?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <form
      role="search"
      className="flex min-w-0 w-full items-stretch gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        onSearch?.(inputRef.current?.value ?? value);
        inputRef.current?.blur();
      }}
    >
      <label className="sr-only">{label}</label>
      <input
        ref={inputRef}
        type="search"
        enterKeyHint="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onFocus={onFocus}
        placeholder={placeholder}
        className="min-w-0 flex-1"
      />
      <button
        type="submit"
        aria-label="Search"
        className={buttonClass('yellow', 'icon')}
      >
        <SearchIcon />
      </button>
    </form>
  );
}

function SearchIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="h-5 w-5" aria-hidden="true">
      <path fillRule="evenodd" d="M9 3.5a5.5 5.5 0 104.227 9.027l2.873 2.873a.75.75 0 101.06-1.06l-2.873-2.874A5.5 5.5 0 009 3.5zM5 9a4 4 0 118 0 4 4 0 01-8 0z" clipRule="evenodd" />
    </svg>
  );
}
