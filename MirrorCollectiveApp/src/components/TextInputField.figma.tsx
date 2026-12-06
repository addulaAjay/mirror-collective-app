/**
 * Figma Code Connect — TextInputField
 * Source node: MC Component Library → Text Field (147:967)
 * Figma properties: Field Size (L|S), State (Active|Inactive),
 * Helper Text (Default|No|Yes); text layers "Label", "Input",
 * "Helper text if needed".
 */
import figma from '@figma/code-connect';
import React from 'react';

import TextInputField from './TextInputField';

const NODE_URL =
  'https://www.figma.com/design/qhHkoRlenVWZ03nkGi9LEp/MC-Component-Library?node-id=147-967';

figma.connect(TextInputField, NODE_URL, {
  props: {
    label: figma.textContent('Label'),
    placeholder: figma.textContent('Input'),
    size: figma.enum('Field Size', { L: 'L', S: 'S' }),
    helperText: figma.enum('Helper Text', {
      Yes: figma.textContent('Helper text if needed'),
    }),
  },
  example: ({ label, placeholder, size, helperText }) => (
    <TextInputField
      label={label}
      placeholder={placeholder}
      size={size}
      helperText={helperText}
    />
  ),
});
