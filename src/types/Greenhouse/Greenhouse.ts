export interface GreenhousePosition {
  readonly x: number;
  readonly y: number;
}

export interface GreenhouseShape {
  readonly kind: 'rectangle';
}

export interface GreenhouseSummary {
  readonly id: string;
  readonly name: string;
  readonly width: number;
  readonly height: number;
  readonly shape: GreenhouseShape;
  readonly position: GreenhousePosition | null;
  readonly rotation: number;
  readonly version: number;
}

export interface Greenhouse {
  readonly id: string;
  readonly locationId: string;
  readonly name: string;
  readonly width: number;
  readonly height: number;
  readonly shape: GreenhouseShape;
  readonly position: GreenhousePosition | null;
  readonly rotation: number;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly version: number;
}

export interface CreateGreenhouseRequest {
  readonly id: string;
  readonly name: string;
  readonly width: number;
  readonly height: number;
  readonly shape?: GreenhouseShape;
  readonly position?: GreenhousePosition | null;
  readonly rotation?: number;
}

export interface UpdateGreenhouseRequest {
  readonly name?: string;
  readonly width?: number;
  readonly height?: number;
  readonly shape?: GreenhouseShape;
  readonly position?: GreenhousePosition | null;
  readonly rotation?: number;
}
