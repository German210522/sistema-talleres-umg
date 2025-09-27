type Primitive = string | number | boolean | null | undefined;

type Sanitizable = Primitive | Date | Record<string, unknown> | Sanitizable[];

function sanitizeValue(value: Sanitizable): Sanitizable {
  if (value instanceof Date) {
    return value;
  }

  if (Array.isArray(value)) {
    return value.map((item) => sanitizeValue(item as Sanitizable)) as Sanitizable[];
  }

  if (typeof value === 'object' && value !== null) {
    const sanitized: Record<string, unknown> = {};

    for (const [key, nestedValue] of Object.entries(value)) {
      sanitized[key] = sanitizeValue(nestedValue as Sanitizable);
    }

    return sanitized;
  }

  if (typeof value === 'string') {
    const trimmed = value.trim();

    if (trimmed === '') {
      return '';
    }

    // Replace consecutive whitespace with a single space to avoid hidden characters
    return trimmed.replace(/\s+/g, ' ');
  }

  return value;
}

export function sanitizePayload<T extends Sanitizable>(payload: T): T {
  return sanitizeValue(payload) as T;
}