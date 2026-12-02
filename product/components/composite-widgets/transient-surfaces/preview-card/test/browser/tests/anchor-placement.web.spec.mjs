import { registerAnchorPlacementEvidence } from '../../../../../../../_test-support/browser-css/anchor-placement-evidence.mjs';

registerAnchorPlacementEvidence({
  owner: 'preview-card',
  attribute: 'data-vf-preview-card-content',
  defaultLtr: 'bottom span-right',
  defaultRtl: 'bottom span-left',
});
