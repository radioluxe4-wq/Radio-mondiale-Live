import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { FEATURED_COUNTRIES, getCountryFlag } from '../data/countries';
import {
  buildCountryBorderGeometry,
  findCountryAtLatLon,
  generateEarthTextures,
  latLonToVector3,
  vector3ToLatLon,
} from '../utils/earthCartography';

export interface SelectedGeoCountry {
  iso2: string;
  nameFr: string;
  lat: number;
  lon: number;
}

interface EarthGlobeProps {
  selectedCountry: SelectedGeoCountry | null;
  autoRotate: boolean;
  isPlaying: boolean;
  onSelectCountry: (country: SelectedGeoCountry) => void;
}

interface HoverTooltip {
  nameFr: string;
  iso2: string;
  x: number;
  y: number;
}

// Objets mathématiques pré-alloués hors boucle de rendu (zéro GC)
const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _upVec = new THREE.Vector3(0, 1, 0);
const _quatA = new THREE.Quaternion();
const _mat4 = new THREE.Matrix4();
const _scaleVec = new THREE.Vector3(1, 1, 1);

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function EarthGlobe({
  selectedCountry,
  autoRotate,
  isPlaying,
  onSelectCountry,
}: EarthGlobeProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [tooltip, setTooltip] = useState<HoverTooltip | null>(null);

  const onSelectRef = useRef(onSelectCountry);
  onSelectRef.current = onSelectCountry;

  const autoRotateRef = useRef(autoRotate);
  autoRotateRef.current = autoRotate;

  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;

  // Refs pour communiquer les changements React au moteur Three.js sans recréer le canvas
  const flyToRef = useRef<{ lat: number; lon: number } | null>(null);
  const updateSelectedVisualsRef = useRef<((country: SelectedGeoCountry | null) => void) | null>(null);

  useEffect(() => {
    if (selectedCountry) {
      flyToRef.current = { lat: selectedCountry.lat, lon: selectedCountry.lon };
    }
    updateSelectedVisualsRef.current?.(selectedCountry);
  }, [selectedCountry]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglError("Votre navigateur ne prend pas en charge WebGL pour afficher le globe 3D.");
      return;
    }

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = false;

    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.touchAction = 'none';
    container.appendChild(canvas);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError('Le contexte graphique 3D a été suspendu. Restauration en cours...');
    };
    const handleContextRestored = () => {
      setWebglError(null);
    };
    canvas.addEventListener('webglcontextlost', handleContextLost);
    canvas.addEventListener('webglcontextrestored', handleContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#060a14');
    scene.fog = new THREE.FogExp2('#060a14', 0.045);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    // Cadrage initial orienté vers l'Atlantique Nord / Maroc / Europe
    const initTargetVec = latLonToVector3(31.79, -7.09, 2.65);
    camera.position.copy(initTargetVec);

    const controls = new OrbitControls(camera, canvas);
    controls.enablePan = false;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.rotateSpeed = 0.62;
    controls.zoomSpeed = 0.85;
    controls.minDistance = 1.45;
    controls.maxDistance = 4.2;
    controls.target.set(0, 0, 0);

    // Éclairage studio 3 points équilibré (chaud + froid + contre-jour atmosphérique)
    const hemiLight = new THREE.HemisphereLight('#93c5fd', '#0b162a', 1.25);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#fff5e4', 2.25);
    keyLight.position.set(4.5, 3.2, 4.0);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#38bdf8', 0.95);
    rimLight.position.set(-4.5, -1.5, -3.5);
    scene.add(rimLight);

    // Champ d'étoiles instancié (zéro GC, bounding sphere calculée)
    const starCount = 420;
    const starGeom = new THREE.SphereGeometry(0.022, 6, 6);
    const starMat = new THREE.MeshBasicMaterial({
      color: '#cbd5e1',
      transparent: true,
      opacity: 0.78,
    });
    const starMesh = new THREE.InstancedMesh(starGeom, starMat, starCount);
    const starColor = new THREE.Color();
    for (let i = 0; i < starCount; i++) {
      const r = 14 + (i % 17) * 0.85;
      const theta = Math.acos(1 - (2 * (i + 0.5)) / starCount);
      const phi = Math.PI * (1 + Math.sqrt(5)) * i;
      _vecA.set(
        r * Math.sin(theta) * Math.cos(phi),
        r * Math.cos(theta),
        r * Math.sin(theta) * Math.sin(phi)
      );
      const s = 0.55 + (i % 5) * 0.22;
      _scaleVec.set(s, s, s);
      _quatA.identity();
      _mat4.compose(_vecA, _quatA, _scaleVec);
      starMesh.setMatrixAt(i, _mat4);
      starColor.setHSL(0.58 + (i % 7) * 0.02, 0.45, 0.78 + (i % 3) * 0.07);
      starMesh.setColorAt(i, starColor);
    }
    starMesh.instanceMatrix.needsUpdate = true;
    if (starMesh.instanceColor) starMesh.instanceColor.needsUpdate = true;
    starMesh.computeBoundingSphere();
    scene.add(starMesh);

    // Groupe principal de la Terre
    const globeGroup = new THREE.Group();
    scene.add(globeGroup);

    const { albedoMap, roughnessMap, bumpMap } = generateEarthTextures(isSoftwareGl);
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    albedoMap.anisotropy = maxAniso;
    roughnessMap.anisotropy = maxAniso;
    bumpMap.anisotropy = maxAniso;

    const earthGeom = new THREE.SphereGeometry(1, isSoftwareGl ? 64 : 96, isSoftwareGl ? 48 : 64);
    const earthMat = new THREE.MeshStandardMaterial({
      map: albedoMap,
      roughnessMap,
      bumpMap,
      bumpScale: 0.012,
      roughness: 0.82,
      metalness: 0.08,
      envMapIntensity: 0.55,
    });
    const earthMesh = new THREE.Mesh(earthGeom, earthMat);
    globeGroup.add(earthMesh);

    // Halo atmosphérique Fresnel (ShaderMaterial BackSide)
    const atmoGeom = new THREE.SphereGeometry(1.06, 64, 48);
    const atmoMat = new THREE.ShaderMaterial({
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mvPos.xyz;
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          vec3 viewDir = normalize(vViewPos);
          float rim = pow(0.68 - dot(vNormal, viewDir), 3.4);
          vec3 glow = vec3(0.22, 0.74, 0.98) * rim;
          gl_FragColor = vec4(glow, clamp(rim * 0.72, 0.0, 0.72));
        }
      `,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
    });
    const atmoMesh = new THREE.Mesh(atmoGeom, atmoMat);
    globeGroup.add(atmoMesh);

    // Balises 3D des pôles d'actualité mondiaux (InstancedMesh)
    const beaconGeom = new THREE.SphereGeometry(0.011, 10, 10);
    const beaconMat = new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: '#0ea5e9',
      emissiveIntensity: 1.35,
      roughness: 0.25,
      metalness: 0.2,
    });
    const beaconsMesh = new THREE.InstancedMesh(
      beaconGeom,
      beaconMat,
      FEATURED_COUNTRIES.length
    );
    FEATURED_COUNTRIES.forEach((c, idx) => {
      latLonToVector3(c.lat, c.lon, 1.007, _vecA);
      _quatA.identity();
      _scaleVec.set(1, 1, 1);
      _mat4.compose(_vecA, _quatA, _scaleVec);
      beaconsMesh.setMatrixAt(idx, _mat4);
    });
    beaconsMesh.instanceMatrix.needsUpdate = true;
    beaconsMesh.computeBoundingSphere();
    globeGroup.add(beaconsMesh);

    // Assemblage balise active composite (3 parties : socle, anneau orbital, antenne)
    const activeBeaconGroup = new THREE.Group();
    activeBeaconGroup.visible = false;

    const plinthGeom = new THREE.CylinderGeometry(0.019, 0.023, 0.006, 24);
    const plinthMat = new THREE.MeshStandardMaterial({
      color: '#fbbf24',
      emissive: '#d97706',
      emissiveIntensity: 0.65,
      metalness: 0.65,
      roughness: 0.28,
    });
    const plinthMesh = new THREE.Mesh(plinthGeom, plinthMat);
    plinthMesh.position.y = 0.003;
    activeBeaconGroup.add(plinthMesh);

    const mastGeom = new THREE.CylinderGeometry(0.0028, 0.0045, 0.052, 12);
    const mastMat = new THREE.MeshStandardMaterial({
      color: '#f8fafc',
      metalness: 0.85,
      roughness: 0.2,
    });
    const mastMesh = new THREE.Mesh(mastGeom, mastMat);
    mastMesh.position.y = 0.029;
    activeBeaconGroup.add(mastMesh);

    const tipGeom = new THREE.SphereGeometry(0.0075, 14, 14);
    const tipMat = new THREE.MeshStandardMaterial({
      color: '#fde68a',
      emissive: '#f59e0b',
      emissiveIntensity: 1.8,
      roughness: 0.2,
    });
    const tipMesh = new THREE.Mesh(tipGeom, tipMat);
    tipMesh.position.y = 0.056;
    activeBeaconGroup.add(tipMesh);

    const ringGeom = new THREE.TorusGeometry(0.028, 0.0022, 10, 32);
    ringGeom.rotateX(Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: '#fbbf24',
      transparent: true,
      opacity: 0.85,
    });
    const activeRingMesh = new THREE.Mesh(ringGeom, ringMat);
    activeRingMesh.position.y = 0.004;
    activeBeaconGroup.add(activeRingMesh);

    globeGroup.add(activeBeaconGroup);

    // Frontières 3D survolées et sélectionnées
    let hoverBorderLine: THREE.LineSegments | null = null;
    let selectedBorderLine: THREE.LineSegments | null = null;
    let currentHoveredIso2: string | null = null;
    let currentSelectedIso2: string | null = null;

    const hoverBorderMat = new THREE.LineBasicMaterial({
      color: '#7dd3fc',
      transparent: true,
      opacity: 0.88,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });

    const selectedBorderMat = new THREE.LineBasicMaterial({
      color: '#fbbf24',
      transparent: true,
      opacity: 0.98,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });

    const setHoverBorder = (iso2: string | null) => {
      if (iso2 === currentHoveredIso2) return;
      currentHoveredIso2 = iso2;
      if (hoverBorderLine) {
        globeGroup.remove(hoverBorderLine);
        hoverBorderLine.geometry.dispose();
        hoverBorderLine = null;
      }
      if (iso2 && iso2 !== currentSelectedIso2) {
        const geom = buildCountryBorderGeometry(iso2, 1.003);
        hoverBorderLine = new THREE.LineSegments(geom, hoverBorderMat);
        globeGroup.add(hoverBorderLine);
      }
    };

    const updateSelectedVisuals = (country: SelectedGeoCountry | null) => {
      const iso2 = country?.iso2 ?? null;
      if (iso2 !== currentSelectedIso2) {
        currentSelectedIso2 = iso2;
        if (selectedBorderLine) {
          globeGroup.remove(selectedBorderLine);
          selectedBorderLine.geometry.dispose();
          selectedBorderLine = null;
        }
        if (iso2) {
          const geom = buildCountryBorderGeometry(iso2, 1.004);
          selectedBorderLine = new THREE.LineSegments(geom, selectedBorderMat);
          globeGroup.add(selectedBorderLine);
        }
      }

      if (country) {
        latLonToVector3(country.lat, country.lon, 1.001, _vecA);
        activeBeaconGroup.position.copy(_vecA);
        _vecB.copy(_vecA).normalize();
        activeBeaconGroup.quaternion.setFromUnitVectors(_upVec, _vecB);
        activeBeaconGroup.visible = true;
      } else {
        activeBeaconGroup.visible = false;
      }
    };

    updateSelectedVisualsRef.current = updateSelectedVisuals;
    if (selectedCountry) {
      updateSelectedVisuals(selectedCountry);
    }

    // Raycasting & détection clic vs glisser
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let pointerDownX = 0;
    let pointerDownY = 0;
    let isPointerDown = false;
    let lastHoverTime = 0;

    // Annuler le vol automatique si l'utilisateur manipule le globe
    const handleControlsStart = () => {
      flyToRef.current = null;
    };
    controls.addEventListener('start', handleControlsStart);

    const updatePointerNdc = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      return rect;
    };

    const onPointerDown = (e: PointerEvent) => {
      isPointerDown = true;
      pointerDownX = e.clientX;
      pointerDownY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const now = performance.now();
      if (now - lastHoverTime < 45) return;
      lastHoverTime = now;

      const rect = updatePointerNdc(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObject(earthMesh, false);

      if (hits.length > 0) {
        const localPt = earthMesh.worldToLocal(hits[0].point.clone());
        const { lat, lon } = vector3ToLatLon(localPt);
        const found = findCountryAtLatLon(lat, lon);
        if (found) {
          canvas.style.cursor = 'pointer';
          setHoverBorder(found.iso2);
          setTooltip({
            nameFr: found.nameFr,
            iso2: found.iso2,
            x: e.clientX - rect.left,
            y: e.clientY - rect.top,
          });
          return;
        }
      }

      canvas.style.cursor = isPointerDown ? 'grabbing' : 'grab';
      setHoverBorder(null);
      setTooltip(null);
    };

    const onPointerLeave = () => {
      isPointerDown = false;
      setHoverBorder(null);
      setTooltip(null);
      canvas.style.cursor = 'grab';
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!isPointerDown) return;
      isPointerDown = false;
      const dx = e.clientX - pointerDownX;
      const dy = e.clientY - pointerDownY;
      if (dx * dx + dy * dy > 36) return; // Glissement > 6px -> ne pas déclencher de clic

      updatePointerNdc(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObject(earthMesh, false);

      if (hits.length > 0) {
        const localPt = earthMesh.worldToLocal(hits[0].point.clone());
        const { lat, lon } = vector3ToLatLon(localPt);
        const found = findCountryAtLatLon(lat, lon);
        if (found) {
          const featured = FEATURED_COUNTRIES.find((f) => f.iso2 === found.iso2);
          const targetLat = featured ? featured.lat : found.centroid[1];
          const targetLon = featured ? featured.lon : found.centroid[0];
          onSelectRef.current({
            iso2: found.iso2,
            nameFr: found.nameFr,
            lat: targetLat,
            lon: targetLon,
          });
        }
      }
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerleave', onPointerLeave);
    canvas.addEventListener('pointerup', onPointerUp);

    // Pré-compilation shaders sur GPU matériel
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Boucle d'animation cadencée avec gestion Software WebGL
    let frameId = 0;
    let isDisposed = false;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (isDisposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (isDisposed) return;
      const delta = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.elapsedTime;

      // Vol fluide vers le pays sélectionné
      if (flyToRef.current) {
        const currentDist = camera.position.length();
        const desiredDist = THREE.MathUtils.clamp(currentDist, 2.05, 2.55);
        latLonToVector3(flyToRef.current.lat, flyToRef.current.lon, desiredDist, _vecA);

        const dampFactor = 1 - Math.exp(-4.2 * delta);
        camera.position.lerp(_vecA, dampFactor).normalize().multiplyScalar(
          THREE.MathUtils.damp(currentDist, desiredDist, 4.2, delta)
        );
        camera.lookAt(0, 0, 0);

        if (camera.position.distanceTo(_vecA) < 0.025) {
          flyToRef.current = null;
        }
      } else if (autoRotateRef.current && !prefersReducedMotion && !isSoftwareGl) {
        // Rotation planétaire douce lorsqu'aucun vol n'est actif
        const rotSpeed = isPlayingRef.current ? 0.035 : 0.08;
        const angle = delta * rotSpeed;
        const x = camera.position.x;
        const z = camera.position.z;
        camera.position.x = x * Math.cos(angle) - z * Math.sin(angle);
        camera.position.z = x * Math.sin(angle) + z * Math.cos(angle);
        camera.lookAt(0, 0, 0);
      }

      // Animation subtile de l'anneau d'onde sur la balise active
      if (activeBeaconGroup.visible && !prefersReducedMotion) {
        const wave = 1 + 0.35 * ((elapsed * 0.9) % 1);
        activeRingMesh.scale.set(wave, 1, wave);
        ringMat.opacity = 0.85 * (1 - ((elapsed * 0.9) % 1));
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    // Redimensionnement réactif (desktop, tablette, mobile)
    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = entry.contentRect.width;
      const h = entry.contentRect.height;
      if (w <= 0 || h <= 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    return () => {
      isDisposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', handleControlsStart);
      controls.dispose();

      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);

      if (hoverBorderLine) hoverBorderLine.geometry.dispose();
      if (selectedBorderLine) selectedBorderLine.geometry.dispose();
      hoverBorderMat.dispose();
      selectedBorderMat.dispose();

      earthGeom.dispose();
      earthMat.dispose();
      albedoMap.dispose();
      roughnessMap.dispose();
      bumpMap.dispose();

      atmoGeom.dispose();
      atmoMat.dispose();
      starGeom.dispose();
      starMat.dispose();
      beaconGeom.dispose();
      beaconMat.dispose();
      plinthGeom.dispose();
      plinthMat.dispose();
      mastGeom.dispose();
      mastMat.dispose();
      tipGeom.dispose();
      tipMat.dispose();
      ringGeom.dispose();
      ringMat.dispose();
      envTarget.dispose();

      renderer.dispose();
      if (canvas.parentElement === container) {
        container.removeChild(canvas);
      }
    };
  }, []);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#060a14]">
      <div
        ref={mountRef}
        className="h-full w-full cursor-grab active:cursor-grabbing"
        aria-label="Globe terrestre interactif 3D des radios d'actualité"
      />

      {tooltip && !webglError && (
        <div
          className="pointer-events-none absolute z-20 hidden rounded-lg border border-white/15 bg-[#0a101d]/95 px-3 py-1.5 shadow-lg md:block"
          style={{
            left: `${Math.min(tooltip.x + 14, (mountRef.current?.clientWidth ?? 1000) - 210)}px`,
            top: `${Math.max(tooltip.y - 42, 68)}px`,
          }}
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-100">
            <span>{getCountryFlag(tooltip.iso2)}</span>
            <span>{tooltip.nameFr}</span>
          </div>
          <div className="text-[11px] text-sky-300/90">Cliquer pour écouter l&apos;actualité</div>
        </div>
      )}

      {webglError && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#060a14] p-6 text-center">
          <div className="max-w-md rounded-xl border border-white/10 bg-[#0b1220] p-6">
            <h2 className="font-display text-lg font-semibold text-white">
              Affichage 3D indisponible
            </h2>
            <p className="mt-2 text-sm text-slate-300">{webglError}</p>
            <p className="mt-3 text-xs text-slate-400">
              Vous pouvez toujours choisir un pays depuis la barre de recherche ou les accès rapides ci-dessus.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
