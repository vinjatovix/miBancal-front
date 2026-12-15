export function fieldErrorAria(errorId: string, message?: string) {
  return {
    'aria-invalid': message ? ('true' as const) : ('false' as const),
    'aria-describedby': message ? errorId : undefined
  };
}
