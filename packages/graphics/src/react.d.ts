import type { GraphicsViewport, ViewportOptions } from './viewport.js';
export interface Ref<T> { current: T }
export interface ReactHooks { useRef<T>(value: T): Ref<T>; useEffect(effect: () => void | (() => void), deps: readonly unknown[]): void }
export declare function createUseGraphicsViewport(hooks: ReactHooks): (options: ViewportOptions | null) => { hostRef: Ref<HTMLDivElement | null>; viewportRef: Ref<GraphicsViewport | null> };
