/**
 * Figma Code Connect — PledgeCauseCard
 * Source node: Dev-Master-File → V2 → Component 8 / Open state (8162:2403).
 * Text layers: "CAUSE" (name), "One-line description", "Name of Profit"
 * (partner). The card's button is passed in as `footer`.
 *
 * Publish with:
 *   FIGMA_ACCESS_TOKEN=$(security find-generic-password -s figma-personal -w) \
 *     npx figma connect publish
 */
import figma from '@figma/code-connect';
import React from 'react';

import PledgeCauseCard from './PledgeCauseCard';

const NODE_URL =
  'https://www.figma.com/design/xn6MdQV0gGGeedaFtHWWCo/Dev-Master-File?node-id=8162-2403';

figma.connect(PledgeCauseCard, NODE_URL, {
  props: {
    name: figma.textContent('CAUSE'),
    description: figma.textContent('One-line description'),
    partnerName: figma.textContent('Name of Profit'),
  },
  example: ({ name, description, partnerName }) => (
    <PledgeCauseCard
      causeId="mental-health"
      name={name}
      description={description}
      partnerName={partnerName}
      showStar
    />
  ),
});
