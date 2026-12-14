import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { propertyContractProfile, projectPropertyContractUsage } from './property-contracts.mjs';
import { resolveStudioConfiguration } from './studio-configuration.mjs';

// The commands and modal adapters already share executable composition.
// Semantic references must not change defaults, controls or generated configuration.
const cases = [
  [
    "product/components/composite-widgets/commands-actions/context-menu/docs/studio.json",
    [
      [
        "command-artwork",
        "media.command-leading-artwork"
      ],
      [
        "command-descriptions",
        "typography.command-descriptions"
      ],
      [
        "command-shortcuts",
        "typography.command-shortcut-labels"
      ],
      [
        "command-separator",
        "layout.command-separator"
      ],
      [
        "command-danger",
        "appearance.command-destructive-example"
      ],
      [
        "command-disabled-archive",
        "interaction.command-disabled-example"
      ]
    ]
  ],
  [
    "product/components/composite-widgets/commands-actions/menu/docs/studio.json",
    [
      [
        "command-artwork",
        "media.command-leading-artwork"
      ],
      [
        "command-descriptions",
        "typography.command-descriptions"
      ],
      [
        "command-shortcuts",
        "typography.command-shortcut-labels"
      ],
      [
        "command-separator",
        "layout.command-separator"
      ],
      [
        "command-danger",
        "appearance.command-destructive-example"
      ],
      [
        "command-disabled-archive",
        "interaction.command-disabled-example"
      ]
    ]
  ],
  [
    "product/components/composite-widgets/commands-actions/menubar/docs/studio.json",
    [
      [
        "command-artwork",
        "media.command-leading-artwork"
      ],
      [
        "command-descriptions",
        "typography.command-descriptions"
      ],
      [
        "command-shortcuts",
        "typography.command-shortcut-labels"
      ],
      [
        "command-separator",
        "layout.command-separator"
      ],
      [
        "command-danger",
        "appearance.command-destructive-example"
      ],
      [
        "command-disabled-archive",
        "interaction.command-disabled-example"
      ]
    ]
  ],
  [
    "product/components/composite-widgets/commands-actions/toolbar/docs/studio.json",
    [
      [
        "command-separator",
        "layout.command-separator"
      ]
    ]
  ],
  [
    "product/components/composite-widgets/transient-surfaces/dialog/docs/studio.json",
    [
      [
        "modal-title",
        "overlay.modal-title"
      ],
      [
        "modal-message",
        "overlay.modal-description"
      ],
      [
        "modal-header",
        "layout.modal-header"
      ],
      [
        "modal-footer",
        "layout.modal-footer"
      ],
      [
        "modal-dividers",
        "layout.modal-section-dividers"
      ],
      [
        "modal-long-content",
        "layout.modal-scroll-example"
      ],
      [
        "modal-backdrop-dismiss",
        "overlay.modal-backdrop-dismiss"
      ]
    ]
  ],
  [
    "product/components/composite-widgets/transient-surfaces/drawer/docs/studio.json",
    [
      [
        "modal-title",
        "overlay.modal-title"
      ],
      [
        "modal-message",
        "overlay.modal-description"
      ],
      [
        "modal-header",
        "layout.modal-header"
      ],
      [
        "modal-footer",
        "layout.modal-footer"
      ],
      [
        "modal-dividers",
        "layout.modal-section-dividers"
      ],
      [
        "modal-long-content",
        "layout.modal-scroll-example"
      ],
      [
        "modal-backdrop-dismiss",
        "overlay.modal-backdrop-dismiss"
      ]
    ]
  ],
  [
    "product/components/composite-widgets/transient-surfaces/alert-dialog/docs/studio.json",
    [
      [
        "modal-message",
        "overlay.modal-description"
      ],
      [
        "modal-header",
        "layout.modal-header"
      ],
      [
        "modal-footer",
        "layout.modal-footer"
      ],
      [
        "modal-dividers",
        "layout.modal-section-dividers"
      ],
      [
        "modal-long-content",
        "layout.modal-scroll-example"
      ]
    ]
  ]
];
const configuration = path => JSON.parse(readFileSync(new URL('../../'+path,import.meta.url),'utf8')).configuration;

it('reuses reviewed command and modal composition properties without changing resolved configuration', () => {
  for (const [path, refs] of cases) {
    const authored=configuration(path);
    const profiles=new Map(refs.map(([profile,contract])=>[contract,profile]));
    for (const [contract,profile] of profiles) {
      expect(propertyContractProfile(contract),path).toBe(profile);
      expect(authored.fields.filter(field=>field.contract===contract),path).toHaveLength(1);
      expect(authored.fields.some(field=>field.profile===profile),path).toBe(false);
      expect(projectPropertyContractUsage(authored).shared.some(field=>field.contract.id===contract),path).toBe(true);
    }
    const legacy={...authored,fields:authored.fields.map(field=>{
      if (!profiles.has(field.contract)) return field;
      const {contract,...rest}=field;
      return {profile:profiles.get(contract),...rest};
    })};
    expect(resolveStudioConfiguration(authored),path).toEqual(resolveStudioConfiguration(legacy));
  }
});

it('preserves owner-specific modal decision and command capability differences', () => {
  const alert=configuration('product/components/composite-widgets/transient-surfaces/alert-dialog/docs/studio.json');
  expect(resolveStudioConfiguration(alert).fields.find(field=>field.key==='title').default).toBe('Review this decision');
  expect(resolveStudioConfiguration(alert).fields.some(field=>field.key==='backdropDismiss')).toBe(false);
  const menu=resolveStudioConfiguration(configuration('product/components/composite-widgets/commands-actions/menu/docs/studio.json'));
  const menubar=resolveStudioConfiguration(configuration('product/components/composite-widgets/commands-actions/menubar/docs/studio.json'));
  const context=resolveStudioConfiguration(configuration('product/components/composite-widgets/commands-actions/context-menu/docs/studio.json'));
  expect(menu.fields.find(field=>field.key==='shortcuts')).toMatchObject({kind:'boolean',default:false});
  expect(menu.fields.find(field=>field.key==='shortcuts')).toEqual(menubar.fields.find(field=>field.key==='shortcuts'));
  expect(menu.fields.find(field=>field.key==='shortcuts')).toEqual(context.fields.find(field=>field.key==='shortcuts'));
  expect(resolveStudioConfiguration(configuration('product/components/composite-widgets/commands-actions/toolbar/docs/studio.json')).fields.some(field=>field.key==='shortcuts')).toBe(false);
  expect(resolveStudioConfiguration(configuration('product/components/composite-widgets/commands-actions/toolbar/docs/studio.json')).fields.some(field=>field.key==='disabledArchive')).toBe(false);
});
