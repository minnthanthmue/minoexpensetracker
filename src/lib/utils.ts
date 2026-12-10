/**
 * Small class-name helper used by shadcn-style components.
 * It accepts strings, nested arrays, and conditional object maps without
 * adding a runtime dependency to Mino.
 */
export type ClassValue =
  | string
  | number
  | null
  | undefined
  | false
  | ClassValue[]
  | Record<string, unknown>;

function collectClasses(value: ClassValue, output: string[]): void {
  if (!value && value !== 0) return;

  if (typeof value === 'string' || typeof value === 'number') {
    output.push(String(value));
    return;
  }

  if (Array.isArray(value)) {
    value.forEach((entry) => collectClasses(entry, output));
    return;
  }

  if (typeof value === 'object') {
    Object.entries(value).forEach(([className, enabled]) => {
      if (enabled) output.push(className);
    });
  }
}

export function cn(...values: ClassValue[]): string {
  const classes: string[] = [];
  values.forEach((value) => collectClasses(value, classes));
  return classes.join(' ');
}
