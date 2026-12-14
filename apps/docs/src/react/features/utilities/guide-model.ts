import type { StudioGuideBlock, StudioGuideSection } from '../developer-studio/model.ts';
export interface UtilityGuide { title: string; intro: readonly StudioGuideBlock[]; sections: readonly StudioGuideSection[] }
export function sectionId(prefix: string, heading: string) { return prefix + heading.toLowerCase().replace(/[^a-z0-9]+/g, '-'); }
