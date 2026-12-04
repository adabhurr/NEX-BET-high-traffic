export function trustedOrigins(value?: string): string[];
export function approvedGameUrl(value: string, origins: string[]): boolean;
export function safeLink(value: string): boolean;
export function pageNumber(value: unknown): number;
export function playable(
  game: { status: string; maintenance: boolean } | null,
): boolean;
export function validAmount(value: unknown): boolean;
export function windowOpen(
  start: Date | null,
  end: Date | null,
  now: Date,
): boolean;
