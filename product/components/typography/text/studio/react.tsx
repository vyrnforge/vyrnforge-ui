import { Text, type TextElement, type TextVariant, type TextTone } from '@vyrnforge/react/text';
import { colors } from '@vyrnforge/react';
import {
  attribute,
  content,
  importLine,
  label,
  markup,
  snippet,
  type Configuration,
  type PreviewProps,
} from '../../../../../tooling/studio/authoring.tsx';

type TextConfig = Configuration & {
  as: TextElement;
  variant: TextVariant;
  tone: TextTone | 'inherit';
  label: string;
  abbreviationTitle: string;
  dateTime: string;
};

export default {
  studio: true,
  previewEvents: false,
  configurationRules: {
    abbreviationTitle: { available: (c: Configuration) => c.as === 'abbr', hideWhenUnavailable: true },
    dateTime: { available: (c: Configuration) => c.as === 'time', hideWhenUnavailable: true },
  },
  Preview({ config }: PreviewProps) {
    const c = config as TextConfig;
    const props = {
      variant: c.variant,
      ...(c.tone === 'inherit' ? {} : { tone: c.tone }),
      ...(c.tone === 'onAccent' ? { style: { backgroundColor: colors.accent } } : {}),
    };
    const children = label(c, 'Readable content');
    if (c.as === 'figcaption')
      return (
        <figure>
          <Text as="p">Figure content</Text>
          <Text as="figcaption" {...props}>
            {children}
          </Text>
        </figure>
      );
    if (c.as === 'time')
      return (
        <Text as="time" {...props} dateTime={c.dateTime.trim() || '2026-01-01'}>
          {children}
        </Text>
      );
    if (c.as === 'abbr')
      return (
        <Text as="abbr" {...props} {...(c.abbreviationTitle.trim() ? { title: c.abbreviationTitle.trim() } : {})}>
          {children}
        </Text>
      );
    return (
      <Text as={c.as} {...props}>
        {children}
      </Text>
    );
  },
  source: (configuration: Configuration) => {
    const c = configuration as TextConfig;
    const text = markup(
      'Text',
      [
        attribute('as', c.as),
        attribute('variant', c.variant),
        attribute('tone', c.tone, 'inherit'),
        c.tone === 'onAccent' ? 'style={{ backgroundColor: colors.accent }}' : '',
        c.as === 'time' ? attribute('dateTime', c.dateTime.trim() || '2026-01-01') : '',
        c.as === 'abbr' && c.abbreviationTitle.trim() ? attribute('title', c.abbreviationTitle.trim()) : '',
      ],
      content(label(c, 'Readable content')),
    );
    return snippet(
      [importLine('Text', 'text'), ...(c.tone === 'onAccent' ? ["import { colors } from '@vyrnforge/react';"] : [])],
      c.as === 'figcaption' ? markup('figure', [], markup('Text', ['as="p"'], 'Figure content') + '\n' + text) : text,
    );
  },
};
