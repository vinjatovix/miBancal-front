export function canonicalUrls(): (string | null)[] {
  return [...document.head.querySelectorAll('link[rel="canonical"]')].map(
    (link) => link.getAttribute('href')
  );
}
