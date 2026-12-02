import { registerAnchorPlacementEvidence } from '../../../../../../../_test-support/browser-css/anchor-placement-evidence.mjs';

registerAnchorPlacementEvidence({
  owner: 'popover',
  attribute: 'data-vf-popover-content',
  defaultLtr: 'bottom span-right',
  defaultRtl: 'bottom span-left',
});
