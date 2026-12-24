import { slugify } from './slugify';

// Slugs are generated from the title. Sections listed here keep an established
// URL that differs from their title: { locale: { generated slug: slug to use } }
const SLUG_OVERRIDES: Record<string, Record<string, string>> = {
  it: { orientamento: 'orientarsi' },
};

export function sectionSlug(title: string, locale: string): string {
  const generated = slugify(title);
  return SLUG_OVERRIDES[locale]?.[generated] ?? generated;
}
