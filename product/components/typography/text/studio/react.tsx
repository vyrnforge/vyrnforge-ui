import { Text, type TextElement, type TextVariant, type TextTone } from '@vyrnforge/react/text';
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

function textProps(c: TextConfig) {
  const title = c.as === 'abbr' ? c.abbreviationTitle.trim() : '';
  return {
    variant: c.variant,
    ...(c.tone === 'inherit' ? {} : { tone: c.tone }),
    ...(c.tone === 'onAccent' ? { style: { backgroundColor: 'var(--vf-color-accent-background)' } } : {}),
    ...(c.as === 'time' ? { dateTime: c.dateTime.trim() || '2026-01-01' } : {}),
    ...(title ? { title } : {}),
  };
}

export default {
  studio: true,
  previewEvents: false,
  configurationRules: {
    abbreviationTitle: { available: (c: Configuration) => c.as === 'abbr', hideWhenUnavailable: true },
    dateTime: { available: (c: Configuration) => c.as === 'time', hideWhenUnavailable: true },
  },
  Preview({ config }: PreviewProps) {
    const c = config as TextConfig;
    const props = textProps(c);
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
    return (
      <Text as={c.as} {...props}>
        {children}
      </Text>
    );
  },
  source: (configuration: Configuration) => {
    const c = configuration as TextConfig;
    const props = textProps(c);
    const text = markup(
      'Text',
      [
        attribute('as', c.as),
        attribute('variant', props.variant),
        attribute('tone', props.tone),
        attribute('style', props.style),
        attribute('dateTime', props.dateTime),
        attribute('title', props.title),
      ],
      content(label(c, 'Readable content')),
    );
    return snippet(
      [importLine('Text', 'text')],
      c.as === 'figcaption' ? markup('figure', [], markup('Text', ['as="p"'], 'Figure content') + '\n' + text) : text,
    );
  },
};
