import { useEffect, useRef, useState } from "react";

/*
 * Interactive 3D mascot. Three.js comes from a pinned esm.sh build (it rewrites the loader's bare "three" import, which jsDelivr does not),
 * scrolls near the viewport, so it adds nothing to the initial page weight. The model is a
 * 278 KB GLB served from /models. Drag to spin, it follows the cursor, floats when idle, and
 * pauses rendering when off screen. If WebGL or the CDN is unavailable it simply stays hidden.
 */
const THREE_URL = "https://esm.sh/three@0.160.0";
const LOADER_URL = "https://esm.sh/three@0.160.0/examples/jsm/loaders/GLTFLoader.js";
const MODEL_URL = "/models/influencer-dhundo-mascot.glb";

export function Mascot3D({ className }: { className?: string }) {
  const host = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let disposed = false;
    let started = false;
    let cleanup: (() => void) | undefined;

    const start = async () => {
      if (started) return;
      started = true;
      try {
        const THREE: any = await import(/* @vite-ignore */ THREE_URL);
        const { GLTFLoader }: any = await import(/* @vite-ignore */ LOADER_URL);
        if (disposed) return;

        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const coarse = window.matchMedia("(pointer: coarse)").matches;

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
        camera.position.set(0, 0.05, 5.2);

        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, coarse ? 1.5 : 2));
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.domElement.style.cssText = "display:block;width:100%;height:100%;touch-action:pan-y;cursor:grab";
        el.appendChild(renderer.domElement);

        scene.add(new THREE.HemisphereLight(0xffffff, 0x29202a, 2.0));
        const key = new THREE.DirectionalLight(0xffd1a3, 3.2);
        key.position.set(-3, 4, 5);
        scene.add(key);
        const rim = new THREE.DirectionalLight(0xff8b3d, 2.0);
        rim.position.set(3, 1, -3);
        scene.add(rim);

        const pivot = new THREE.Group();
        scene.add(pivot);
        const gltf = await new GLTFLoader().loadAsync(MODEL_URL);
        if (disposed) return;
        pivot.add(gltf.scene);

        const resize = () => {
          const w = el.clientWidth || 1;
          const h = el.clientHeight || 1;
          camera.aspect = w / h;
          // keep the whole mascot in frame on narrow (portrait) containers
          camera.position.z = camera.aspect < 1 ? 5.2 / Math.max(camera.aspect, 0.62) ** 0.9 : 5.2;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h, false);
        };
        resize();
        const ro = new ResizeObserver(resize);
        ro.observe(el);

        // pointer: hover tilt + drag spin with a little inertia
        let tx = 0, ty = 0; // hover target (-1..1)
        let spin = 0, vel = 0, dragging = false, lastX = 0;
        const onMove = (e: PointerEvent) => {
          const r = el.getBoundingClientRect();
          tx = ((e.clientX - r.left) / r.width) * 2 - 1;
          ty = ((e.clientY - r.top) / r.height) * 2 - 1;
          if (dragging) {
            const dx = e.clientX - lastX;
            lastX = e.clientX;
            spin += dx * 0.012;
            vel = dx * 0.012;
          }
        };
        const onDown = (e: PointerEvent) => {
          dragging = true;
          lastX = e.clientX;
          renderer.domElement.style.cursor = "grabbing";
          renderer.domElement.setPointerCapture?.(e.pointerId);
        };
        const onUp = () => {
          dragging = false;
          renderer.domElement.style.cursor = "grab";
        };
        const onLeave = () => { tx = 0; ty = 0; };
        const cv = renderer.domElement;
        cv.addEventListener("pointermove", onMove);
        cv.addEventListener("pointerdown", onDown);
        cv.addEventListener("pointerup", onUp);
        cv.addEventListener("pointercancel", onUp);
        cv.addEventListener("pointerleave", onLeave);

        let visible = true;
        const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; });
        io.observe(el);

        const clock = new THREE.Clock();
        let raf = 0;
        const tick = () => {
          raf = requestAnimationFrame(tick);
          if (!visible) return;
          const t = clock.getElapsedTime();
          if (!dragging) { spin += vel; vel *= 0.94; }
          const idle = reduce ? 0 : Math.sin(t * 0.55) * 0.16;
          const targetY = idle + spin + tx * 0.5;
          const targetX = ty * 0.22 + (reduce ? 0 : Math.sin(t * 0.7) * 0.035);
          pivot.rotation.y += (targetY - pivot.rotation.y) * 0.08;
          pivot.rotation.x += (targetX - pivot.rotation.x) * 0.08;
          pivot.position.y = reduce ? 0 : Math.sin(t * 1.15) * 0.05;
          renderer.render(scene, camera);
        };
        tick();
        setReady(true);

        cleanup = () => {
          cancelAnimationFrame(raf);
          ro.disconnect();
          io.disconnect();
          cv.removeEventListener("pointermove", onMove);
          cv.removeEventListener("pointerdown", onDown);
          cv.removeEventListener("pointerup", onUp);
          cv.removeEventListener("pointercancel", onUp);
          cv.removeEventListener("pointerleave", onLeave);
          scene.traverse((o: any) => {
            o.geometry?.dispose?.();
            const m = o.material;
            (Array.isArray(m) ? m : m ? [m] : []).forEach((x: any) => x.dispose?.());
          });
          renderer.dispose();
          renderer.domElement.remove();
        };
      } catch (err) {
        console.warn("Mascot 3D unavailable", err);
      }
    };

    // Load only when the section is within ~one screen of the viewport.
    const lazy = new IntersectionObserver(
      ([en]) => {
        if (en.isIntersecting) {
          lazy.disconnect();
          void start();
        }
      },
      { rootMargin: "100% 0px" },
    );
    lazy.observe(el);

    return () => {
      disposed = true;
      lazy.disconnect();
      cleanup?.();
    };
  }, []);

  return (
    <div
      ref={host}
      role="img"
      aria-label="Influencer Dhundo mascot, an interactive 3D model. Drag to spin it."
      className={className}
      style={{ opacity: ready ? 1 : 0, transition: "opacity 0.6s ease" }}
    />
  );
}
