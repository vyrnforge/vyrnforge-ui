import { registerAnchorPlacementEvidence } from '../../../../../../../_test-support/browser-css/anchor-placement-evidence.mjs';

registerAnchorPlacementEvidence({
  owner: 'tooltip',
  attribute: 'data-vf-tooltip-content',
  defaultLtr: 'top',
  defaultRtl: 'top',
});
