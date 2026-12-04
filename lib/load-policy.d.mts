export type CatalogFilters = {
  q: string;
  category: string;
  sort: string;
  page: number;
};
export function normalizeCatalog(
  filters?: Record<string, unknown>,
): CatalogFilters;
export function cacheCatalog(filters: CatalogFilters): boolean;
export function percentile(values: number[], fraction: number): number | null;

export function pooledDatabaseUrl(
  input: string | undefined,
  limit: string | undefined,
  serverless: boolean,
): string | undefined;
