import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { ROUTE_CATALOG } from '../src/shared/seo/routeCatalog.ts';
import { replaceRouteMatchers } from './caddyRoutesBlock.ts';

const CADDYFILE_PATH = join(process.cwd(), 'Caddyfile');

const caddyfile = readFileSync(CADDYFILE_PATH, 'utf8');
writeFileSync(CADDYFILE_PATH, replaceRouteMatchers(caddyfile, ROUTE_CATALOG));
