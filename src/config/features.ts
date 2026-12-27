import { parseBooleanEnv } from './env';

export const IS_LOCATION_SHARING_ENABLED: boolean = parseBooleanEnv(
  import.meta.env.VITE_FEATURE_LOCATION_SHARING
);
