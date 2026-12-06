/**
 * Echo Map view model (handoff V1.1 §7, §9, §14). Same states as Echo
 * Signature (see signatureView), but the Map draws every active family in the
 * backend's ranking, at most six, never padded.
 */

import { snapshotView, type SignatureView } from './signatureView';
import type { SnapshotStoreState } from './snapshotStore';

export const MAP_MAX_ORBITS = 6;

export type MapView = SignatureView;

export function mapView(state: SnapshotStoreState): MapView {
  return snapshotView(state, MAP_MAX_ORBITS);
}
