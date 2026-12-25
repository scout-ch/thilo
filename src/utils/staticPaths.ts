import { getSections, type SectionT } from './data';

export async function generateSectionPaths(locales: string[], includeLocaleParam = false) {
  const paths: Array<{
    params: { lang?: string; slug: string };
    props: { section: SectionT; locale: string };
  }> = [];
  
  for (const locale of locales) {
    try {
      const sections = await getSections(locale);
      
      for (const section of sections) {
        if (section.slug) {
          const params = includeLocaleParam 
            ? { lang: locale, slug: section.slug }
            : { slug: section.slug };
            
          paths.push({
            params,
            props: { section, locale }
          });
        }
      }
    } catch (error) {
      console.error(`Error loading sections for ${locale}:`, error);
    }
  }
  
  console.log(`Generated ${paths.length} paths for locales: ${locales.join(', ')}`);
  return paths;
}
