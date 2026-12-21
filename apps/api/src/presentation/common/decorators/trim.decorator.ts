import { Transform } from 'class-transformer';

/**
 * Trims string values before validation; other types pass through so the
 * validators can reject them.
 */
export const Trim = (): PropertyDecorator =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  );
