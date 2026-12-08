import { useEffect, type RefObject } from 'react';

/** Cierra un popover al tocar fuera de él o al pulsar Escape. `onClose` debe ser estable (useCallback). */
export function useDismiss(open: boolean, onClose: () => void, ref: RefObject<HTMLElement>): void {
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) onClose();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, onClose, ref]);
}
