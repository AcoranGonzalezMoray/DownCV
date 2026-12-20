import { useRef } from 'react';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, cleanup, fireEvent, act } from '@testing-library/react';
import useModalFocus, { focusableWithin } from '../../src/hooks/useModalFocus';

function FocusTrap({ open, onClose, initialFocusRef, returnFocusRef }) {
  const ref = useRef(null);
  useModalFocus({
    open,
    containerRef: ref,
    onClose,
    initialFocusRef,
    returnFocusRef,
  });
  if (!open) {
    return null;
  }
  return (
    <div ref={ref} role="dialog" aria-label="Trap">
      <button type="button">First control</button>
      <button type="button" data-modal-initial-focus>
        Default initial
      </button>
      <button type="button" ref={initialFocusRef}>
        Custom initial
      </button>
      <button type="button">Last control</button>
    </div>
  );
}

function EmptyTrap({ open }) {
  const ref = useRef(null);
  useModalFocus({ open, containerRef: ref, onClose: vi.fn() });
  if (!open) {
    return null;
  }
  return (
    <div ref={ref} role="dialog" aria-label="Empty">
      No controls here
    </div>
  );
}

describe('focusableWithin', () => {
  afterEach(() => cleanup());

  it('keeps only controls that can receive keyboard focus', () => {
    const root = document.createElement('div');
    root.innerHTML = `
      <a href="#top">Visible link</a>
      <button type="button">Visible button</button>
      <button type="button" disabled>Disabled</button>
      <button type="button" tabindex="-1">Removed from tab order</button>
      <input type="hidden" value="Hidden input">
      <input type="file" aria-label="File input">
      <div hidden><button type="button">Hidden ancestor</button></div>
      <div aria-hidden="true"><button type="button">Hidden region</button></div>
      <button type="button" aria-hidden="true">Hidden itself</button>
    `;

    expect(focusableWithin(root).map((node) => node.textContent)).toEqual([
      'Visible link',
      'Visible button',
    ]);
  });

  it('returns nothing when there is no container', () => {
    expect(focusableWithin(null)).toEqual([]);
    expect(focusableWithin(undefined)).toEqual([]);
  });
});

describe('useModalFocus', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('prefers the explicit initial focus, traps Tab and restores focus on close', () => {
    render(<button type="button">Outside trigger</button>);
    const trigger = screen.getByRole('button', { name: 'Outside trigger' });
    trigger.focus();
    const initialFocusRef = { current: null };
    const onClose = vi.fn();
    const { rerender } = render(
      <FocusTrap open onClose={onClose} initialFocusRef={initialFocusRef} />,
    );

    expect(document.activeElement.textContent).toBe('Custom initial');

    const last = screen.getByRole('button', { name: 'Last control' });
    last.focus();
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(document.activeElement.textContent).toBe('First control');

    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    expect(document.activeElement.textContent).toBe('Last control');

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);

    rerender(<FocusTrap open={false} onClose={onClose} initialFocusRef={initialFocusRef} />);
    expect(document.activeElement).toBe(trigger);
  });

  it('uses the default initial focus and an explicit return target', () => {
    const returnTarget = document.createElement('button');
    returnTarget.type = 'button';
    returnTarget.textContent = 'Return here';
    document.body.appendChild(returnTarget);
    const returnFocusRef = { current: returnTarget };

    const { rerender } = render(
      <FocusTrap open onClose={vi.fn()} returnFocusRef={returnFocusRef} />,
    );
    expect(document.activeElement.textContent).toBe('Default initial');

    rerender(<FocusTrap open={false} onClose={vi.fn()} returnFocusRef={returnFocusRef} />);
    expect(document.activeElement).toBe(returnTarget);
    returnTarget.remove();
  });

  it('prevents Tab from leaving a dialog with no focusable controls', () => {
    render(<EmptyTrap open />);
    const event = new KeyboardEvent('keydown', {
      key: 'Tab',
      bubbles: true,
      cancelable: true,
    });
    act(() => {
      document.dispatchEvent(event);
    });
    expect(event.defaultPrevented).toBe(true);
  });
});
