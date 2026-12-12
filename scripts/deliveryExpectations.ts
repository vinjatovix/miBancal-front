import { request as httpRequest } from 'node:http';
import { request as httpsRequest } from 'node:https';

const REQUEST_TIMEOUT_MS = 10_000;

type HeaderExpectation =
  | string
  | RegExp
  | {
      readonly includes?: readonly string[];
      readonly excludes?: readonly string[];
    };

export interface ResponseExpectation {
  readonly method?: 'GET' | 'HEAD';
  readonly path: string;
  readonly host?: string;
  readonly status?: number;
  readonly headers?: Readonly<Record<string, HeaderExpectation>>;
  readonly absentHeaders?: readonly string[];
  readonly body?: string;
  readonly bodyIncludes?: readonly string[];
  readonly bodyExcludes?: readonly string[];
  readonly location?: string;
}

interface DeliveryResponse {
  readonly status: number;
  readonly headers: Readonly<Record<string, string>>;
  readonly body: string;
}

function send(
  base: string,
  method: string,
  path: string,
  host?: string
): Promise<DeliveryResponse> {
  const url = new URL(path, base);
  const request = url.protocol === 'https:' ? httpsRequest : httpRequest;
  return new Promise((resolve, reject) => {
    const outgoing = request(
      url,
      { method, headers: host ? { host } : {} },
      (incoming) => {
        const chunks: Buffer[] = [];
        incoming.on('data', (chunk: Buffer) => chunks.push(chunk));
        incoming.on('end', () => {
          const headers: Record<string, string> = {};
          for (const [name, value] of Object.entries(incoming.headers)) {
            headers[name] = Array.isArray(value)
              ? value.join(', ')
              : `${value}`;
          }
          resolve({
            status: incoming.statusCode ?? 0,
            headers,
            body: Buffer.concat(chunks).toString('utf8')
          });
        });
      }
    );
    outgoing.setTimeout(REQUEST_TIMEOUT_MS, () => {
      outgoing.destroy(
        new Error(`sin respuesta en ${REQUEST_TIMEOUT_MS / 1000} s`)
      );
    });
    outgoing.on('error', reject);
    outgoing.end();
  });
}

function headerProblems(
  name: string,
  actual: string | undefined,
  expected: HeaderExpectation
): string[] {
  if (actual === undefined) {
    return [`falta la cabecera ${name}`];
  }
  if (typeof expected === 'string') {
    return actual === expected
      ? []
      : [`${name} es «${actual}» y se esperaba «${expected}»`];
  }
  if (expected instanceof RegExp) {
    return expected.test(actual)
      ? []
      : [`${name} es «${actual}» y no cumple ${expected}`];
  }
  const missing = (expected.includes ?? []).filter(
    (part) => !actual.includes(part)
  );
  const forbidden = (expected.excludes ?? []).filter((part) =>
    actual.includes(part)
  );
  return [
    ...missing.map((part) => `${name} no contiene «${part}»`),
    ...forbidden.map((part) => `${name} contiene «${part}»`)
  ];
}

function bodyProblems(
  expectation: ResponseExpectation,
  body: string
): string[] {
  const problems: string[] = [];
  if (expectation.body !== undefined && body !== expectation.body) {
    problems.push(`cuerpo ${JSON.stringify(body)} distinto del esperado`);
  }
  for (const part of expectation.bodyIncludes ?? []) {
    if (!body.includes(part)) problems.push(`el cuerpo no contiene «${part}»`);
  }
  for (const part of expectation.bodyExcludes ?? []) {
    if (body.includes(part)) problems.push(`el cuerpo contiene «${part}»`);
  }
  return problems;
}

function responseProblems(
  expectation: ResponseExpectation,
  response: DeliveryResponse
): string[] {
  const problems: string[] = [];
  if (
    expectation.status !== undefined &&
    response.status !== expectation.status
  ) {
    problems.push(
      `estado ${response.status}, se esperaba ${expectation.status}`
    );
  }
  if (expectation.location !== undefined) {
    problems.push(
      ...headerProblems(
        'location',
        response.headers.location,
        expectation.location
      )
    );
  }
  for (const [name, expected] of Object.entries(expectation.headers ?? {})) {
    const actual = response.headers[name.toLowerCase()];
    problems.push(...headerProblems(name, actual, expected));
  }
  for (const name of expectation.absentHeaders ?? []) {
    if (response.headers[name.toLowerCase()] !== undefined) {
      problems.push(`sobra la cabecera ${name}`);
    }
  }
  return [...problems, ...bodyProblems(expectation, response.body)];
}

export function createDeliveryChecker(base: string) {
  const failures: string[] = [];

  async function expectResponse(
    expectation: ResponseExpectation
  ): Promise<void> {
    const method = expectation.method ?? 'GET';
    const target = expectation.host
      ? `${expectation.path} (Host: ${expectation.host})`
      : expectation.path;
    try {
      const response = await send(
        base,
        method,
        expectation.path,
        expectation.host
      );
      const problems = responseProblems(expectation, response);
      if (problems.length === 0) {
        console.log(`OK ${method} ${target}`);
        return;
      }
      for (const problem of problems) {
        const line = `FALLO ${method} ${target}: ${problem}`;
        failures.push(line);
        console.error(line);
      }
    } catch (error) {
      const line = `FALLO ${method} ${target}: ${String(error)}`;
      failures.push(line);
      console.error(line);
    }
  }

  return { expectResponse, failures };
}
