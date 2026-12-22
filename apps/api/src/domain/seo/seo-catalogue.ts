import { CatalogueEntry } from '../analysis/catalogue';

const GOOGLE = 'https://developers.google.com/search/docs';
const WAI = 'https://www.w3.org/WAI/tutorials';

export const SEO_CATALOGUE = {
  'error-status': {
    severity: 'critical',
    title: 'The page answers with an error',
    description:
      'The server did not return a successful status, so the rest of the SEO checks were skipped.',
    impact: 'Search engines do not index pages that answer with an error.',
    recommendation:
      'Make the page answer with status 200. Check it in a private window, without being logged in.',
    referenceUrl:
      'https://developers.google.com/crawling/docs/troubleshooting/http-status-codes',
  },
  noindex: {
    severity: 'critical',
    title: 'The page asks not to be indexed',
    description: 'A robots directive tells search engines to leave it out.',
    impact: 'The page will not appear in search results.',
    recommendation:
      'If the page should be found, remove "noindex" from the robots meta tag or the X-Robots-Tag header.',
    referenceUrl: `${GOOGLE}/crawling-indexing/block-indexing`,
  },
  'blocked-by-robots-txt': {
    severity: 'critical',
    title: 'robots.txt blocks the page',
    description: 'The rules for Googlebot do not let it fetch this page.',
    impact:
      'Search engines cannot read the content, so it hardly appears in results.',
    recommendation:
      'Remove the rule from robots.txt, or add a more specific "Allow" rule for this page.',
    referenceUrl: `${GOOGLE}/crawling-indexing/robots/intro`,
  },
  'missing-title': {
    severity: 'critical',
    title: 'The page has no title',
    description: 'The <title> element is missing or empty.',
    impact:
      'It is the main text of a search result. Without it, search engines make one up.',
    recommendation:
      'Add a <title> that describes the page and names the brand, in 30 to 60 characters.',
    referenceUrl: `${GOOGLE}/appearance/title-link`,
  },
  'access-denied': {
    severity: 'warning',
    title: 'The site did not let Inspectra read the page',
    description:
      'The server denied access, so the SEO checks could not be made. It may only be blocking unknown bots.',
    impact:
      'If search engines are denied access as well, the page will not be indexed.',
    recommendation:
      'Allow "InspectraBot" in the firewall or CDN to analyze the page. Check in Google Search Console that Googlebot can read it.',
    referenceUrl:
      'https://developers.google.com/crawling/docs/troubleshooting/http-status-codes',
  },
  'not-html': {
    severity: 'warning',
    title: 'The address does not return a web page',
    description:
      'The response is not HTML, so the rest of the SEO checks were skipped.',
    impact: 'Titles, descriptions and links cannot be read from it.',
    recommendation:
      'Register the address of an HTML page, or send it with "Content-Type: text/html".',
    referenceUrl: `${GOOGLE}/crawling-indexing/indexable-file-types`,
  },
  'client-rendered': {
    severity: 'warning',
    title: 'The content depends on JavaScript',
    description:
      'The HTML sent by the server has scripts but almost no text. Headings and images were not checked.',
    impact:
      'Google indexes this content later than plain HTML, and other crawlers may never see it.',
    recommendation:
      'Render the main content on the server, or generate it at build time.',
    referenceUrl: `${GOOGLE}/crawling-indexing/javascript/javascript-seo-basics`,
  },
  nofollow: {
    severity: 'warning',
    title: 'Search engines are told not to follow any link',
    description: 'A "nofollow" directive applies to the whole page.',
    impact: 'The pages it links to are harder to discover and rank.',
    recommendation:
      'Remove "nofollow" from the page and use rel="nofollow" only on the links that need it.',
    referenceUrl: `${GOOGLE}/crawling-indexing/robots-meta-tag`,
  },
  'robots-txt-error': {
    severity: 'warning',
    title: 'robots.txt answers with a server error',
    description: 'The server failed when asked for /robots.txt.',
    impact:
      'Google can stop crawling the whole site while robots.txt keeps failing.',
    recommendation:
      'Serve robots.txt with status 200, or answer 404 if you do not need one.',
    referenceUrl: `${GOOGLE}/crawling-indexing/robots/intro`,
  },
  'canonical-elsewhere': {
    severity: 'warning',
    title: 'The canonical URL is another page',
    description:
      'The page tells search engines that the original version is at a different address.',
    impact: 'Search engines may show the other address instead of this one.',
    recommendation:
      'If this is the version to show, point its canonical to itself. Otherwise, register the canonical address in Inspectra.',
    referenceUrl: `${GOOGLE}/crawling-indexing/consolidate-duplicate-urls`,
  },
  'conflicting-canonicals': {
    severity: 'warning',
    title: 'There are several different canonical URLs',
    description: 'The page declares more than one original version.',
    impact: 'Search engines may ignore all of them and choose by themselves.',
    recommendation:
      'Keep a single canonical. Check whether a plugin or template adds a second one.',
    referenceUrl: `${GOOGLE}/crawling-indexing/consolidate-duplicate-urls`,
  },
  'missing-description': {
    severity: 'warning',
    title: 'The page has no description',
    description: 'The description meta tag is missing or empty.',
    impact:
      'Search engines pick a fragment of the page, which may not invite people to click.',
    recommendation:
      'Add a description meta tag that summarizes the page in 70 to 160 characters.',
    referenceUrl: `${GOOGLE}/appearance/snippet`,
  },
  'missing-h1': {
    severity: 'warning',
    title: 'The page has no main heading',
    description: 'There is no H1, or it is empty.',
    impact:
      'Search engines and screen readers lose the clearest hint of what the page is about.',
    recommendation: 'Add one H1 with the subject of the page.',
    referenceUrl: `${WAI}/page-structure/headings/`,
  },
  'images-without-alt': {
    severity: 'warning',
    title: 'Some images have no alternative text',
    description: 'These images have no alt attribute.',
    impact:
      'Image search cannot understand them, and screen readers may read out the file name.',
    recommendation:
      'Describe each image in its alt attribute. Use alt="" for the purely decorative ones.',
    referenceUrl: `${WAI}/images/`,
  },
  'redirect-chain': {
    severity: 'warning',
    title: 'Several redirects are needed to reach the page',
    description: 'The registered address goes through more than one redirect.',
    impact: 'Each step delays visitors and wastes crawling time.',
    recommendation: 'Redirect straight to the final address in a single step.',
    referenceUrl: `${GOOGLE}/crawling-indexing/301-redirects`,
  },
  'missing-canonical': {
    severity: 'info',
    title: 'There is no canonical URL',
    description: 'The page does not say which address is its original version.',
    impact:
      'If it can be reached at several addresses, search engines choose one by themselves.',
    recommendation:
      'Add <link rel="canonical"> with the full address of the page.',
    referenceUrl: `${GOOGLE}/crawling-indexing/consolidate-duplicate-urls`,
  },
  'title-length': {
    severity: 'info',
    title: 'The title could have a better length',
    description: 'Titles work best between 30 and 60 characters.',
    impact:
      'Long titles are cut in search results, and short ones waste the space.',
    recommendation: 'Put the most important words first and adjust the length.',
    referenceUrl: `${GOOGLE}/appearance/title-link`,
  },
  'description-length': {
    severity: 'info',
    title: 'The description could have a better length',
    description: 'Descriptions work best between 70 and 160 characters.',
    impact:
      'Long descriptions are cut in search results, and short ones say too little.',
    recommendation: 'Summarize what the page offers within that length.',
    referenceUrl: `${GOOGLE}/appearance/snippet`,
  },
  'multiple-h1': {
    severity: 'info',
    title: 'There is more than one main heading',
    description: 'The page has several H1 elements.',
    impact: 'It is less clear which one describes the page.',
    recommendation: 'Keep one H1 and turn the others into H2.',
    referenceUrl: `${WAI}/page-structure/headings/`,
  },
  'skipped-heading-level': {
    severity: 'info',
    title: 'Some heading levels are skipped',
    description: 'A heading is more than one level below the previous one.',
    impact: 'The outline of the page is harder to follow with a screen reader.',
    recommendation:
      'Go down one level at a time, for example from H2 to H3. Change the size with CSS.',
    referenceUrl: `${WAI}/page-structure/headings/`,
  },
  'missing-robots-txt': {
    severity: 'info',
    title: 'There is no robots.txt',
    description: 'The site does not have a robots.txt file.',
    impact:
      'Everything can be crawled, but crawlers are not told where the sitemap is.',
    recommendation: 'Publish a robots.txt with a "Sitemap:" line.',
    referenceUrl:
      'https://developers.google.com/crawling/docs/robots-txt/create-robots-txt',
  },
  'missing-sitemap': {
    severity: 'info',
    title: 'No valid sitemap was found',
    description:
      'Neither robots.txt nor /sitemap.xml leads to a valid sitemap.',
    impact: 'New and deep pages can take longer to be discovered.',
    recommendation:
      'Publish an XML sitemap and declare it in robots.txt with a "Sitemap:" line.',
    referenceUrl: `${GOOGLE}/crawling-indexing/sitemaps/build-sitemap`,
  },
  'missing-open-graph': {
    severity: 'info',
    title: 'Links shared on social networks lack a full preview',
    description: 'Some Open Graph tags are missing.',
    impact:
      'Social networks and chats show a poor preview, or none, when someone shares the page.',
    recommendation: 'Add og:title, og:description and og:image to the page.',
    referenceUrl: 'https://ogp.me/',
  },
  'missing-structured-data': {
    severity: 'info',
    title: 'There is no structured data',
    description: 'No JSON-LD, microdata or RDFa was found.',
    impact:
      'The page cannot get rich results such as ratings, prices or breadcrumbs.',
    recommendation:
      'Describe the page with Schema.org vocabulary in JSON-LD, starting with Organization or Product.',
    referenceUrl: `${GOOGLE}/appearance/structured-data/intro-structured-data`,
  },
} satisfies Record<string, CatalogueEntry>;
