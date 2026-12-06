/**
 * Simula la latencia de red para que los estados de carga sean reales.
 * Al conectar un backend, las funciones de services/ hacen fetch y este helper desaparece.
 * Acepta tareas síncronas o asíncronas y propaga sus errores.
 */
export const LATENCY_MS = 350;

export const delay = <T,>(task: () => T | Promise<T>, ms = LATENCY_MS): Promise<T> =>
  new Promise<T>((resolve, reject) => {
    window.setTimeout(async () => {
      try {
        resolve(await task());
      } catch (error) {
        reject(error);
      }
    }, ms);
  });
