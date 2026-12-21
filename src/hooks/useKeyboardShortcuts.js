import { useEffect, useCallback, useRef } from 'react';

export function isEditableTarget(target) {
  if (!target || typeof target !== 'object') {
    return false;
  }
  const tag = String(target.tagName || '').toLowerCase();
  return (
    tag === 'input' ||
    tag === 'textarea' ||
    tag === 'select' ||
    target.isContentEditable === true ||
    target.getAttribute?.('role') === 'textbox'
  );
}

export default function useKeyboardShortcuts({
  onSave,
  onBold,
  onItalic,
  onCommandPalette,
  onPrint,
  onSearch,
  onUndo,
  onRedo,
  formatScoped = false,
}) {
  const handlersRef = useRef({});
  handlersRef.current = {
    onSave,
    onBold,
    onItalic,
    onCommandPalette,
    onPrint,
    onSearch,
    onUndo,
    onRedo,
    formatScoped,
  };

  const handler = useCallback((e) => {
    const handlers = handlersRef.current;
    const isCtrl = e.ctrlKey || e.metaKey;
    const key = String(e.key || '').toLowerCase();
    const target = e.target;
    const editable = isEditableTarget(target);
    const allowedFormat =
      !handlers.formatScoped ||
      (target && String(target.tagName || '').toLowerCase() === 'textarea');

    if (isCtrl && !e.altKey) {
      if (key === 's') {
        e.preventDefault();
        handlers.onSave?.();
      } else if (key === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          handlers.onRedo?.();
        } else {
          handlers.onUndo?.();
        }
      } else if (key === 'y' || (e.shiftKey && key === 'z')) {
        e.preventDefault();
        handlers.onRedo?.();
      } else if (key === 'b' && allowedFormat) {
        e.preventDefault();
        handlers.onBold?.();
      } else if (key === 'i' && allowedFormat) {
        e.preventDefault();
        handlers.onItalic?.();
      } else if (key === 'k' && !e.altKey && !e.shiftKey) {
        e.preventDefault();
        handlers.onCommandPalette?.();
      } else if (key === 'p' && !e.shiftKey) {
        e.preventDefault();
        handlers.onPrint?.();
      }
      return;
    }

    if (e.key === '/' && !editable && !e.altKey && !e.repeat) {
      e.preventDefault();
      handlers.onSearch?.();
    }
  }, []);

  useEffect(() => {
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [handler]);
}
