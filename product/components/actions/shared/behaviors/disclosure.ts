export type ActionDisclosureIntent =
    | 'open'
    | 'close'
    | 'toggle';

export function resolveDisclosure(
    expanded: boolean,
    intent: ActionDisclosureIntent,
): boolean {
    switch (intent) {
        case 'open':
            return true;

        case 'close':
            return false;

        case 'toggle':
            return !expanded;
    }
}