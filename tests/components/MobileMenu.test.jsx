import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, cleanup, fireEvent, waitFor, within } from '@testing-library/react';
import MobileMenu from '../../src/components/MobileMenu';
import { translations } from '../../src/data/translations';

const t = translations.en;

const baseProps = (overrides = {}) => ({
  open: true,
  onClose: vi.fn(),
  t,
  lang: 'en',
  onLang: vi.fn(),
  theme: 'dark',
  onToggleTheme: vi.fn(),
  onOpenPanel: vi.fn(),
  onCommandPalette: vi.fn(),
  onAi: vi.fn(),
  onImport: vi.fn(),
  onLetter: vi.fn(),
  onAbout: vi.fn(),
  onUpdate: vi.fn(),
  latestAts: null,
  variantIsDirty: false,
  exports: {
    onPdf: vi.fn(() => true),
    onDocx: vi.fn(() => Promise.resolve(true)),
    onRtf: vi.fn(() => Promise.resolve(true)),
    onPng: vi.fn(() => Promise.resolve(true)),
    onJson: vi.fn(() => Promise.resolve(true)),
    onPortfolio: vi.fn(() => Promise.resolve(true)),
  },
  ...overrides,
});

const renderMenu = (overrides = {}) => {
  const props = baseProps(overrides);
  render(<MobileMenu {...props} />);
  return props;
};

describe('MobileMenu', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders nothing while it is closed', () => {
    const { container } = render(<MobileMenu {...baseProps({ open: false })} />);
    expect(container.firstChild).toBe(null);
  });

  it('lists the tools, actions and export formats of the compact layout', () => {
    renderMenu();
    const dialog = screen.getByRole('dialog', { name: 'Actions' });
    expect(within(dialog).getByText('Tools')).toBeTruthy();
    expect(within(dialog).getByRole('button', { name: /^Styles$/ })).toBeTruthy();
    expect(within(dialog).getByRole('button', { name: /^ATS Score$/ })).toBeTruthy();
    expect(within(dialog).getByRole('button', { name: /^Versions$/ })).toBeTruthy();
    expect(within(dialog).getByRole('button', { name: 'Commands', exact: true })).toBeTruthy();
    expect(within(dialog).getByRole('button', { name: 'AI Assistant', exact: true })).toBeTruthy();
    expect(within(dialog).getByRole('button', { name: 'Import CV', exact: true })).toBeTruthy();
    expect(within(dialog).getByRole('button', { name: 'Cover letter', exact: true })).toBeTruthy();
    expect(within(dialog).getByRole('button', { name: 'Updates', exact: true })).toBeTruthy();
    expect(
      within(dialog).getByRole('button', { name: 'About & Privacy', exact: true }),
    ).toBeTruthy();
    expect(within(dialog).getAllByRole('menuitem')).toHaveLength(6);
  });

  it('closes the menu before handing over to each panel and dialog', () => {
    const props = renderMenu();
    const actions = [
      [/^Styles$/, props.onOpenPanel, 'styles'],
      [/^ATS Score$/, props.onOpenPanel, 'ats'],
      [/^Versions$/, props.onOpenPanel, 'variants'],
      ['Commands', props.onCommandPalette],
      ['AI Assistant', props.onAi],
      ['Import CV', props.onImport],
      ['Cover letter', props.onLetter],
      ['Updates', props.onUpdate],
      ['About & Privacy', props.onAbout],
    ];

    actions.forEach(([name, handler, argument], index) => {
      const callsBefore = handler.mock.calls.length;
      fireEvent.click(screen.getByRole('button', { name }));
      expect(handler).toHaveBeenCalledTimes(callsBefore + 1);
      if (argument) {
        expect(handler).toHaveBeenLastCalledWith(argument);
      }
      expect(props.onClose).toHaveBeenCalledTimes(index + 1);
    });
  });

  it('hides the update row when no update handler is wired', () => {
    renderMenu({ onUpdate: undefined });
    expect(screen.queryByRole('button', { name: 'Updates', exact: true })).toBe(null);
  });

  it('shows the ATS score and a dirty marker on the version row', () => {
    const { rerender } = render(<MobileMenu {...baseProps({ latestAts: { score: 86 } })} />);
    const atsRow = screen.getByRole('button', { name: /^ATS Score/ });
    expect(within(atsRow).getByText('86%').className).toMatch(/bg-emerald-950/);
    expect(within(screen.getByRole('button', { name: /^Versions/ })).queryByText('*')).toBe(null);

    rerender(<MobileMenu {...baseProps({ latestAts: { score: 61 }, variantIsDirty: true })} />);
    const lowerRow = screen.getByRole('button', { name: /^ATS Score/ });
    expect(within(lowerRow).getByText('61%').className).toMatch(/bg-amber-950/);
    expect(within(screen.getByRole('button', { name: /^Versions/ })).getByText('*')).toBeTruthy();
  });

  it('switches language and theme and marks the active option', () => {
    const props = renderMenu();
    const english = screen.getByRole('button', { name: 'EN', exact: true });
    const spanish = screen.getByRole('button', { name: 'ES', exact: true });
    expect(english.getAttribute('aria-pressed')).toBe('true');
    expect(spanish.getAttribute('aria-pressed')).toBe('false');
    expect(english.getAttribute('title')).toBe(t.langEN);
    expect(spanish.getAttribute('title')).toBe(t.langES);

    fireEvent.click(spanish);
    expect(props.onLang).toHaveBeenCalledWith('es');
    fireEvent.click(screen.getByRole('button', { name: t.mobileThemeLight }));
    expect(props.onToggleTheme).toHaveBeenCalledTimes(1);

    cleanup();
    render(<MobileMenu {...baseProps({ lang: 'es', theme: 'light', t: translations.es })} />);
    expect(
      screen.getByRole('button', { name: 'ES', exact: true }).getAttribute('aria-pressed'),
    ).toBe('true');
    expect(screen.getByRole('button', { name: translations.es.mobileThemeDark })).toBeTruthy();
  });

  it('runs an inline export and closes through its completion callback', async () => {
    const props = renderMenu();
    fireEvent.click(screen.getByRole('menuitem', { name: /^Word \(\.docx\)/ }));
    expect(props.exports.onDocx).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(props.onClose).toHaveBeenCalledTimes(1));
  });

  it('closes with Escape and returns focus to the trigger', () => {
    const trigger = document.createElement('button');
    trigger.textContent = 'Open menu';
    document.body.appendChild(trigger);
    trigger.focus();

    const props = baseProps();
    const { rerender } = render(<MobileMenu {...props} />);
    expect(document.activeElement).toBe(screen.getByTitle('Close'));

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(props.onClose).toHaveBeenCalledTimes(1);

    rerender(<MobileMenu {...props} open={false} />);
    expect(document.activeElement).toBe(trigger);
    trigger.remove();
  });
});
