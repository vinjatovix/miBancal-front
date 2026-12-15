const DELETE_ACCOUNT_CONFIRMATION_WORD = 'ELIMINAR';

export function isDeleteAccountConfirmationValid(input: string): boolean {
  return input.trim() === DELETE_ACCOUNT_CONFIRMATION_WORD;
}
