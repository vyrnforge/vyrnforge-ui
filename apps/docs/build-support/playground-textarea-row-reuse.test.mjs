import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolveStudioConfiguration } from './studio-configuration.mjs';
const paths=["product/components/interactive-controls/textarea/docs/studio.json","product/components/composite-widgets/compound-fields/text-field/docs/studio.json"];
const contracts=[{"rows":"geometry.textarea-fixed-rows","minRows":"geometry.textarea-min-rows-two","maxRows":"geometry.textarea-max-rows-eight"},{"rows":"geometry.textarea-fixed-rows-compact","minRows":"geometry.textarea-min-rows-one","maxRows":"geometry.textarea-max-rows-six"}];
const previous=[
  [
    {
      "kind": "choice",
      "key": "rows",
      "label": "Rows",
      "default": "3",
      "options": [
        {
          "value": "2",
          "label": "2"
        },
        {
          "value": "3",
          "label": "3"
        },
        {
          "value": "5",
          "label": "5"
        }
      ]
    },
    {
      "kind": "choice",
      "key": "minRows",
      "label": "Minimum rows",
      "default": "2",
      "options": [
        {
          "value": "1",
          "label": "1"
        },
        {
          "value": "2",
          "label": "2"
        },
        {
          "value": "3",
          "label": "3"
        }
      ]
    },
    {
      "kind": "choice",
      "key": "maxRows",
      "label": "Maximum rows",
      "default": "8",
      "options": [
        {
          "value": "4",
          "label": "4"
        },
        {
          "value": "6",
          "label": "6"
        },
        {
          "value": "8",
          "label": "8"
        }
      ]
    }
  ],
  [
    {
      "kind": "choice",
      "key": "rows",
      "label": "Rows",
      "default": "3",
      "options": [
        {
          "value": "1",
          "label": "1"
        },
        {
          "value": "2",
          "label": "2"
        },
        {
          "value": "3",
          "label": "3"
        },
        {
          "value": "5",
          "label": "5"
        }
      ]
    },
    {
      "kind": "choice",
      "key": "minRows",
      "label": "Minimum rows",
      "default": "1",
      "options": [
        {
          "value": "1",
          "label": "1"
        },
        {
          "value": "2",
          "label": "2"
        },
        {
          "value": "3",
          "label": "3"
        }
      ]
    },
    {
      "kind": "choice",
      "key": "maxRows",
      "label": "Maximum rows",
      "default": "6",
      "options": [
        {
          "value": "4",
          "label": "4"
        },
        {
          "value": "6",
          "label": "6"
        },
        {
          "value": "8",
          "label": "8"
        }
      ]
    }
  ]
];

it('reuses textarea row choices and retains every owner-specific existing subset and default', () => {
  for (let index=0;index<paths.length;index++) {
    const authored=JSON.parse(readFileSync(new URL('../../../'+paths[index],import.meta.url),'utf8')).configuration;
    const resolved=resolveStudioConfiguration(authored);
    for(const field of previous[index]) {
      expect(authored.fields.filter(f=>f.contract===contracts[index][field.key])).toHaveLength(1);
      expect(resolved.fields.find(f=>f.key===field.key)).toEqual(field);
    }
  }
});
