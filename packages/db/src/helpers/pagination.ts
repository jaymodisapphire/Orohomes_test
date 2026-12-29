export interface CursorPayload {
  sortValue: string | number;
  id: string;
}

export function encodeCursor(payload: CursorPayload): string {
  return Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
}

export function decodeCursor(cursor: string | undefined): CursorPayload | null {
  if (!cursor) return null;
  try {
    const raw = Buffer.from(cursor, 'base64url').toString('utf8');
    const parsed = JSON.parse(raw) as Partial<CursorPayload>;
    if (
      typeof parsed.id === 'string' &&
      parsed.id.length > 0 &&
      (typeof parsed.sortValue === 'string' || typeof parsed.sortValue === 'number')
    ) {
      return { sortValue: parsed.sortValue, id: parsed.id };
    }
    return null;
  } catch {
    return null;
  }
}
