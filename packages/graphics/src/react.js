import { GraphicsViewport } from './viewport.js';

/** Inject React's hooks: no bundled framework and no import-time dependency. */
export function createUseGraphicsViewport({ useRef, useEffect }) {
    return function useGraphicsViewport(options) {
        const hostRef = useRef(null);
        const viewportRef = useRef(null);
        useEffect(() => {
            if (!hostRef.current || !options) return;
            const viewport = new GraphicsViewport(hostRef.current, options);
            viewportRef.current = viewport;
            return () => {
                viewport.dispose();
                if (viewportRef.current === viewport) viewportRef.current = null;
            };
        }, [options]);
        return { hostRef, viewportRef };
    };
}
