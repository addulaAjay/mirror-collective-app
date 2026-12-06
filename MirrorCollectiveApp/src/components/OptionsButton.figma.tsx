/**
 * Figma Code Connect — OptionsButton
 * Source node: Design-Master-File → MC Component Library → Component (248:2655)
 * Used by: archetype quiz (QuizQuestionsScreen), Reflection Room quiz.
 * Property names below are unverified until published (needs FIGMA_ACCESS_TOKEN).
 */
import figma from '@figma/code-connect';
import React from 'react';

import OptionsButton from './OptionsButton';

const NODE_URL =
  'https://www.figma.com/design/CKupz8fZOJEx3IQyUsm4ia/Design-Master-File?node-id=248-2655';

figma.connect(OptionsButton, NODE_URL, {
  props: {
    label: figma.string('Label'),
    selected: figma.boolean('Selected'),
  },
  example: ({ label, selected }) => (
    <OptionsButton label={label} selected={selected} onPress={() => {}} />
  ),
});
