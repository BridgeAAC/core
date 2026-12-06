export const MULBERRY: { version: string; url: string; sha256: string; size: number };
export function ensureMulberry(options?: { writeIndex?: boolean }): Promise<{ skipped: boolean; count?: number }>;
