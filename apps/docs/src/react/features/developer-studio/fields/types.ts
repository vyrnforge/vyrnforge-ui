import type { ReactNode } from 'react';
import type { Field, Value } from '../../../../../playground-config.mjs';

export interface EditorProps {
  field: Field; value: Value; resolvedMax: number | undefined; sampleLabel: string; disabled: boolean;
  id: string; description: ReactNode; describedBy: string | undefined;
  update: (value: Value) => void;
}
