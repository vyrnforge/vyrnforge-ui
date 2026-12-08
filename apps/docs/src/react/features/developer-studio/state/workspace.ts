import { useEffect, useState } from 'react';
import type { StudioMember } from '../model.ts';

export function useCapabilitySelection(members: readonly StudioMember[], initialUnit?: string) {
  const [selected, select] = useState(members.some(member => member.unit === initialUnit) ? initialUnit : members[0]?.unit);
  const [ready, setReady] = useState(false);
  useEffect(() => { setReady(true); }, []);
  return { active: members.find(member => member.unit === selected) ?? members[0], select, ready };
}
