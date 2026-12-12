import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { propertyContractProfile, projectPropertyContractUsage } from './property-contracts.mjs';
import { resolveStudioConfiguration } from './studio-configuration.mjs';

it('shares reviewed state and orientation fields including collection members without altering resolved configuration', () => {
  const cases = [
    [
      "product/components/composite-widgets/choice-value/range-slider/docs/studio.json",
      [
        [
          "disabled",
          "interaction.disabled"
        ]
      ]
    ],
    [
      "product/components/composite-widgets/choice-value/rating/docs/studio.json",
      [
        [
          "disabled",
          "interaction.disabled"
        ]
      ]
    ],
    [
      "product/components/composite-widgets/compound-fields/color-picker/docs/studio.json",
      [
        [
          "disabled",
          "interaction.disabled"
        ]
      ]
    ],
    [
      "product/components/composite-widgets/compound-fields/file-uploader/docs/studio.json",
      [
        [
          "disabled",
          "interaction.disabled"
        ]
      ]
    ],
    [
      "product/components/composite-widgets/disclosure-view-switching/disclosure/docs/studio.json",
      [
        [
          "disabled",
          "interaction.disabled"
        ]
      ]
    ],
    [
      "product/components/interactive-controls/file-input/docs/studio.json",
      [
        [
          "disabled",
          "interaction.disabled"
        ]
      ]
    ],
    [
      "product/components/interactive-controls/slider/docs/studio.json",
      [
        [
          "disabled",
          "interaction.disabled"
        ],
        [
          "invalid",
          "forms.invalid"
        ],
        [
          "control-orientation-horizontal",
          "layout.orientation-horizontal"
        ]
      ]
    ],
    [
      "product/components/composite-widgets/commands-actions/toolbar/docs/studio.json",
      [
        [
          "control-orientation-horizontal",
          "layout.orientation-horizontal"
        ]
      ]
    ],
    [
      "product/components/composite-widgets/disclosure-view-switching/tabs/docs/studio.json",
      [
        [
          "control-orientation-horizontal",
          "layout.orientation-horizontal"
        ]
      ]
    ],
    [
      "product/components/composition-primitives/divider/docs/studio.json",
      [
        [
          "control-orientation-horizontal",
          "layout.orientation-horizontal"
        ]
      ]
    ],
    [
      "product/components/application-structures/side-nav/docs/studio.json",
      [
        [
          "control-orientation-vertical",
          "layout.orientation-vertical"
        ]
      ]
    ],
    [
      "product/components/composite-widgets/commands-actions/split-button/docs/studio.json",
      [
        [
          "disabled",
          "interaction.disabled"
        ]
      ]
    ],
    [
      "product/patterns/button-group/docs/studio.json",
      [
        [
          "group-orientation",
          "layout.group-orientation"
        ],
        [
          "disabled",
          "interaction.disabled"
        ]
      ]
    ]
  ];
  for (const [path, refs] of cases) {
    const authored = JSON.parse(readFileSync(new URL('../../'+path,import.meta.url),'utf8')).configuration;
    const profiles = new Map(refs.map(([profile,contract])=>[contract,profile]));
    const usage = projectPropertyContractUsage(authored);
    for (const [contract, profile] of profiles) {
      expect(propertyContractProfile(contract),path).toBe(profile);
      const entries = usage.shared.filter(entry=>entry.contract.id===contract);
      expect(entries,path).toHaveLength(1);
      if (contract==='interaction.disabled' && /split-button|button-group/.test(path)) expect(entries[0].parent).toEqual(['items']);
    }
    const revert = fields => fields.map(field => {
      if (profiles.has(field.contract)) { const {contract,...rest}=field; return {profile:profiles.get(contract),...rest}; }
      return field.kind==='collection'?{...field,itemFields:revert(field.itemFields)}:field;
    });
    expect(resolveStudioConfiguration(authored),path).toEqual(resolveStudioConfiguration({...authored,fields:revert(authored.fields)}));
  }
});
