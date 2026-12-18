import { useEffect, useRef } from 'react';

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"]):not([type="file"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'summary',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

export function focusableWithin(container) {
  if (!container) {
    return [];
  }
  return Array.from(container.querySelectorAll(FOCUSABLE_SELECTOR)).filter(
    (node) =>
      node.getAttribute('tabindex') !== '-1' &&
      node.getAttribute('aria-hidden') !== 'true' &&
      !node.closest('[aria-hidden="true"]') &&
      !node.closest('[hidden]'),
  );
}

/**
 * Traps Tab inside a dialog, closes it with Escape and gives focus back to
 * whatever was focused before it opened. Callbacks and refs are kept fresh so
 * the trap is only re-attached when the modal actually opens or closes.
 */
export default function useModalFocus({
  open,
  containerRef,
  onClose,
  initialFocusRef = null,
  returnFocusRef = null,
}) {
  const onCloseRef = useRef(onClose);
  const containerRefLatest = useRef(containerRef);
  const initialFocusLatest = useRef(initialFocusRef);
  const returnFocusLatest = useRef(returnFocusRef);
  const wasOpenRef = useRef(false);
  const previousFocusRef = useRef(null);
  onCloseRef.current = onClose;
  containerRefLatest.current = containerRef;
  initialFocusLatest.current = initialFocusRef;
  returnFocusLatest.current = returnFocusRef;

  if (open && !wasOpenRef.current) {
    previousFocusRef.current =
      returnFocusLatest.current?.current ||
      (document.activeElement && document.activeElement !== document.body
        ? document.activeElement
        : null);
  }
  wasOpenRef.current = open;

  useEffect(() => {
    if (!open) {
      return undefined;
    }
    const previous = previousFocusRef.current;

    const focusInitial = () => {
      const container = containerRefLatest.current?.current;
      if (!container) {
        return;
      }
      if (container.contains(document.activeElement)) {
        return;
      }
      const preferred =
        initialFocusLatest.current?.current ||
        container.querySelector('[data-modal-initial-focus]');
      if (preferred && container.contains(preferred)) {
        preferred.focus?.();
        return;
      }
      const items = focusableWithin(container);
      items[0]?.focus?.();
    };
    focusInitial();

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        onCloseRef.current?.(event);
        return;
      }
      if (event.key !== 'Tab') {
        return;
      }
      const container = containerRefLatest.current?.current;
      if (!container) {
        return;
      }
      const items = focusableWithin(container);
      if (items.length === 0) {
        event.preventDefault();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const activeElement = document.activeElement;
      const inside = container.contains(activeElement);
      if (event.shiftKey) {
        if (!inside || activeElement === first) {
          event.preventDefault();
          last.focus();
        }
      } else if (!inside || activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      const target = returnFocusLatest.current?.current || previous;
      if (target?.isConnected && typeof target.focus === 'function') {
        target.focus();
      }
      previousFocusRef.current = null;
    };
  }, [open]);
}
