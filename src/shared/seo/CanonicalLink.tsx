import { toAbsoluteUrl } from './canonicalUrl';

export function CanonicalLink({ path }: { readonly path: string }) {
  return <link rel="canonical" href={toAbsoluteUrl(path)} />;
}
