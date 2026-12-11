import { tokens, ThemeScope } from '@vyrnforge/react';
import { createElement as h } from 'react';
import { Button } from '@vyrnforge/react/button';
import { TooltipRoot, TooltipTrigger, TooltipContent } from '@vyrnforge/react/tooltip';
import { Icon } from '@vyrnforge/react/icon';
import { infoIcon } from '@vyrnforge/icons/info';
import { resolveStudioConfiguration } from '../../../../../../../tooling/docs/studio-configuration.mjs';
import tooltipStudio from '../../../../../../../product/components/composite-widgets/transient-surfaces/tooltip/docs/studio.json' with { type: 'json' };
import { importLine, label, flag, attribute, content, markup, snippet, iconImports } from './helpers.mjs';

const tooltipBrand = { background: '#1e3a8a', foreground: '#fff', radius: '8px', font: '400 14px/1.5 sans-serif', maxWidth: '14rem', offset: '6px', arrowSize: '6px' };
function TooltipPreview({ config, report }) {
  const help = h(TooltipRoot, { placement: config.placement, openDelay: Number(config.openDelay), closeDelay: Number(config.closeDelay),
    onOpenChange: open => report?.('onOpenChange', { open }) },
    h(TooltipTrigger, null, h(Button, { type: 'button', variant: 'ghost', size: 'sm', iconOnly: true, 'aria-label': 'About this setting' }, h(Icon, { icon: infoIcon, size: 'sm' }))),
    h(TooltipContent, { size: config.size, arrow: config.arrow }, label(config, 'Changes apply to future sessions.')));
  return config.customTheme ? h(ThemeScope, { tokens: { tooltip: tooltipBrand } }, help) : help;
}
export const tooltipPlayground = {
  recipeUnit: 'component:tooltip',
  studio: true,
  compactPresets: true,
  ...resolveStudioConfiguration(tooltipStudio.configuration),
  Preview: TooltipPreview,
  source(config) {
    const imports = [importLine('TooltipRoot, TooltipTrigger, TooltipContent', 'tooltip'), importLine('Button', 'button'), ...iconImports('infoIcon', 'info')];
    const help = markup('TooltipRoot', [attribute('placement', config.placement, 'top'),
        Number(config.openDelay) === 400 ? '' : 'openDelay={' + Number(config.openDelay) + '}',
        Number(config.closeDelay) === 100 ? '' : 'closeDelay={' + Number(config.closeDelay) + '}'],
      markup('TooltipTrigger', [], markup('Button', ['type="button"', 'variant="ghost"', 'size="sm"', 'iconOnly', 'aria-label="About this setting"'], '<Icon icon={infoIcon} size="sm" />')) + '\n' +
      markup('TooltipContent', [attribute('size', config.size, 'md'), flag('arrow', config.arrow)], content(label(config, 'Changes apply to future sessions.'))));
    if (!config.customTheme) return snippet(imports, help);
    imports.push("import { ThemeScope } from '@vyrnforge/react';");
    return snippet(imports, markup('ThemeScope', ['tokens={{ tooltip: ' + JSON.stringify(tooltipBrand) + ' }}'], help));
  },
};
