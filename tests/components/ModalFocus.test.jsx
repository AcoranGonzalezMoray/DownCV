import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import ConfirmDialog from '../../src/components/ConfirmDialog';
import CommandPalette from '../../src/components/CommandPalette';
import MobilePanel from '../../src/components/MobilePanel';
import { translations } from '../../src/data/translations';

const t = translations.en;

const confirmProps = (overrides = {}) => ({
  open: true,
  title: 'Delete this CV?',
  message: 'This cannot be undone.',
  confirmLabel: 'Delete',
  cancelLabel: 'Cancel',
  onConfirm: vi.fn(),
  onCancel: vi.fn(),
  ...overrides,
});

const paletteActions = () => ({
  theme: 'dark',
  lang: 'en',
  templateName: (id) => id,
  exportPdf: vi.fn(),
  exportDocx: vi.fn(),
  exportRtf: vi.fn(),
  exportPng: vi.fn(),
  exportJson: vi.fn(),
  exportPortfolio: vi.fn(),
  setViewMode: vi.fn(),
  setActiveSidebar: vi.fn(),
  fitToOnePage: vi.fn(),
  openAi: vi.fn(),
  retakeTour: vi.fn(),
  openImport: vi.fn(),
  openLetter: vi.fn(),
  saveDraft: vi.fn(),
  openLocalFile: vi.fn(),
  saveLocalFile: vi.fn(),
  toggleTheme: vi.fn(),
  setLang: vi.fn(),
  applyPreset: vi.fn(),
});

describe('modal focus handling', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('keeps Tab inside a dialog, starting from the focused confirm button', () => {
    render(<ConfirmDialog {...confirmProps()} />);
    const confirm = screen.getByRole('button', { name: 'Delete' });
    const close = screen.getAllByRole('button', { name: 'Cancel' })[0];
    expect(document.activeElement).toBe(confirm);

    fireEvent.keyDown(document, { key: 'Tab' });
    expect(document.activeElement).toBe(close);

    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(confirm);
  });

  it('returns focus to the element that opened the dialog, even with autoFocus', () => {
    render(<button type="button">Open dialog</button>);
    const trigger = screen.getByRole('button', { name: 'Open dialog' });
    trigger.focus();

    const { rerender } = render(<ConfirmDialog {...confirmProps()} />);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Delete' }));

    rerender(<ConfirmDialog {...confirmProps({ open: false })} />);
    expect(document.activeElement).toBe(trigger);
  });

  it('closes a dialog with Escape and reports it once', () => {
    const all = confirmProps();
    render(<ConfirmDialog {...all} />);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(all.onCancel).toHaveBeenCalledTimes(1);
  });

  it('focuses the command palette input, traps Tab and closes from the backdrop', () => {
    render(<button type="button">Open palette</button>);
    const trigger = screen.getByRole('button', { name: 'Open palette' });
    trigger.focus();
    const onClose = vi.fn();
    const { rerender } = render(
      <CommandPalette open onClose={onClose} actions={paletteActions()} t={t} />,
    );
    const input = screen.getByRole('textbox');
    expect(document.activeElement).toBe(input);

    const options = screen
      .getAllByRole('button')
      .filter((button) => button.dataset.selected !== undefined);
    const last = options[options.length - 1];
    last.focus();
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(document.activeElement).toBe(input);

    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(last);

    const dialog = screen.getByRole('dialog');
    fireEvent.click(dialog.parentElement);
    expect(onClose).toHaveBeenCalledTimes(1);

    rerender(<CommandPalette open={false} onClose={onClose} actions={paletteActions()} t={t} />);
    expect(document.activeElement).toBe(trigger);
  });

  it('traps focus in a side panel and skips its non-tab backdrop button', () => {
    render(
      <MobilePanel open title="Styles" closeLabel="Close" onClose={vi.fn()}>
        <button type="button">First control</button>
        <button type="button">Last control</button>
      </MobilePanel>,
    );
    const close = screen
      .getAllByRole('button', { name: 'Close' })
      .find((button) => button.tabIndex !== -1);
    expect(document.activeElement).toBe(close);

    const lastControl = screen.getByRole('button', { name: 'Last control' });
    lastControl.focus();
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(document.activeElement).toBe(close);
  });
});
