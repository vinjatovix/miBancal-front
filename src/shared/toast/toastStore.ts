export const TOAST_VARIANTS = {
  error: 'error',
  success: 'success',
  warning: 'warning',
  info: 'info'
} as const;

export type ToastVariant = (typeof TOAST_VARIANTS)[keyof typeof TOAST_VARIANTS];

export interface ToastAction {
  readonly label: string;
  readonly onSelect: () => void;
}

export interface ToastItem {
  readonly id: string;
  readonly title?: string;
  readonly message: string;
  readonly variant: ToastVariant;
  readonly duration: number;
  readonly isPinned?: boolean;
  readonly actions?: readonly ToastAction[];
  readonly createdAt: number;
}

export interface ToastInput {
  readonly id?: string;
  readonly title?: string;
  readonly message: string;
  readonly variant?: ToastVariant;
  readonly duration?: number;
  readonly isPinned?: boolean;
  readonly actions?: readonly ToastAction[];
}

export interface ToastStore {
  addToast(input: ToastInput): string;
  dismissToast(id: string): void;
  dismissUnpinnedToasts(): void;
  clearToasts(): void;
  subscribe(listener: () => void): () => void;
  getSnapshot(): readonly ToastItem[];
}

export const MAX_VISIBLE_TOASTS = 3;
export const DEFAULT_SUCCESS_TOAST_DURATION = 5000;
export const ACTION_TOAST_DURATION = 10000;

class ReactiveToastStore implements ToastStore {
  private toasts: readonly ToastItem[] = [];
  private readonly listeners = new Set<() => void>();

  public getSnapshot = (): readonly ToastItem[] => {
    return this.toasts;
  };

  public subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  public addToast = (input: ToastInput): string => {
    const id = input.id ?? crypto.randomUUID();
    const variant = input.variant ?? TOAST_VARIANTS.error;
    const defaultDuration =
      variant === TOAST_VARIANTS.success ? DEFAULT_SUCCESS_TOAST_DURATION : 0;
    const duration = input.duration ?? defaultDuration;
    const createdAt = Date.now();

    const newToast: ToastItem = {
      id,
      title: input.title,
      message: input.message,
      variant,
      duration,
      isPinned: input.isPinned,
      actions: input.actions,
      createdAt
    };

    this.toasts = [...this.makeRoom(), newToast];
    this.notify();
    return id;
  };

  public dismissToast = (id: string): void => {
    this.keepToasts((item) => item.id !== id);
  };

  public dismissUnpinnedToasts = (): void => {
    this.keepToasts((item) => item.isPinned === true);
  };

  public clearToasts = (): void => {
    this.keepToasts(() => false);
  };

  private makeRoom(): readonly ToastItem[] {
    if (this.toasts.length < MAX_VISIBLE_TOASTS) return this.toasts;
    const evicted =
      this.toasts.find((item) => !item.isPinned) ?? this.toasts[0];
    return this.toasts.filter((item) => item !== evicted);
  }

  private keepToasts(shouldKeep: (item: ToastItem) => boolean): void {
    const nextQueue = this.toasts.filter(shouldKeep);
    if (nextQueue.length !== this.toasts.length) {
      this.toasts = nextQueue;
      this.notify();
    }
  }

  private notify(): void {
    this.listeners.forEach((listener) => {
      listener();
    });
  }
}

export const toastStore: ToastStore = new ReactiveToastStore();
