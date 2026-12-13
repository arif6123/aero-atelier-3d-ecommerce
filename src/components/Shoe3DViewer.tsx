import {useEffect, useRef, useState} from 'react';
import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';

interface Shoe3DViewerProps {
  modelUrl: string;
  angle: number;
  hoverX: number;
  hoverY: number;
  isDraggingRef: React.MutableRefObject<boolean>;
  dragDeltaRef: React.MutableRefObject<{yaw: number; pitch: number}>;
  onModelReady?: () => void;
  /** Extra yaw offset (radians) applied to the mesh after auto-orientation */
  baseRotY?: number;
  /** Hide the loading badge */
  hideLoader?: boolean;
  /** Optional zoom multiplier to fine-tune framing */
  zoomScale?: number;
  /** Optional transition direction (-1 or 1) for slide-in when switching models */
  transitionDir?: number;
  /** Optional theme-synced hex color for the 3D rim light */
  rimColor?: string;
  /** Optional theme-synced hex color for the 3D under-bounce light */
  underColor?: string;
}

const ANGLE_PRESETS: Record<number, {yaw: number; pitch: number; zoom: number}> = {
  0: {yaw: 0, pitch: 0.08, zoom: 1.0},
  1: {yaw: -0.62, pitch: 0.2, zoom: 1.06},
  2: {yaw: 0.45, pitch: -0.65, zoom: 1.15},
  3: {yaw: -0.15, pitch: 0.08, zoom: 0.98},
};

// Cache fetched GLB ArrayBuffers in memory so switching back to any shoe is instant
const glbBufferCache = new Map<string, Promise<ArrayBuffer>>();

function fetchGlbBuffer(url: string): Promise<ArrayBuffer> {
  const existing = glbBufferCache.get(url);
  if (existing) return existing;
  const req = fetch(url).then((res) => {
    if (!res.ok) throw new Error(`Failed to fetch ${url} (${res.status})`);
    return res.arrayBuffer();
  });
  glbBufferCache.set(url, req);
  req.catch(() => glbBufferCache.delete(url));
  return req;
}

function disposeObject3D(obj: THREE.Object3D) {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.geometry?.dispose();
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      mats.forEach((m) => {
        if (!m) return;
        for (const val of Object.values(m)) {
          if (val && typeof val === 'object' && 'isTexture' in val) {
            (val as THREE.Texture).dispose();
          }
        }
        m.dispose();
      });
    }
  });
}

export function Shoe3DViewer({
  modelUrl,
  angle,
  hoverX,
  hoverY,
  isDraggingRef,
  dragDeltaRef,
  onModelReady,
  baseRotY = 0,
  hideLoader = false,
  zoomScale = 1,
  transitionDir = 1,
  rimColor = '#fff1de',
  underColor = '#dbe8ff',
}: Shoe3DViewerProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const pivotRef = useRef<THREE.Group | null>(null);
  const loadedRootRef = useRef<THREE.Object3D | null>(null);
  const exitGroupRef = useRef<THREE.Group | null>(null);
  const exitAnimRef = useRef<{
    root: THREE.Object3D | null;
    start: number;
    dir: number;
    active: boolean;
  }>({root: null, start: 0, dir: 1, active: false});
  const enterAnimRef = useRef<{start: number; dir: number; active: boolean}>({
    start: 0,
    dir: 1,
    active: false,
  });

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const angleRef = useRef(angle);
  const hoverRef = useRef({x: hoverX, y: hoverY});
  const onReadyRef = useRef(onModelReady);
  const baseRotYRef = useRef(baseRotY);
  const zoomScaleRef = useRef(zoomScale);
  const transitionDirRef = useRef(transitionDir);
  const targetRimColorRef = useRef(new THREE.Color(rimColor));
  const targetUnderColorRef = useRef(new THREE.Color(underColor));

  angleRef.current = angle;
  hoverRef.current = {x: hoverX, y: hoverY};
  onReadyRef.current = onModelReady;
  baseRotYRef.current = baseRotY;
  zoomScaleRef.current = zoomScale;
  transitionDirRef.current = transitionDir;
  targetRimColorRef.current.set(rimColor || '#fff1de');
  targetUnderColorRef.current.set(underColor || '#dbe8ff');

  // 1. Mount-once WebGL scene, camera, lights & rAF loop (zero flicker on model swap)
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let disposed = false;

    const width = Math.max(host.clientWidth, 320);
    const height = Math.max(host.clientHeight, 300);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, width / height, 0.1, 100);
    camera.position.set(0, 0, 3.6);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.34;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    host.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xe8e2da, 0.9);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.65);
    keyLight.position.set(3, 4.5, 5);
    scene.add(keyLight);

    const frontFill = new THREE.DirectionalLight(0xf8faff, 1.25);
    frontFill.position.set(-1.5, 1.2, 6);
    scene.add(frontFill);

    const rimLight = new THREE.DirectionalLight(targetRimColorRef.current.clone(), 1.55);
    rimLight.position.set(-4, 2.2, -3);
    scene.add(rimLight);

    const underLight = new THREE.DirectionalLight(targetUnderColorRef.current.clone(), 0.95);
    underLight.position.set(0, -4, 2.5);
    scene.add(underLight);

    const pivot = new THREE.Group();
    scene.add(pivot);
    pivotRef.current = pivot;

    const exitGroup = new THREE.Group();
    scene.add(exitGroup);
    exitGroupRef.current = exitGroup;

    const ro = new ResizeObserver(() => {
      if (disposed) return;
      const w = Math.max(host.clientWidth, 100);
      const h = Math.max(host.clientHeight, 100);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    });
    ro.observe(host);

    const rmMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
    let curYaw = 0;
    let curPitch = 0.08;
    let curZoom = 1;
    let rafId = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      if (disposed) return;

      const preset = ANGLE_PRESETS[angleRef.current] ?? ANGLE_PRESETS[0];
      const hoverAmp = angleRef.current === 3 ? 0.35 : 1;
      const hoverYaw = rmMQ.matches ? 0 : hoverRef.current.x * Math.PI * hoverAmp;
      const hoverPitch = rmMQ.matches ? 0 : hoverRef.current.y * 0.55 * hoverAmp;

      const targetYaw = preset.yaw + hoverYaw + dragDeltaRef.current.yaw;
      const targetPitch = Math.max(
        -0.95,
        Math.min(0.95, preset.pitch + hoverPitch + dragDeltaRef.current.pitch),
      );
      const targetZoom = preset.zoom;

      curYaw += (targetYaw - curYaw) * 0.095;
      curPitch += (targetPitch - curPitch) * 0.095;
      curZoom += (targetZoom - curZoom) * 0.095;

      const bob =
        rmMQ.matches || isDraggingRef.current
          ? 0
          : Math.sin(((now - startTime) / 4200) * Math.PI * 2) * 0.035;

      // Smooth exit animation for previous shoe
      if (exitAnimRef.current.active && exitAnimRef.current.root) {
        const et = Math.min(1, (now - exitAnimRef.current.start) / 260);
        const easeIn = et * et * et;
        const d = exitAnimRef.current.dir;
        exitGroup.position.x = -d * 1.9 * easeIn;
        exitGroup.position.y = bob + 0.08 * easeIn;
        exitGroup.rotation.y = curYaw - d * 0.35 * easeIn;
        exitGroup.rotation.x = curPitch;
        exitGroup.rotation.z = d * 0.14 * easeIn;
        exitGroup.scale.setScalar(Math.max(0.001, 1 - 0.32 * easeIn));
        if (et >= 1) {
          exitGroup.remove(exitAnimRef.current.root);
          disposeObject3D(exitAnimRef.current.root);
          exitAnimRef.current.root = null;
          exitAnimRef.current.active = false;
        }
      }

      // Smooth quintic ease-out entrance for incoming shoe
      let enterX = 0;
      let enterYaw = 0;
      let enterRotZ = 0;
      let enterScale = 1;
      if (enterAnimRef.current.active && !rmMQ.matches) {
        const elapsed = Math.max(0, now - enterAnimRef.current.start);
        const t = Math.min(1, elapsed / 720);
        const easeOut = 1 - Math.pow(1 - t, 5);
        const inv = 1 - easeOut;
        const d = enterAnimRef.current.dir;
        enterX = d * 1.45 * inv;
        enterYaw = d * 0.32 * inv;
        enterRotZ = -d * 0.11 * inv;
        enterScale = 0.84 + 0.16 * easeOut;
        if (t >= 1) enterAnimRef.current.active = false;
      }

      pivot.rotation.y = curYaw + enterYaw;
      pivot.rotation.x = curPitch;
      pivot.rotation.z = enterRotZ;
      pivot.position.x = enterX;
      pivot.position.y = bob;
      pivot.scale.setScalar(enterScale);

      const aspectScale = camera.aspect < 1.38 ? 1.38 / Math.max(camera.aspect, 0.72) : 1;
      camera.position.z = (3.6 * aspectScale) / (curZoom * zoomScaleRef.current);

      // Smoothly morph 3D studio rim & under-bounce lighting to active theme
      rimLight.color.lerp(targetRimColorRef.current, 0.065);
      underLight.color.lerp(targetUnderColorRef.current, 0.065);

      host.dataset.yaw = curYaw.toFixed(3);
      host.dataset.pitch = curPitch.toFixed(3);

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      if (loadedRootRef.current) {
        pivot.remove(loadedRootRef.current);
        disposeObject3D(loadedRootRef.current);
        loadedRootRef.current = null;
      }
      if (exitAnimRef.current.root) {
        exitGroup.remove(exitAnimRef.current.root);
        disposeObject3D(exitAnimRef.current.root);
        exitAnimRef.current.root = null;
        exitAnimRef.current.active = false;
      }
      pivotRef.current = null;
      exitGroupRef.current = null;
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, [dragDeltaRef, isDraggingRef]);

  // 2. Swap ONLY the 3D mesh inside pivot when modelUrl changes (never two shoes at once)
  useEffect(() => {
    const pivot = pivotRef.current;
    if (!pivot || !modelUrl) return;

    let cancelled = false;
    setLoadError(false);
    if (!glbBufferCache.has(modelUrl)) {
      setLoading(true);
    }

    // Immediately start smooth exit for the currently visible shoe
    const exitGroup = exitGroupRef.current;
    if (loadedRootRef.current && exitGroup) {
      if (exitAnimRef.current.root) {
        exitGroup.remove(exitAnimRef.current.root);
        disposeObject3D(exitAnimRef.current.root);
      }
      const outgoing = loadedRootRef.current;
      pivot.remove(outgoing);
      loadedRootRef.current = null;
      exitGroup.add(outgoing);
      exitAnimRef.current = {
        root: outgoing,
        start: performance.now(),
        dir: transitionDirRef.current,
        active: true,
      };
    }

    const swapStart = performance.now();
    const loader = new GLTFLoader();

    fetchGlbBuffer(modelUrl)
      .then((buf) => {
        if (cancelled) return;
        loader.parse(
          buf.slice(0),
          '',
          (gltf) => {
            if (cancelled || !pivotRef.current) return;
            const root = gltf.scene;
            const box = new THREE.Box3().setFromObject(root);
            const size = new THREE.Vector3();
            box.getSize(size);

            const maxDim = Math.max(size.x, size.y, size.z) || 1;
            const scale = 2.35 / maxDim;
            root.scale.setScalar(scale);
            root.rotation.y = (size.z > size.x ? -Math.PI / 2 : 0) + baseRotYRef.current;
            root.updateMatrixWorld(true);
            const fittedBox = new THREE.Box3().setFromObject(root);
            const fittedCenter = new THREE.Vector3();
            fittedBox.getCenter(fittedCenter);
            root.position.sub(fittedCenter);

            const mountIncoming = () => {
              if (cancelled || !pivotRef.current) return;
              if (loadedRootRef.current) {
                pivotRef.current.remove(loadedRootRef.current);
                disposeObject3D(loadedRootRef.current);
              }
              pivotRef.current.add(root);
              loadedRootRef.current = root;

              enterAnimRef.current = {
                start: performance.now(),
                dir: transitionDirRef.current,
                active: true,
              };

              setLoading(false);
              onReadyRef.current?.();
            };

            // Give the outgoing shoe ~140ms head start so exit and entry glide cleanly without colliding
            const remaining = exitAnimRef.current.active
              ? Math.max(0, 140 - (performance.now() - swapStart))
              : 0;
            if (remaining > 0) {
              window.setTimeout(mountIncoming, remaining);
            } else {
              mountIncoming();
            }
          },
          () => {
            if (cancelled) return;
            setLoading(false);
            setLoadError(true);
          },
        );
      })
      .catch(() => {
        if (cancelled) return;
        setLoading(false);
        setLoadError(true);
      });

    return () => {
      cancelled = true;
    };
  }, [modelUrl, baseRotY]);

  return (
    <div
      ref={hostRef}
      id="shoe-3d-host"
      className="relative w-full h-full touch-none"
    >
      {loading && !hideLoader && (
        <div className="absolute inset-0 grid place-items-center pointer-events-none">
          <span className="font-[family-name:var(--mono)] text-[11px] font-extrabold tracking-[0.14em] py-1.5 px-3 rounded-full bg-[var(--esp)] text-[var(--gold)]">
            LOADING 3D MESH...
          </span>
        </div>
      )}
      {loadError && (
        <div className="absolute inset-0 grid place-items-center pointer-events-none">
          <span className="font-[family-name:var(--mono)] text-[11px] font-bold text-[var(--sub)]">
            3D MESH UNAVAILABLE
          </span>
        </div>
      )}
    </div>
  );
}
