import type { ReactNode } from 'react';
import type { Configuration, Field, Value } from '../../../../../playground-config.mjs';

export interface EditorProps {
  field: Field; value: Value; config: Configuration; disabled: boolean;
  id: string; description: ReactNode; describedBy: string | undefined;
  update: (value: Value) => void;
}
