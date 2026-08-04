import { createElement, type ReactElement, type ReactNode } from 'react';
import { ImageResponse } from '@vercel/og';

// Plain .ts (no JSX) — Vite+Vercel Node can load this as ESM without a TSX transpile step.
// @vercel/og is supported on the Node.js runtime (not Edge) for /api routes.
export const config = {
  runtime: 'nodejs',
};

const DEFAULT_TITLE = 'Fantasy HoF';
const MAX_TITLE_LENGTH = 48;

function clampTitle(raw: string | null): string {
  const trimmed = raw?.trim() || DEFAULT_TITLE;
  if (trimmed.length <= MAX_TITLE_LENGTH) {
    return trimmed;
  }
  return `${trimmed.slice(0, MAX_TITLE_LENGTH - 1).trimEnd()}…`;
}

function el(
  type: string,
  style: Record<string, string | number>,
  ...children: ReactNode[]
): ReactElement {
  return createElement(type, { style }, ...children);
}

export function GET(req: Request): ImageResponse {
  const url = new URL(req.url);
  const title = clampTitle(url.searchParams.get('title'));
  const isProduct = title === DEFAULT_TITLE;
  const titleSize = isProduct ? 96 : title.length > 28 ? 64 : 80;

  return new ImageResponse(
    el(
      'div',
      {
        height: '100%',
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        padding: '72px 80px',
        backgroundColor: '#0f0f0f',
        backgroundImage:
          'radial-gradient(ellipse 55% 50% at 85% 15%, rgba(201, 162, 39, 0.28) 0%, transparent 60%)',
        color: '#f5f0e8',
        fontFamily: 'Georgia, "Times New Roman", serif',
      },
      el(
        'div',
        {
          display: 'flex',
          fontSize: 28,
          letterSpacing: '0.28em',
          textTransform: 'uppercase',
          color: '#c9a227',
          fontFamily: 'Arial, Helvetica, sans-serif',
          fontWeight: 700,
          marginBottom: 28,
        },
        'Fantasy HoF'
      ),
      el(
        'div',
        {
          display: 'flex',
          fontSize: titleSize,
          lineHeight: 1.05,
          fontWeight: 800,
          letterSpacing: '-0.02em',
          textTransform: 'uppercase',
          fontFamily: 'Arial Black, Arial, Helvetica, sans-serif',
          maxWidth: 980,
        },
        title
      ),
      el('div', {
        display: 'flex',
        marginTop: 28,
        width: 96,
        height: 3,
        backgroundColor: '#c9a227',
      }),
      el(
        'div',
        {
          display: 'flex',
          marginTop: 28,
          fontSize: 32,
          fontStyle: 'italic',
          color: 'rgba(245, 240, 232, 0.65)',
        },
        'Hall of Fame do seu Fantasy'
      )
    ),
    {
      width: 1200,
      height: 630,
    }
  );
}
