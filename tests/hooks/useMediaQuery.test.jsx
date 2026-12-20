import { describe, it, expect, afterEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import useMediaQuery from '../../src/hooks/useMediaQuery';

const originalMatchMedia = window.matchMedia;

function installMatchMedia(initialByQuery = {}) {
  const entries = new Map();
  const matchMedia = vi.fn((query) => {
    if (!entries.has(query)) {
      const listeners = new Set();
      const mql = {
        media: query,
        matches: Boolean(initialByQuery[query]),
        addEventListener: vi.fn((event, handler) => {
          if (event === 'change') {
            listeners.add(handler);
          }
        }),
        removeEventListener: vi.fn((event, handler) => {
          if (event === 'change') {
            listeners.delete(handler);
          }
        }),
        change(next) {
          mql.matches = next;
          listeners.forEach((handler) => handler({ matches: next, media: query }));
        },
        listeners,
      };
      entries.set(query, mql);
    }
    return entries.get(query);
  });
  window.matchMedia = matchMedia;
  return {
    matchMedia,
    media: (query) => entries.get(query),
  };
}

describe('useMediaQuery', () => {
  afterEach(() => {
    window.matchMedia = originalMatchMedia;
    vi.restoreAllMocks();
  });

  it('reads the initial match, follows changes live and unsubscribes on unmount', () => {
    const query = '(max-width: 1023px)';
    const { media } = installMatchMedia({ [query]: true });
    const { result, unmount } = renderHook(() => useMediaQuery(query));
    const mql = media(query);

    expect(result.current).toBe(true);
    expect(mql.addEventListener).toHaveBeenCalledWith('change', expect.any(Function));

    act(() => {
      mql.change(false);
    });
    expect(result.current).toBe(false);

    unmount();
    expect(mql.removeEventListener).toHaveBeenCalledWith('change', expect.any(Function));
  });

  it('resubscribes when the query changes', () => {
    const compact = '(max-width: 1023px)';
    const phone = '(max-width: 639px)';
    const { media } = installMatchMedia({ [compact]: false, [phone]: true });
    const { result, rerender } = renderHook(({ query }) => useMediaQuery(query), {
      initialProps: { query: compact },
    });

    expect(result.current).toBe(false);

    rerender({ query: phone });
    expect(result.current).toBe(true);
    expect(media(compact).removeEventListener).toHaveBeenCalled();
    expect(media(phone).addEventListener).toHaveBeenCalledWith('change', expect.any(Function));
  });

  it('answers false when the browser has no matchMedia', () => {
    window.matchMedia = undefined;
    const { result, unmount } = renderHook(() => useMediaQuery('(max-width: 1023px)'));
    expect(result.current).toBe(false);
    expect(() => unmount()).not.toThrow();
  });
});
