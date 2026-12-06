/**
 * Figma Code Connect — Button
 * Source node: MC Component Library → Buttons (125:440)
 * Figma properties: Style (Primary|Secondary|Link), Size (L|S),
 * State (Inactive|Active|Disabled); label is the text layer "TEXT".
 *
 * After editing, publish with:
 *   FIGMA_ACCESS_TOKEN=$(security find-generic-password -s figma-personal -w) \
 *     npx figma connect publish
 */
import figma from '@figma/code-connect';
import React from 'react';

import Button from './Button';

const NODE_URL =
  'https://www.figma.com/design/qhHkoRlenVWZ03nkGi9LEp/MC-Component-Library?node-id=125-440';

const shared = {
  title: figma.textContent('TEXT'),
  size: figma.enum('Size', { L: 'L', S: 'S' }),
  active: figma.enum('State', {
    Active: true,
    Inactive: false,
    Disabled: false,
  }),
  disabled: figma.enum('State', {
    Disabled: true,
    Active: false,
    Inactive: false,
  }),
};

figma.connect(Button, NODE_URL, {
  variant: { Style: 'Primary' },
  props: shared,
  example: ({ title, size, active, disabled }) => (
    <Button
      variant="primary"
      title={title}
      size={size}
      active={active}
      disabled={disabled}
      onPress={() => {}}
    />
  ),
});

figma.connect(Button, NODE_URL, {
  variant: { Style: 'Secondary' },
  props: shared,
  example: ({ title, size, active, disabled }) => (
    <Button
      variant="secondary"
      title={title}
      size={size}
      active={active}
      disabled={disabled}
      onPress={() => {}}
    />
  ),
});

figma.connect(Button, NODE_URL, {
  variant: { Style: 'Link' },
  props: {
    title: figma.textContent('TEXT'),
    disabled: figma.enum('State', {
      Disabled: true,
      Active: false,
      Inactive: false,
    }),
  },
  example: ({ title, disabled }) => (
    <Button
      variant="link"
      title={title}
      disabled={disabled}
      onPress={() => {}}
    />
  ),
});
