import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { formatFinding } from './findings.ts';
import { findSecurityTxtFindings } from './securityTxtFindings.ts';

const SECURITY_TXT_PATH = 'public/.well-known/security.txt';

const content = readFileSync(join(process.cwd(), SECURITY_TXT_PATH), 'utf8');
const findings = findSecurityTxtFindings(content, new Date()).map((finding) =>
  formatFinding({ ...finding, file: SECURITY_TXT_PATH })
);

if (findings.length > 0) {
  process.stderr.write(`${findings.join('\n')}\n`);
  process.exitCode = 1;
}
