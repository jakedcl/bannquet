export type BrowseFacet<T> = {
  id: string;
  label: string;
  value: (row: T) => string | null;
  labelFor?: (id: string) => string;
};