/** Error de negocio con mensaje apto para mostrar al usuario. */
export class AppError extends Error {
  constructor(message: string, public readonly code: 'validation' | 'permission' | 'not_found' | 'conflict' | 'business' = 'business') {
    super(message);
    this.name = 'AppError';
  }
}

export const errorMessage = (err: unknown, fallback = 'Ocurrió un error inesperado. Intentá nuevamente.') =>
  err instanceof AppError ? err.message : fallback;
