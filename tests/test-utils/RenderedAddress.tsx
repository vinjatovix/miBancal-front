import { useLocation } from 'react-router-dom';

export function RenderedAddress() {
  return <p data-testid="rendered-address">{useLocation().pathname}</p>;
}
