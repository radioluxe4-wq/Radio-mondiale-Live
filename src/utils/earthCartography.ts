import * as THREE from 'three';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import countriesAtlas from 'world-atlas/countries-110m.json';
import { FEATURED_COUNTRIES, getCountryNameFr, getIso2FromNumeric } from '../data/countries';

export interface CountryFeatureData {
  isoNumeric: string;
  iso2: string;
  nameFr: string;
  rings: number[][][]; // Liste d'anneaux [lon, lat][]
  bbox: [number, number, number, number]; // [minLon, minLat, maxLon, maxLat]
  centroid: [number, number]; // [lon, lat]
}

interface AtlasCountryProps {
  name?: string;
}

let cachedCountries: CountryFeatureData[] | null = null;

function computeRingBBox(ring: number[][]): [number, number, number, number] {
  let minLon = Infinity;
  let minLat = Infinity;
  let maxLon = -Infinity;
  let maxLat = -Infinity;
  for (const [lon, lat] of ring) {
    if (lon < minLon) minLon = lon;
    if (lon > maxLon) maxLon = lon;
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
  }
  return [minLon, minLat, maxLon, maxLat];
}

export function getWorldCountries(): CountryFeatureData[] {
  if (cachedCountries) return cachedCountries;

  const topology = countriesAtlas as unknown as Topology<{
    countries: GeometryCollection<AtlasCountryProps>;
  }>;
  const geo = feature(topology, topology.objects.countries);

  const list: CountryFeatureData[] = [];
  for (const feat of geo.features) {
    const idStr = feat.id !== undefined ? String(feat.id).padStart(3, '0') : '';
    const propsName = feat.properties?.name;
    const iso2 = getIso2FromNumeric(idStr, propsName);
    if (!iso2 || iso2 === 'AQ') continue; // Exclure l'Antarctique des radios

    const rings: number[][][] = [];
    if (feat.geometry.type === 'Polygon') {
      for (const ring of feat.geometry.coordinates) {
        rings.push(ring as number[][]);
      }
    } else if (feat.geometry.type === 'MultiPolygon') {
      for (const poly of feat.geometry.coordinates) {
        for (const ring of poly) {
          rings.push(ring as number[][]);
        }
      }
    }

    if (rings.length === 0) continue;

    let minLon = Infinity;
    let minLat = Infinity;
    let maxLon = -Infinity;
    let maxLat = -Infinity;
    let largestRing = rings[0];

    for (const r of rings) {
      if (r.length > largestRing.length) largestRing = r;
      const [rMinLon, rMinLat, rMaxLon, rMaxLat] = computeRingBBox(r);
      if (rMinLon < minLon) minLon = rMinLon;
      if (rMaxLon > maxLon) maxLon = rMaxLon;
      if (rMinLat < minLat) minLat = rMinLat;
      if (rMaxLat > maxLat) maxLat = rMaxLat;
    }

    let sumLon = 0;
    let sumLat = 0;
    for (const [lon, lat] of largestRing) {
      sumLon += lon;
      sumLat += lat;
    }

    list.push({
      isoNumeric: idStr,
      iso2,
      nameFr: getCountryNameFr(iso2, propsName),
      rings,
      bbox: [minLon, minLat, maxLon, maxLat],
      centroid: [sumLon / largestRing.length, sumLat / largestRing.length],
    });
  }

  cachedCountries = list;
  return list;
}

/**
 * Conversion exacte (lat, lon) <-> coordonnées 3D sur THREE.SphereGeometry
 */
export function latLonToVector3(lat: number, lon: number, radius = 1, target = new THREE.Vector3()): THREE.Vector3 {
  const u = (lon + 180) / 360;
  const phi = u * Math.PI * 2;
  const theta = THREE.MathUtils.degToRad(90 - lat);

  target.set(
    -radius * Math.sin(theta) * Math.cos(phi),
    radius * Math.cos(theta),
    radius * Math.sin(theta) * Math.sin(phi)
  );
  return target;
}

export function vector3ToLatLon(point: THREE.Vector3): { lat: number; lon: number } {
  const n = point.clone().normalize();
  const lat = THREE.MathUtils.radToDeg(Math.asin(THREE.MathUtils.clamp(n.y, -1, 1)));
  let phi = Math.atan2(n.z, -n.x);
  if (phi < 0) phi += Math.PI * 2;
  const lon = (phi / (Math.PI * 2)) * 360 - 180;
  return { lat, lon };
}

function pointInRing(lon: number, lat: number, ring: number[][]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0];
    const yi = ring[i][1];
    const xj = ring[j][0];
    const yj = ring[j][1];

    // Ignorer les segments traversant l'antiméridien (±180°)
    if (Math.abs(xi - xj) > 180) continue;

    const intersect = yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function findCountryAtLatLon(lat: number, lon: number): CountryFeatureData | null {
  const countries = getWorldCountries();

  // 1. Test exact point-dans-polygone
  for (const country of countries) {
    const [minLon, minLat, maxLon, maxLat] = country.bbox;
    if (lon < minLon || lon > maxLon || lat < minLat || lat > maxLat) continue;
    for (const ring of country.rings) {
      if (pointInRing(lon, lat, ring)) {
        return country;
      }
    }
  }

  // 2. Tolérance côtière légère (2.2°) pour faciliter le clic sur les îles ou littoraux
  let closest: CountryFeatureData | null = null;
  let bestDistSq = 2.4 * 2.4;
  for (const country of countries) {
    const dLon = country.centroid[0] - lon;
    const dLat = country.centroid[1] - lat;
    const distSq = dLon * dLon + dLat * dLat;
    if (distSq < bestDistSq) {
      bestDistSq = distSq;
      closest = country;
    }
  }

  return closest;
}

/**
 * Construit les géométries de bordure 3D pour un pays (surlignage lumineux au survol/sélection)
 */
export function buildCountryBorderGeometry(iso2: string, radius = 1.003): THREE.BufferGeometry {
  const countries = getWorldCountries().filter((c) => c.iso2 === iso2);
  const positions: number[] = [];
  const p1 = new THREE.Vector3();
  const p2 = new THREE.Vector3();

  for (const country of countries) {
    for (const ring of country.rings) {
      for (let i = 0; i < ring.length - 1; i++) {
        const [lon1, lat1] = ring[i];
        const [lon2, lat2] = ring[i + 1];
        if (Math.abs(lon1 - lon2) > 180) continue;
        latLonToVector3(lat1, lon1, radius, p1);
        latLonToVector3(lat2, lon2, radius, p2);
        positions.push(p1.x, p1.y, p1.z, p2.x, p2.y, p2.z);
      }
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  return geom;
}

/**
 * Génère les textures procédurales haute résolution de la Terre (Albedo sRGB, Roughness, Bump)
 * sans aucune dépendance réseau externe (zéro 404).
 */
export function generateEarthTextures(isSoftwareGl: boolean): {
  albedoMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const width = isSoftwareGl ? 2048 : 4096;
  const height = isSoftwareGl ? 1024 : 2048;

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = width;
  albedoCanvas.height = height;
  const ctx = albedoCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = width;
  roughCanvas.height = height;
  const rCtx = roughCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = width;
  bumpCanvas.height = height;
  const bCtx = bumpCanvas.getContext('2d')!;

  const projX = (lon: number) => ((lon + 180) / 360) * width;
  const projY = (lat: number) => ((90 - lat) / 180) * height;

  // 1. Fond océanique profond avec dégradé bathymétrique subtil
  const oceanGrad = ctx.createLinearGradient(0, 0, 0, height);
  oceanGrad.addColorStop(0, '#0a192f');
  oceanGrad.addColorStop(0.25, '#091e3a');
  oceanGrad.addColorStop(0.5, '#0b2547');
  oceanGrad.addColorStop(0.75, '#091e3a');
  oceanGrad.addColorStop(1, '#081426');
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, 0, width, height);

  // Océans lisses pour reflets spéculaires réalistes (roughness ~0.40)
  rCtx.fillStyle = '#666666';
  rCtx.fillRect(0, 0, width, height);

  // Océans plats sur la bump map
  bCtx.fillStyle = '#181818';
  bCtx.fillRect(0, 0, width, height);

  // 2. Graticule géographique discret (méridiens & parallèles tous les 15°)
  ctx.strokeStyle = 'rgba(125, 195, 255, 0.08)';
  ctx.lineWidth = width >= 4096 ? 1.2 : 0.8;
  for (let lon = -165; lon <= 180; lon += 15) {
    const x = projX(lon);
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let lat = -75; lat <= 75; lat += 15) {
    const y = projY(lat);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // Équateur légèrement plus marqué
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
  ctx.beginPath();
  ctx.moveTo(0, projY(0));
  ctx.lineTo(width, projY(0));
  ctx.stroke();

  // 3. Tracer les continents et les frontières depuis world-atlas
  const countries = getWorldCountries();

  const traceRing = (targetCtx: CanvasRenderingContext2D, ring: number[][]) => {
    if (ring.length < 2) return;
    targetCtx.moveTo(projX(ring[0][0]), projY(ring[0][1]));
    for (let i = 1; i < ring.length; i++) {
      const prevLon = ring[i - 1][0];
      const [lon, lat] = ring[i];
      // Éviter les traits horizontaux traversant la carte à l'antiméridien
      if (Math.abs(lon - prevLon) > 180) {
        targetCtx.moveTo(projX(lon), projY(lat));
      } else {
        targetCtx.lineTo(projX(lon), projY(lat));
      }
    }
  };

  for (const country of countries) {
    // Variation tonale subtile par latitude & index pour un relief cartographique vivant
    const absLat = Math.abs(country.centroid[1]);
    const isAridBelt = absLat > 16 && absLat < 34;
    const isBoreal = absLat > 54;

    const landColor = isBoreal
      ? '#213838'
      : isAridBelt
        ? '#2a3d34'
        : '#1c3833';

    ctx.beginPath();
    rCtx.beginPath();
    bCtx.beginPath();

    for (const ring of country.rings) {
      traceRing(ctx, ring);
      traceRing(rCtx, ring);
      traceRing(bCtx, ring);
    }

    ctx.fillStyle = landColor;
    ctx.fill();
    ctx.strokeStyle = 'rgba(130, 200, 255, 0.34)';
    ctx.lineWidth = width >= 4096 ? 1.5 : 1.0;
    ctx.stroke();

    // Terres plus mates que les océans
    rCtx.fillStyle = '#d4d4d4';
    rCtx.fill();

    // Relief continental léger
    bCtx.fillStyle = '#888888';
    bCtx.fill();
    bCtx.strokeStyle = '#c8c8c8';
    bCtx.lineWidth = width >= 4096 ? 2 : 1.2;
    bCtx.stroke();
  }

  // 4. Lueur urbaine chaleureuse sur les capitales des pays d'actualité
  for (const c of FEATURED_COUNTRIES) {
    const cx = projX(c.lon);
    const cy = projY(c.lat);
    const glowR = width >= 4096 ? 16 : 9;
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, glowR);
    grad.addColorStop(0, 'rgba(251, 191, 36, 0.72)');
    grad.addColorStop(0.45, 'rgba(56, 189, 248, 0.25)');
    grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, glowR, 0, Math.PI * 2);
    ctx.fill();
  }

  const albedoMap = new THREE.CanvasTexture(albedoCanvas);
  albedoMap.colorSpace = THREE.SRGBColorSpace;
  albedoMap.wrapS = THREE.RepeatWrapping;
  albedoMap.wrapT = THREE.ClampToEdgeWrapping;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.ClampToEdgeWrapping;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.ClampToEdgeWrapping;

  return { albedoMap, roughnessMap, bumpMap };
}
