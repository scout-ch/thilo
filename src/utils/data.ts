// Utility functions for the Thilo Astro app - Strapi Data Fetching
import { sectionSlug } from './sectionSlug';
import { slugify } from './slugify';

const BACKEND_URL = (import.meta.env.BACKEND_URL || 'https://api.thilo.scouts.ch/').replace(/\/$/, '');

const SHOW_DRAFTS = import.meta.env.SHOW_DRAFTS === 'true';

const STATUS = {
  PUBLISHED: 'published',
  DRAFT: 'draft'
} as const;

// Strapi 5 returns relations and media only when asked to
const SECTION_QUERY = {
  'populate[icon]': 'true',
  'populate[chapters]': 'true',
  sort: 'sorting:asc',
  'pagination[pageSize]': '100',
};

export interface IconT {
  id: number;
  name: string;
  url: string;
  alternativeText?: string;
  width?: number;
  height?: number;
}

export interface ChapterT {
  id: number;
  title: string;
  content: string;
  sorting: number;
  slug?: string;
  slug_with_section?: string;
  targets?: TargetT[];
  publishedAt?: string | null;
}

export interface TargetT {
  id: number;
  title: string;
  content: string;
  role: string;
}

export interface SectionT {
  id: number;
  title: string;
  content: string;
  slug?: string;
  sorting: number;
  menu_name: string;
  locale: string;
  color_primary?: string;
  color_primary_light?: string;
  icon?: IconT;
  chapters: ChapterT[];
  publishedAt?: string | null;
  // Optional SEO overrides: not in the Strapi schema yet, but picked up
  // automatically for meta tags once the fields are added to the backend
  seo_title?: string;
  seo_description?: string;
}

export interface PageT {
  id: number;
  title: string;
  content: string;
  menu_name: string;
  locale: string;
}

// Fetch data from Strapi with caching (in-memory, shared across the build)
const dataCache = new Map<string, { data: unknown; timestamp: number }>();
const CACHE_DURATION = 60 * 60 * 1000; // 1 hour

async function fetchFromStrapi<T>(
  endpoint: string,
  locale: string = 'de',
  query: Record<string, string> = {}
): Promise<T> {
  const cacheKey = `${endpoint}-${locale}`;
  const cached = dataCache.get(cacheKey);

  if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
    return cached.data as T;
  }

  // A draft exists for every entry, published or not, so asking for drafts
  // returns everything in its latest state
  const status = SHOW_DRAFTS ? STATUS.DRAFT : STATUS.PUBLISHED;
  const params = new URLSearchParams({ locale, status, ...query });
  const response = await fetch(`${BACKEND_URL}/api/${endpoint}?${params}`);

  if (!response.ok) {
    throw new Error(`Failed to fetch ${endpoint}: ${response.status} ${response.statusText}`);
  }

  const { data } = await response.json();

  dataCache.set(cacheKey, { data, timestamp: Date.now() });
  return data as T;
}

// Get start page data
export async function getStartPage(locale: string = 'de'): Promise<PageT> {
  return fetchFromStrapi<PageT>('start-page', locale);
}

export async function getImpressumPage(locale: string = 'de'): Promise<PageT> {
  return fetchFromStrapi<PageT>('impressum-page', locale);
}

// Backstop for the status parameter: the backend applies it to sections and their
// populated chapters, but an unpublished entry must never reach a live build
function isVisible(entry: { publishedAt?: string | null }): boolean {
  return SHOW_DRAFTS || Boolean(entry.publishedAt);
}

// Get all sections
export async function getSections(locale: string = 'de'): Promise<SectionT[]> {
  const sections = await fetchFromStrapi<SectionT[]>('sections', locale, SECTION_QUERY);

  // Add slugs to sections and chapters, and sort chapters by sorting field
  return sections.filter(isVisible).map(section => {
    const slug = sectionSlug(section.title, locale);

    return {
      ...section,
      slug,
      chapters: section.chapters
        .filter(isVisible)
        .sort((a, b) => (a.sorting || 0) - (b.sorting || 0))
        .map(chapter => ({
          ...chapter,
          slug: slugify(chapter.title),
          slug_with_section: `${slug}#${slugify(chapter.title)}`
        }))
    };
  });
}
