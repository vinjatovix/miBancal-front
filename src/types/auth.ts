export const USER_ROLES = {
  admin: 'admin',
  user: 'user',
  collaborator: 'collaborator'
} as const;

export type UserRole = (typeof USER_ROLES)[keyof typeof USER_ROLES];

export interface AuthUser {
  readonly id: string;
  readonly email: string;
  readonly username: string;
  readonly roles: readonly UserRole[];
}

export interface JwtPayload {
  readonly sid?: string;
  readonly id: string;
  readonly email: string;
  readonly username: string;
  readonly roles: readonly UserRole[];
  readonly iat: number;
  readonly exp: number;
}

export interface AuthSession {
  readonly token: string;
  readonly user: AuthUser;
  readonly expiresAt: number;
}

export interface LoginCredentials {
  readonly email: string;
  readonly password: string;
}

export interface RegisterData {
  readonly id: string;
  readonly email: string;
  readonly username: string;
  readonly password: string;
  readonly repeatPassword: string;
  readonly acceptedTermsVersion: string;
}

export interface ActivateAccountData {
  readonly token: string;
}

export interface ForgotPasswordData {
  readonly email: string;
}

export interface ResetPasswordData {
  readonly token: string;
  readonly password: string;
  readonly repeatPassword: string;
}

export interface AuthenticateWithGoogleData {
  readonly idToken: string;
  readonly acceptedTermsVersion: string;
}

export interface AuthenticateWithGithubData {
  readonly code: string;
  readonly codeVerifier: string;
  readonly acceptedTermsVersion: string;
}

export interface AuthTokenResponse {
  readonly token: string;
}

export interface UpdatePasswordData {
  readonly oldPassword: string;
  readonly password: string;
  readonly repeatPassword: string;
}

export interface UpdatePasswordResponse {
  readonly message: string;
}

export interface LoginNavigationState {
  readonly ssoError?: string;
  readonly error?: string;
  readonly from?:
    | string
    | {
        readonly pathname: string;
        readonly search?: string;
        readonly hash?: string;
      };
  readonly scrollY?: number;
}

export interface LoginRestoreScrollState {
  readonly restoreScrollY?: number;
}

export interface SsoCallbackQueryParams {
  readonly code?: string | null;
  readonly state?: string | null;
  readonly error?: string | null;
  readonly error_description?: string | null;
}

export interface AuthServiceContract {
  register(dto: RegisterData): Promise<void>;
  activate(dto: ActivateAccountData): Promise<void>;
  login(dto: LoginCredentials): Promise<AuthTokenResponse>;
  authenticateWithGoogle(
    dto: AuthenticateWithGoogleData
  ): Promise<AuthTokenResponse>;
  authenticateWithGithub(
    dto: AuthenticateWithGithubData
  ): Promise<AuthTokenResponse>;
  refreshToken(): Promise<AuthTokenResponse>;
  logout(): Promise<void>;
  logoutAll(): Promise<void>;
  forgotPassword(dto: ForgotPasswordData): Promise<void>;
  resetPassword(dto: ResetPasswordData): Promise<void>;
  updatePassword(dto: UpdatePasswordData): Promise<UpdatePasswordResponse>;
}
