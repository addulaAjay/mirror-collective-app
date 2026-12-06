/**
 * Figma Code Connect — OptionsButton
 * Source node: Design-Master-File → MC Component Library → Component (248:2655)
 * Used by: archetype quiz (QuizQuestionsScreen), Reflection Room quiz.
 */
import figma from '@figma/code-connect';
import React from 'react';

import OptionsButton from './OptionsButton';

const NODE_URL =
  'https://www.figma.com/design/CKupz8fZOJEx3IQyUsm4ia/Design-Master-File?node-id=248-2655';

// Component 9 has no Label/Selected properties: one variant enum
// ("Property 1": Frame 247 = unselected, Frame 248 = selected) and a text
// layer named "Text" holding the label.
figma.connect(OptionsButton, NODE_URL, {
  props: {
    label: figma.textContent('Text'),
    selected: figma.enum('Property 1', {
      'Frame 247': false,
      'Frame 248': true,
    }),
  },
  example: ({ label, selected }) => (
    <OptionsButton label={label} selected={selected} onPress={() => {}} />
  ),
});
