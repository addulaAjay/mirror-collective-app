/**
 * Tests for the reusable InfoOverlay.
 *  - Renders the first page header + body.
 *  - Tapping the next arrow advances the page.
 *  - Tapping the back arrow on page 2 returns to page 1.
 *  - X close button fires onDismiss.
 */

import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

(jest.requireMock('react-native') as Record<string, unknown>).Pressable =
  'Pressable';

import { fontFamily } from '@theme';

import InfoOverlay, { type InfoPage } from '../components/InfoOverlay';
import { trendColor } from '../components/trendColors';

const pages: InfoPage[] = [
  {
    header: 'PAGE ONE',
    body: 'First body.',
    footer: 'first italic footer',
  },
  {
    header: 'PAGE TWO',
    subhead: 'sub line',
    body: 'Second body.',
    footer: 'second italic footer',
  },
];

describe('InfoOverlay', () => {
  it('renders the first page by default', () => {
    const { getByText } = render(
      <InfoOverlay pages={pages} onDismiss={() => {}} />,
    );
    expect(getByText('PAGE ONE')).toBeTruthy();
    expect(getByText('First body.')).toBeTruthy();
    expect(getByText('first italic footer')).toBeTruthy();
  });

  it('Next arrow advances to the second page', () => {
    const { getByText, getByLabelText } = render(
      <InfoOverlay pages={pages} onDismiss={() => {}} />,
    );
    fireEvent.press(getByLabelText('Next'));
    expect(getByText('PAGE TWO')).toBeTruthy();
    expect(getByText('sub line')).toBeTruthy();
    expect(getByText('Second body.')).toBeTruthy();
  });

  it('Previous arrow returns from page 2 to page 1', () => {
    const { getByText, getByLabelText } = render(
      <InfoOverlay pages={pages} onDismiss={() => {}} />,
    );
    fireEvent.press(getByLabelText('Next'));
    fireEvent.press(getByLabelText('Previous'));
    expect(getByText('PAGE ONE')).toBeTruthy();
  });

  it('Close X fires onDismiss', () => {
    const onDismiss = jest.fn();
    const { getByLabelText } = render(
      <InfoOverlay pages={pages} onDismiss={onDismiss} />,
    );
    fireEvent.press(getByLabelText('Close'));
    expect(onDismiss).toHaveBeenCalled();
  });

  it('does not render nav arrows when only one page is provided', () => {
    const single: InfoPage[] = [pages[0]];
    const { queryByLabelText } = render(
      <InfoOverlay pages={single} onDismiss={() => {}} />,
    );
    expect(queryByLabelText('Next')).toBeNull();
    expect(queryByLabelText('Previous')).toBeNull();
  });
});

// Dev-Master info cards (7961:2328, 7128:10402, 7959:2267): star divider on
// some pages, left-aligned lists with a coloured (trend) or bold lead.
describe('InfoOverlay — Figma card content', () => {
  const flat = (s: unknown): Record<string, unknown> =>
    Array.isArray(s)
      ? Object.assign({}, ...s.filter(Boolean).map(flat))
      : ((s ?? {}) as Record<string, unknown>);

  it('shows the star divider only on pages that ask for it', () => {
    const { queryByTestId, getByLabelText } = render(
      <InfoOverlay
        pages={[
          { header: 'STARRED', star: true, body: 'a' },
          { header: 'PLAIN', body: 'b' },
        ]}
        onDismiss={() => {}}
      />,
    );
    // The star is decorative (hidden from screen readers).
    const hidden = { includeHiddenElements: true };
    expect(queryByTestId('info-star', hidden)).toBeTruthy();
    fireEvent.press(getByLabelText('Next'));
    expect(queryByTestId('info-star', hidden)).toBeNull();
  });

  it('renders list items with a trend-coloured or semi-bold lead', () => {
    const { getByText } = render(
      <InfoOverlay
        pages={[
          {
            header: 'LIST',
            list: [
              {
                lead: 'Amber',
                trend: 'rising',
                text: '▲ Rising',
                bullet: true,
              },
              { lead: 'High:', text: 'stronger pull.' },
            ],
          },
        ]}
        onDismiss={() => {}}
      />,
    );
    const amber = flat(getByText('Amber').props.style);
    expect(amber.color).toBe(trendColor('rising'));
    const high = flat(getByText('High:').props.style);
    expect(high.fontFamily).toBe(fontFamily.bodySemiBold);
    expect(getByText(/stronger pull\./)).toBeTruthy();
  });
});

// Dev-Master 7128:8843 / 7961:2328: bulleted lists use a "•" marker column
// (hanging indent); compact lists drop the blank line between items.
describe('InfoOverlay — bulleted lists', () => {
  const hidden = { includeHiddenElements: true };

  it('draws one marker per item and lead-less items as plain text', () => {
    const { getAllByText, getByText } = render(
      <InfoOverlay
        pages={[
          {
            header: 'WHEN',
            listMarkers: true,
            compactList: true,
            list: [{ text: 'Before a talk' }, { text: 'When spiraling' }],
          },
        ]}
        onDismiss={() => {}}
      />,
    );
    expect(getAllByText('•', hidden)).toHaveLength(2);
    expect(getByText('Before a talk')).toBeTruthy();
    expect(getByText('When spiraling')).toBeTruthy();
  });

  it('draws no marker column for plain lists', () => {
    const { queryAllByText } = render(
      <InfoOverlay
        pages={[{ header: 'PLAIN', list: [{ lead: 'High:', text: 'x' }] }]}
        onDismiss={() => {}}
      />,
    );
    expect(queryAllByText('•', hidden)).toHaveLength(0);
  });
});

// Dev-Master 7959:2267 sets the two Motif paragraphs as separate text nodes.
it('renders blank-line separated body text as separate paragraphs', () => {
  const { getByText } = render(
    <InfoOverlay
      pages={[{ header: 'P', body: 'First para.\n\nSecond para.' }]}
      onDismiss={() => {}}
    />,
  );
  expect(getByText('First para.')).toBeTruthy();
  expect(getByText('Second para.')).toBeTruthy();
});
