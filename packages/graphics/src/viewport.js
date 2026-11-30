import { CanvasRenderer } from './rendering.js';
import { AdvancedRenderer } from './advanced.js';
import { SpatialPicker } from './spatial.js';

/** Uses a temporary canvas, never locks the caller's canvas context. */
export function detectCapabilities(doc = globalThis.document) {
    if (!doc) return { canvas2d: false, webgl2: false, hdrCandidate: false, software: null, maxTextureSize: 0 };
    const canvas2d = !!doc.createElement('canvas').getContext('2d');
    const gl = doc.createElement('canvas').getContext('webgl2');
    if (!gl) return { canvas2d, webgl2: false, hdrCandidate: false, software: null, maxTextureSize: 0 };
    try {
        const info = gl.getExtension('WEBGL_debug_renderer_info');
        const name = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '';
        return { canvas2d, webgl2: true, hdrCandidate: !!gl.getExtension('EXT_color_buffer_float'),
            software: name ? /swiftshader|llvmpipe|software|swrast/i.test(name) : null,
            maxTextureSize: gl.getParameter(gl.MAX_TEXTURE_SIZE) };
    } finally { gl.getExtension('WEBGL_lose_context')?.loseContext(); }
}

/** Owns exactly one canvas and one active renderer. Scene ownership remains with the caller. */
export class GraphicsViewport {
    constructor(host, options) {
        if (!host?.ownerDocument || !options?.scene || !options?.camera) throw new TypeError('Host, scene and camera are required');
        this.host = host;
        this.document = host.ownerDocument;
        this.window = this.document.defaultView;
        this.scene = options.scene;
        this.camera = options.camera;
        this.selected = null;
        this.mode = options.mode ?? 'demand';
        this.maxDpr = options.maxDpr ?? 1.5;
        this.maxPixels = options.maxPixels ?? 4_000_000;
        if (!['demand','continuous'].includes(this.mode) || !Number.isFinite(this.maxDpr) || this.maxDpr <= 0 || !Number.isFinite(this.maxPixels) || this.maxPixels < 1) throw new RangeError('Invalid viewport settings');
        this.update = options.update;
        this.onError = options.onError;
        this.label = options.label ?? 'Interactive 3D visualization';
        this.capabilities = options.capabilities ?? detectCapabilities(this.document);
        this.factories = options.factories ?? { canvas: c => { const r = new CanvasRenderer(c); r.lighting = {}; return r; }, webgl: c => new AdvancedRenderer(c) };
        this.listeners = new Set();
        this.frame = null;
        this.lastTime = null;
        this.disposed = false;
        this.paused = false;
        this.dirty = true;
        this.stats = null;
        this.size = null;
        this.onContextLost = event => {
            event.preventDefault();
            if (this.backend === 'webgl') this.fallback(new Error('WebGL context lost'));
        };
        this.onVisibility = () => {
            this.lastTime = null;
            if (this.document.hidden) this.cancelFrame();
            else this.invalidate();
        };
        this.setBackend(options.backend ?? 'auto');
        this.document.addEventListener('visibilitychange', this.onVisibility);
        if (this.window.ResizeObserver) {
            this.observer = new this.window.ResizeObserver(() => { if (!this.disposed) this.invalidate(); });
            this.observer.observe(host);
        }
        this.onResize = () => this.invalidate();
        this.window.addEventListener('resize', this.onResize);
    }

    assertActive() { if (this.disposed) throw new Error('Viewport disposed'); }

    createRenderer(backend) {
        const canvas = this.document.createElement('canvas');
        canvas.setAttribute('role', 'img');
        canvas.setAttribute('aria-label', this.label);
        canvas.style.cssText = 'display:block;width:100%;height:100%;touch-action:none';
        const renderer = this.factories[backend](canvas);
        return { canvas, renderer, backend };
    }

    setBackend(requested) {
        this.assertActive();
        if (!['auto','canvas','webgl'].includes(requested)) throw new RangeError('Unknown backend');
        const preferred = requested === 'auto' ? (this.capabilities.webgl2 && this.capabilities.software !== true ? 'webgl' : 'canvas') : requested;
        if (this.backend === preferred) return this.backend;
        let next;
        try { next = this.createRenderer(preferred); }
        catch (error) {
            if (preferred === 'canvas') throw error;
            this.report(error);
            next = this.createRenderer('canvas');
        }
        this.releaseRenderer();
        Object.assign(this, next);
        this.canvas.addEventListener('webglcontextlost', this.onContextLost);
        this.host.appendChild(this.canvas);
        this.size = null;
        this.stats = null;
        this.invalidate();
        return this.backend;
    }

    releaseRenderer() {
        if (!this.renderer) return;
        this.canvas.removeEventListener('webglcontextlost', this.onContextLost);
        try { this.renderer.dispose(); }
        catch (error) { this.report(error); }
        finally { this.canvas.remove(); this.renderer = null; }
    }

    report(error) { try { this.onError?.(error); } catch { /* observer errors must not break cleanup */ } }
    fallback(error) {
        this.report(error);
        try { this.setBackend('canvas'); }
        catch (failure) { this.report(failure); this.paused = true; this.cancelFrame(); }
    }

    subscribe(listener) {
        this.assertActive();
        this.listeners.add(listener);
        return () => this.listeners.delete(listener);
    }

    invalidate() {
        this.assertActive();
        this.dirty = true;
        this.schedule();
    }

    schedule() {
        if (this.frame !== null || this.document.hidden || this.disposed) return;
        this.frame = this.window.requestAnimationFrame(time => this.draw(time));
    }

    cancelFrame() {
        if (this.frame !== null) this.window.cancelAnimationFrame(this.frame);
        this.frame = null;
    }

    setMode(mode) {
        this.assertActive();
        if (!['demand','continuous'].includes(mode)) throw new RangeError('Unknown render mode');
        this.mode = mode;
        this.lastTime = null;
        this.invalidate();
    }

    setPaused(paused) {
        this.assertActive();
        this.paused = !!paused;
        this.lastTime = null;
        this.invalidate();
    }

    select(mesh) { this.assertActive(); this.selected = mesh; this.invalidate(); }

    resize() {
        const width = this.host.clientWidth, height = this.host.clientHeight;
        if (!width || !height) return false;
        const textureLimit = this.backend === 'webgl' && this.capabilities.maxTextureSize > 0 ? this.capabilities.maxTextureSize : Infinity;
        const dpr = Math.min(this.maxDpr, this.window.devicePixelRatio || 1, Math.sqrt(this.maxPixels / (width * height)), textureLimit / Math.max(width, height));
        if (!this.size || this.size.width !== width || this.size.height !== height || this.size.dpr !== dpr) {
            this.renderer.resize(width, height, dpr);
            this.size = { width, height, dpr };
        }
        return true;
    }

    draw(time) {
        this.frame = null;
        if (this.disposed || this.document.hidden) return;
        const animate = this.mode === 'continuous' && !this.paused;
        if (!animate && !this.dirty) return;
        this.dirty = false;
        const dt = this.lastTime === null ? 0 : Math.min(.1, Math.max(0, (time - this.lastTime) / 1000));
        this.lastTime = time;
        try {
            if (!this.resize()) { this.lastTime = null; return; }
            if (animate) {
                try { this.update?.(dt, this); }
                catch (error) { this.report(error); this.paused = true; this.cancelFrame(); return; }
            }
            if (this.disposed) return;
            const start = this.window.performance.now();
            const stats = this.renderer.render(this.scene, this.camera, this.selected);
            this.stats = Object.freeze({ ...stats, backend: this.backend, cpuMs: this.window.performance.now() - start, frameIntervalMs: dt * 1000, width: this.canvas.width, height: this.canvas.height });
            for (const listener of this.listeners) {
                try { listener(this.stats); } catch (error) { this.report(error); }
            }
        } catch (error) {
            if (this.backend === 'webgl') this.fallback(error);
            else { this.report(error); this.paused = true; this.cancelFrame(); }
            return;
        }
        if ((this.mode === 'continuous' && !this.paused) || this.dirty) this.schedule();
        else this.lastTime = null;
    }

    pick(clientX, clientY) {
        this.assertActive();
        const r = this.canvas.getBoundingClientRect();
        const x = clientX - r.left, y = clientY - r.top;
        if (!r.width || !r.height || x < 0 || y < 0 || x > r.width || y > r.height) return null;
        return SpatialPicker.raycast(this.scene, this.camera.ray(x, y, r.width, r.height));
    }

    dispose() {
        if (this.disposed) return;
        this.disposed = true;
        this.cancelFrame();
        this.observer?.disconnect();
        this.window.removeEventListener('resize', this.onResize);
        this.document.removeEventListener('visibilitychange', this.onVisibility);
        this.listeners.clear();
        this.releaseRenderer();
    }
}
