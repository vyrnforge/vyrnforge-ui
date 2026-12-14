import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { propertyContractProfile } from './property-contracts.mjs';
import { resolveStudioConfiguration } from './studio-configuration.mjs';

it('reuses actual Chip composition, native media and anchored overlay definitions without altering resolved metadata', () => {
  const cases = [
    [
      "product/components/composite-widgets/collection-selection/tag-group/docs/studio.json",
      [
        [
          "semantic-tone",
          "appearance.chip-tone"
        ],
        [
          "filled-outlined",
          "appearance.chip-variant"
        ],
        [
          "wrap-label",
          "typography.chip-wrap"
        ]
      ]
    ],
    [
      "product/components/elemental-primitives/media/image/docs/studio.json",
      [
        [
          "image-src",
          "media.source"
        ],
        [
          "image-srcset",
          "media.source-set"
        ],
        [
          "image-loading",
          "media.loading"
        ],
        [
          "image-decoding",
          "media.decoding"
        ],
        [
          "image-fit",
          "media.object-fit"
        ],
        [
          "image-position",
          "media.object-position"
        ]
      ]
    ],
    [
      "product/components/composite-widgets/transient-surfaces/popover/docs/studio.json",
      [
        [
          "anchored-placement",
          "overlay.anchored-placement"
        ],
        [
          "open-state",
          "overlay.open-state"
        ]
      ]
    ],
    [
      "product/components/composite-widgets/transient-surfaces/preview-card/docs/studio.json",
      [
        [
          "anchored-placement",
          "overlay.anchored-placement"
        ],
        [
          "open-state",
          "overlay.open-state"
        ]
      ]
    ]
  ];
  for (const [path, refs] of cases) {
    const authored=JSON.parse(readFileSync(new URL('../../'+path,import.meta.url),'utf8')).configuration;
    const profiles=new Map(refs.map(([profile,contract])=>[contract,profile]));
    for (const [contract,profile] of profiles) {
      expect(propertyContractProfile(contract),path).toBe(profile);
      expect(authored.fields.filter(field=>field.contract===contract),path).toHaveLength(1);
    }
    const legacy={...authored,fields:authored.fields.map(field=>{
      if (!profiles.has(field.contract)) return field;
      const {contract,...rest}=field;return {profile:profiles.get(contract),...rest};
    })};
    expect(resolveStudioConfiguration(authored),path).toEqual(resolveStudioConfiguration(legacy));
  }
});
