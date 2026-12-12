import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { propertyContractProfile } from './property-contracts.mjs';
import { resolveStudioConfiguration } from './studio-configuration.mjs';

// Preserve the actual field definitions and the existing shared scalar editor
// for these independently source-reviewed editor showcases. Runtime/API proof
// is still owner-specific; a field reference alone is not a support claim.
it('shares state and editor appearance property definitions across reviewed field showcases', () => {
  const cases = [
    [
      "product/components/composite-widgets/compound-fields/password-field/docs/studio.json",
      [
        [
          "disabled",
          "interaction.disabled"
        ],
        [
          "field-read-only",
          "interaction.read-only"
        ]
      ]
    ],
    [
      "product/components/composite-widgets/compound-fields/search-field/docs/studio.json",
      [
        [
          "disabled",
          "interaction.disabled"
        ]
      ]
    ],
    [
      "product/components/composite-widgets/compound-fields/otp-field/docs/studio.json",
      [
        [
          "disabled",
          "interaction.disabled"
        ],
        [
          "field-read-only",
          "interaction.read-only"
        ],
        [
          "required",
          "forms.required"
        ]
      ]
    ],
    [
      "product/components/composite-widgets/collection-selection/select/docs/studio.json",
      [
        [
          "field-variant",
          "appearance.editor-variant"
        ],
        [
          "field-full-width",
          "geometry.full-width"
        ],
        [
          "required",
          "forms.required"
        ],
        [
          "disabled",
          "interaction.disabled"
        ],
        [
          "invalid",
          "forms.invalid"
        ],
        [
          "field-label-outside",
          "forms.full-label-placement"
        ],
        [
          "clearable",
          "forms.clearable"
        ],
        [
          "field-read-only",
          "interaction.read-only"
        ],
        [
          "field-helper",
          "forms.helper-content"
        ],
        [
          "field-error",
          "forms.error-content"
        ]
      ]
    ],
    [
      "product/components/composite-widgets/compound-fields/number-field/docs/studio.json",
      [
        [
          "field-placeholder",
          "forms.placeholder"
        ],
        [
          "field-helper",
          "forms.helper-content"
        ],
        [
          "field-error",
          "forms.error-content"
        ],
        [
          "field-variant",
          "appearance.editor-variant"
        ],
        [
          "field-label-outside",
          "forms.full-label-placement"
        ],
        [
          "field-text-align",
          "typography.editor-alignment"
        ],
        [
          "field-full-width",
          "geometry.full-width"
        ],
        [
          "required",
          "forms.required"
        ],
        [
          "disabled",
          "interaction.disabled"
        ],
        [
          "field-read-only",
          "interaction.read-only"
        ]
      ]
    ]
  ];
  for (const [path, references] of cases) {
    const authored = JSON.parse(readFileSync(new URL('../../'+path,import.meta.url),'utf8')).configuration;
    const profiles = new Map(references.map(([profile,contract])=>[contract,profile]));
    for (const [contract,profile] of profiles) {
      expect(propertyContractProfile(contract),path).toBe(profile);
      expect(authored.fields.filter(field=>field.contract===contract),path).toHaveLength(1);
    }
    const legacy = {...authored,fields:authored.fields.map(field=>{
      if (!profiles.has(field.contract)) return field;
      const {contract,...rest}=field;
      return {profile:profiles.get(contract),...rest};
    })};
    expect(resolveStudioConfiguration(authored),path).toEqual(resolveStudioConfiguration(legacy));
  }
});
