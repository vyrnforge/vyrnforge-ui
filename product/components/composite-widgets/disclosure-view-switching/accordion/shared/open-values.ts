type AccordionType = 'single' | 'multiple';
type AccordionValue = string | readonly string[];

export function normalize(value: AccordionValue | undefined, type: AccordionType): string[] {
  const values = typeof value === 'string' ? [value] : (value ?? []);
  const unique = [...new Set(values.filter(Boolean))];
  return type === 'single' ? unique.slice(0, 1) : unique;
}

export function nextOpenValues(
  current: readonly string[],
  value: string,
  type: AccordionType,
  collapsible: boolean,
): string[] | null {
  if (!value) return null;
  const isOpen = current.includes(value);
  if (type === 'single') return isOpen ? (collapsible ? [] : null) : [value];
  return isOpen ? current.filter((candidate) => candidate !== value) : [...current, value];
}

export function valueSnapshot(values: readonly string[], type: AccordionType): AccordionValue {
  return type === 'single' ? (values[0] ?? '') : [...values];
}
