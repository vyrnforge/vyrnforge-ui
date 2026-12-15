import type { ReactNode } from 'react';
import type { Field, Value } from '../../../../../playground-config.mjs';

export interface EditorProps {
  field: Field; value: Value; resolvedMin: number | undefined; resolvedMax: number | undefined; resolvedStep?: number | 'any' | undefined; sampleLabel: string; disabled: boolean;
  id: string; description: ReactNode; describedBy: string | undefined;
  update: (value: Value) => void;
}
