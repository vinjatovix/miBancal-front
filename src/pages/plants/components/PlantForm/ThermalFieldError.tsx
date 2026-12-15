interface ThermalFieldErrorProps {
  readonly id: string;
  readonly message?: string;
}

export function ThermalFieldError({ id, message }: ThermalFieldErrorProps) {
  if (!message) return null;
  return (
    <span id={id} role="alert" className="plant-form__error">
      {message}
    </span>
  );
}
