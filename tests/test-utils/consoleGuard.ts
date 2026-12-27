import { format } from 'node:util';

const GUARDED_LEVELS = ['error', 'warn'] as const;

const unexpectedMessages: string[] = [];

export function guardConsole(): void {
  for (const level of GUARDED_LEVELS) {
    console[level] = (...args: unknown[]) => {
      unexpectedMessages.push(`console.${level}: ${format(...args)}`);
    };
  }
}

export function assertNoConsoleNoise(): void {
  const messages = unexpectedMessages.splice(0);
  if (messages.length === 0) return;
  throw new Error(
    `The test wrote to the console without expecting it:\n${messages.join('\n')}`
  );
}
