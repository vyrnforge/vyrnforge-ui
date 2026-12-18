/**
 * Framework-neutral content contract for the Action Family.
 *
 * TContent is supplied by the consuming framework adapter.
 */
export interface ActionContent<TContent = unknown> {
    content?: TContent;
    leading?: TContent;
    trailing?: TContent;
    iconOnly?: boolean;
}