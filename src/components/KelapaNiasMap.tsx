'use client';

import 'leaflet/dist/leaflet.css';
import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import {
  KALI_BETIK_LINE,
  KELAPA_NIAS_GATE,
  KELAPA_NIAS_POLYGON,
  buildStreetGridWaypoints,
} from '@/lib/geo';
import { useLanguage } from '@/lib/i18n';
import { escapeHtml, sanitizeHexColor } from '@/lib/utils';
import type { CompartmentData } from './CompartmentBars';

export interface MapHubItem {
  id: string;
  name: string;
  complexName?: string;
  canalSide: string;
  lat: number;
  lng: number;
  needsPickup: boolean;
  triggerReasons: string[];
  maxFillPercent: number;
  compartments: CompartmentData[];
}

export interface MapRouteStop {
  id: string;
  name: string;
  complexName?: string;
  lat: number;
  lng: number;
}

export interface FleetRouteOverlay {
  id: string;
  label: string;
  color: string;
  depot: { lat: number; lng: number };
  stops: MapRouteStop[];
  roadPath?: Array<{ lat: number; lng: number }>;
  truckPos: { lat: number; lng: number };
  truckHeading: number;
}

export interface KelapaNiasMapProps {
  hubs: MapHubItem[];
  selectedHubId?: string | null;
  onSelectHub?: (hubId: string) => void;
  routeStops?: MapRouteStop[];
  fleetRoutes?: FleetRouteOverlay[];
  selectedTruckId?: string | null;
  onSelectTruck?: (truckId: string) => void;
  truckPos?: { lat: number; lng: number } | null;
  truckHeading?: number;
  truckLabel?: string;
  heightClassName?: string;
  focusCenter?: { lat: number; lng: number };
  focusZoom?: number;
}

const DEFAULT_FOCUS_CENTER = { lat: -6.1516, lng: 106.9114 };
const DEFAULT_FOCUS_ZOOM = 16;

const ARCGIS_STREET =
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}';
const ARCGIS_SATELLITE =
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';

const INGUB_BAR_COLORS: Record<string, string> = {
  ORGANIK: '#15803D',
  ANORGANIK: '#CA8A04',
  B3: '#B91C1C',
  RESIDU: '#475569',
};

const COMP_ORDER = ['ORGANIK', 'ANORGANIK', 'B3', 'RESIDU'];

function buildCompactHubIcon(hub: MapHubItem, selected: boolean): L.DivIcon {
  const fill = hub.needsPickup ? '#B91C1C' : '#15803D';
  const size = selected ? 16 : 12;
  const border = selected ? '2.5px solid #0F172A' : '2px solid #FFFFFF';
  const shadow = selected
    ? '0 0 0 3px rgba(15,23,42,0.22), 0 1px 4px rgba(15,23,42,0.25)'
    : '0 1px 3px rgba(15,23,42,0.28)';

  return L.divIcon({
    html: `<div style="width:${size}px;height:${size}px;border-radius:999px;background:${fill};border:${border};box-shadow:${shadow};cursor:pointer;"></div>`,
    className: 'totoria-hub-dot',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

function buildHubIcon(
  hub: MapHubItem,
  selected: boolean,
  stopNumber?: number,
  anchorOffset: [number, number] = [0, 0],
): L.DivIcon {
  const byCategory = new Map(hub.compartments.map((c) => [c.category, c.fillPercent]));
  const barsHtml = COMP_ORDER.map((cat) => {
    const pct = Math.min(100, Math.max(0, byCategory.get(cat) ?? 0));
    const color = INGUB_BAR_COLORS[cat];
    return `<div style="width:5px;height:18px;background:#E2E6E2;border-radius:1px;position:relative;overflow:hidden;">
      <div style="position:absolute;bottom:0;left:0;right:0;height:${pct}%;background:${color};border-radius:1px;"></div>
    </div>`;
  }).join('');

  const borderColor = selected
    ? '#0F172A'
    : hub.needsPickup
      ? '#B91C1C'
      : '#CBD5E1';
  const borderWidth = selected || hub.needsPickup ? '2px' : '1px';
  const bg = hub.needsPickup ? '#FEF2F2' : '#FFFFFF';
  const shadow = selected
    ? '0 0 0 3px rgba(15,23,42,0.18), 0 2px 6px rgba(15,23,42,0.18)'
    : '0 1px 3px rgba(15,23,42,0.12)';
  const badgeHtml =
    typeof stopNumber === 'number'
      ? `<span style="position:absolute;top:-7px;right:-7px;min-width:16px;height:16px;padding:0 3px;border-radius:999px;background:#0F172A;color:#FFFFFF;font-family:'JetBrains Mono',monospace;font-size:9px;font-weight:700;display:flex;align-items:center;justify-content:center;border:1px solid #FFFFFF;">${stopNumber}</span>`
      : '';

  const html = `<div style="position:relative;display:flex;flex-direction:column;align-items:center;gap:2px;padding:3px 4px;background:${bg};border:${borderWidth} solid ${borderColor};border-radius:4px;box-shadow:${shadow};cursor:pointer;min-width:34px;">
    ${badgeHtml}
    <div style="font-family:'JetBrains Mono',monospace;font-size:10px;font-weight:700;line-height:1;color:#0F172A;">${escapeHtml(hub.id)}</div>
    <div style="display:flex;align-items:flex-end;gap:2px;height:18px;">${barsHtml}</div>
  </div>`;

  return L.divIcon({
    html,
    className: 'totoria-hub-pin',
    iconSize: [36, 36],
    iconAnchor: [18 - anchorOffset[0], 18 - anchorOffset[1]],
  });
}

function buildTruckIcon(
  heading: number,
  label?: string,
  bodyColor = '#15803D',
  selected = false,
): L.DivIcon {
  const safeHeading = Number.isFinite(heading) ? heading : 0;
  const safeColor = sanitizeHexColor(bodyColor, '#15803D');
  const ringStyle = selected
    ? `box-shadow:0 0 0 3px #FFFFFF, 0 0 0 5px ${safeColor};border-radius:999px;background:rgba(255,255,255,0.22);`
    : '';
  const labelHtml = label
    ? `<div style="margin-top:2px;padding:1px 5px;border-radius:3px;background:${selected ? safeColor : '#0F172A'};color:#FFFFFF;font-family:'JetBrains Mono',monospace;font-size:9px;font-weight:700;white-space:nowrap;border:1px solid ${selected ? '#FFFFFF' : safeColor};">${escapeHtml(label)}</div>`
    : '';

  const html = `<div style="display:flex;flex-direction:column;align-items:center;pointer-events:auto;cursor:pointer;">
    <div style="width:38px;height:38px;display:flex;align-items:center;justify-content:center;${ringStyle}transform:rotate(${safeHeading}deg);transition:transform 250ms cubic-bezier(0.2,0,0,1);filter:drop-shadow(0 2px 3px rgba(15,23,42,0.35));">
      <svg width="26" height="36" viewBox="0 0 26 36" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <rect x="2" y="13" width="22" height="20" rx="3" fill="${safeColor}" stroke="#0F172A" stroke-width="1.5"/>
        <line x1="6" y1="18" x2="20" y2="18" stroke="#F0FDF4" stroke-width="1.2" stroke-opacity="0.7"/>
        <line x1="6" y1="23" x2="20" y2="23" stroke="#F0FDF4" stroke-width="1.2" stroke-opacity="0.7"/>
        <line x1="6" y1="28" x2="20" y2="28" stroke="#F0FDF4" stroke-width="1.2" stroke-opacity="0.7"/>
        <rect x="3.5" y="3" width="19" height="11" rx="3" fill="#FFFFFF" stroke="#0F172A" stroke-width="1.5"/>
        <rect x="5.5" y="5" width="15" height="4.5" rx="1" fill="#0F172A"/>
        <rect x="1" y="6" width="2.5" height="4" rx="1" fill="#0F172A"/>
        <rect x="22.5" y="6" width="2.5" height="4" rx="1" fill="#0F172A"/>
        <rect x="1" y="20" width="2.5" height="5" rx="1" fill="#0F172A"/>
        <rect x="22.5" y="20" width="2.5" height="5" rx="1" fill="#0F172A"/>
        <rect x="1" y="27" width="2.5" height="4" rx="1" fill="#0F172A"/>
        <rect x="22.5" y="27" width="2.5" height="4" rx="1" fill="#0F172A"/>
        <polygon points="13,0 16,3.5 10,3.5" fill="#FEF08A" stroke="#0F172A" stroke-width="0.8"/>
      </svg>
    </div>
    ${labelHtml}
  </div>`;

  return L.divIcon({
    html,
    className: 'totoria-truck-pin',
    iconSize: [44, 48],
    iconAnchor: [22, 18],
  });
}

function buildGateIcon(label: string): L.DivIcon {
  const html = `<div style="display:flex;align-items:center;gap:4px;padding:2px 6px;border-radius:3px;background:#0F172A;color:#FFFFFF;font-family:'JetBrains Mono',monospace;font-size:10px;font-weight:700;white-space:nowrap;border:1px solid #FFFFFF;box-shadow:0 1px 3px rgba(15,23,42,0.25);">
    <span>${escapeHtml(label)}</span>
  </div>`;
  return L.divIcon({
    html,
    className: 'totoria-gate-pin',
    iconSize: [64, 20],
    iconAnchor: [32, 10],
  });
}

export function KelapaNiasMap({
  hubs,
  selectedHubId,
  onSelectHub,
  routeStops,
  fleetRoutes,
  selectedTruckId,
  onSelectTruck,
  truckPos,
  truckHeading = 0,
  truckLabel,
  heightClassName = 'h-[520px]',
  focusCenter = DEFAULT_FOCUS_CENTER,
  focusZoom = DEFAULT_FOCUS_ZOOM,
}: KelapaNiasMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const demoOverlayLayerRef = useRef<L.LayerGroup | null>(null);
  const hubLayerRef = useRef<L.LayerGroup | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);
  const fleetRouteLayerRef = useRef<L.LayerGroup | null>(null);
  const fleetTruckLayerRef = useRef<L.LayerGroup | null>(null);
  const truckMarkerRef = useRef<L.Marker | null>(null);
  const onSelectHubRef = useRef(onSelectHub);
  onSelectHubRef.current = onSelectHub;
  const onSelectTruckRef = useRef(onSelectTruck);
  onSelectTruckRef.current = onSelectTruck;
  const mountedBasemapRef = useRef<'street' | 'satellite'>('street');
  const { t } = useLanguage();

  const [basemap, setBasemap] = useState<'street' | 'satellite'>('street');
  const [showDemoBoundary, setShowDemoBoundary] = useState(false);
  const [currentZoom, setCurrentZoom] = useState<number>(focusZoom);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [focusCenter.lat, focusCenter.lng],
      zoom: focusZoom,
      zoomControl: true,
      attributionControl: true,
    });

    const initialTiles = L.tileLayer(ARCGIS_STREET, {
      maxZoom: 19,
      attribution: 'ArcGIS / OpenStreetMap',
    }).addTo(map);
    tileLayerRef.current = initialTiles;

    demoOverlayLayerRef.current = L.layerGroup().addTo(map);
    routeLayerRef.current = L.layerGroup().addTo(map);
    fleetRouteLayerRef.current = L.layerGroup().addTo(map);
    hubLayerRef.current = L.layerGroup().addTo(map);
    fleetTruckLayerRef.current = L.layerGroup().addTo(map);

    map.on('zoomend', () => {
      setCurrentZoom(map.getZoom());
    });

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      demoOverlayLayerRef.current = null;
      hubLayerRef.current = null;
      routeLayerRef.current = null;
      fleetRouteLayerRef.current = null;
      fleetTruckLayerRef.current = null;
      truckMarkerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Optional demo boundary overlay (RW 017 Kelapa Nias + Kali Betik)
  useEffect(() => {
    const layer = demoOverlayLayerRef.current;
    if (!layer) return;
    layer.clearLayers();
    if (!showDemoBoundary) return;

    const polyPoints: L.LatLngExpression[] = KELAPA_NIAS_POLYGON.map((p) => [p.lat, p.lng]);
    L.polygon(polyPoints, {
      color: '#0369A1',
      weight: 2,
      fillColor: '#15803D',
      fillOpacity: 0.06,
    })
      .bindTooltip(
        escapeHtml(
          t(
            'Batas Demo RW 017 · Komplek Kelapa Nias I-XIII',
            'RW 017 Demo Boundary · Kelapa Nias I-XIII Complex',
          ),
        ),
        { sticky: true },
      )
      .addTo(layer);

    L.polyline(
      KALI_BETIK_LINE.map((p) => [p.lat, p.lng] as L.LatLngExpression),
      {
        color: '#0369A1',
        weight: 4,
        dashArray: '8 6',
        opacity: 0.9,
      },
    )
      .bindTooltip(
        escapeHtml(
          t('Sekat Kali Betik (Utara / Selatan)', 'Kali Betik Canal Divider (North / South)'),
        ),
        {
          sticky: true,
          direction: 'top',
        },
      )
      .addTo(layer);

    L.marker([KELAPA_NIAS_GATE.lat, KELAPA_NIAS_GATE.lng], {
      icon: buildGateIcon(t('GERBANG', 'GATE')),
      zIndexOffset: 200,
    })
      .bindTooltip(
        escapeHtml(
          t('Gerbang Utama Komplek Kelapa Nias', 'Kelapa Nias Complex Main Gate'),
        ),
        { direction: 'top' },
      )
      .addTo(layer);
  }, [showDemoBoundary, t]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (mountedBasemapRef.current === basemap) return;
    mountedBasemapRef.current = basemap;
    if (tileLayerRef.current) {
      tileLayerRef.current.remove();
    }
    tileLayerRef.current = L.tileLayer(
      basemap === 'street' ? ARCGIS_STREET : ARCGIS_SATELLITE,
      {
        maxZoom: 19,
        attribution:
          basemap === 'street'
            ? 'ArcGIS World Street Map'
            : 'ArcGIS World Imagery',
      },
    ).addTo(map);
    tileLayerRef.current.bringToBack();
  }, [basemap]);

  // Render dynamic street-grid route polyline (single route fallback when fleetRoutes absent)
  useEffect(() => {
    const layer = routeLayerRef.current;
    if (!layer) return;
    layer.clearLayers();
    if (fleetRoutes && fleetRoutes.length > 0) return;

    if (routeStops && routeStops.length > 0) {
      const rawPoints = [
        { lat: KELAPA_NIAS_GATE.lat, lng: KELAPA_NIAS_GATE.lng },
        ...routeStops.map((s) => ({ lat: s.lat, lng: s.lng })),
        { lat: KELAPA_NIAS_GATE.lat, lng: KELAPA_NIAS_GATE.lng },
      ];
      const gridPath: L.LatLngExpression[] = buildStreetGridWaypoints(rawPoints).map((p) => [
        p.lat,
        p.lng,
      ]);

      L.polyline(gridPath, {
        color: '#FFFFFF',
        weight: 5,
        opacity: 0.78,
      }).addTo(layer);

      L.polyline(gridPath, {
        color: '#15803D',
        weight: 2.5,
        dashArray: '6 6',
        opacity: 0.9,
      }).addTo(layer);
    }
  }, [routeStops, fleetRoutes]);

  // Render multi-truck color-coded zone routes & live moving truck markers
  useEffect(() => {
    const routeLayer = fleetRouteLayerRef.current;
    const truckLayer = fleetTruckLayerRef.current;
    if (!routeLayer || !truckLayer) return;
    routeLayer.clearLayers();
    truckLayer.clearLayers();

    if (!fleetRoutes || fleetRoutes.length === 0) return;

    for (const fleet of fleetRoutes) {
      const isSelectedTruck = fleet.id === selectedTruckId;
      if (fleet.roadPath && fleet.roadPath.length >= 2) {
        const osrmPath: L.LatLngExpression[] = fleet.roadPath.map((p) => [p.lat, p.lng]);
        L.polyline(osrmPath, {
          color: '#FFFFFF',
          weight: isSelectedTruck ? 6 : 4,
          opacity: isSelectedTruck ? 0.92 : 0.72,
          lineJoin: 'round',
          lineCap: 'round',
        }).addTo(routeLayer);
        L.polyline(osrmPath, {
          color: fleet.color,
          weight: isSelectedTruck ? 3.5 : 2.5,
          opacity: isSelectedTruck ? 1 : 0.85,
          lineJoin: 'round',
          lineCap: 'round',
        }).addTo(routeLayer);
      } else if (fleet.stops.length > 0) {
        const rawPoints = [
          { lat: fleet.depot.lat, lng: fleet.depot.lng },
          ...fleet.stops.map((s) => ({ lat: s.lat, lng: s.lng })),
          { lat: fleet.depot.lat, lng: fleet.depot.lng },
        ];
        const gridPath: L.LatLngExpression[] = buildStreetGridWaypoints(rawPoints).map((p) => [
          p.lat,
          p.lng,
        ]);
        L.polyline(gridPath, {
          color: '#FFFFFF',
          weight: isSelectedTruck ? 6 : 4,
          opacity: isSelectedTruck ? 0.9 : 0.65,
        }).addTo(routeLayer);
        L.polyline(gridPath, {
          color: fleet.color,
          weight: isSelectedTruck ? 3.5 : 2.5,
          dashArray: '7 6',
          opacity: isSelectedTruck ? 1 : 0.72,
        }).addTo(routeLayer);
      }

      const truckMarker = L.marker([fleet.truckPos.lat, fleet.truckPos.lng], {
        icon: buildTruckIcon(fleet.truckHeading, fleet.label, fleet.color, isSelectedTruck),
        zIndexOffset: isSelectedTruck ? 1000 : 900,
      });
      truckMarker.on('click', () => {
        onSelectTruckRef.current?.(fleet.id);
      });
      truckMarker.addTo(truckLayer);
    }
  }, [fleetRoutes, selectedTruckId]);

  // Zoom-adaptive Micro-Hub markers (LOD: pin 4-bar saat zoom masuk, titik ringkas saat zoom keluar)
  useEffect(() => {
    const map = mapRef.current;
    const layer = hubLayerRef.current;
    if (!layer || !map) return;
    layer.clearLayers();

    const useDetailedPins = currentZoom >= 15;
    const stopOrder = new Map<string, number>();
    if (routeStops) {
      routeStops.forEach((s, idx) => stopOrder.set(s.id, idx + 1));
    }

    // De-overlap deterministik berbasis piksel agar pin berdekatan seperti JA7/KH8 tidak saling menumpuk
    const placedPoints: Array<{ x: number; y: number }> = [];
    const pinW = 36;
    const pinH = 36;
    const candidateOffsets: Array<[number, number]> = [
      [0, 0],
      [26, 0],
      [-26, 0],
      [0, -28],
      [0, 28],
      [26, -24],
      [-26, -24],
      [26, 24],
      [-26, 24],
    ];

    const prioritizedHubs = [...hubs].sort((a, b) => {
      const score = (h: MapHubItem) => (h.id === selectedHubId ? 3 : h.needsPickup ? 2 : 1);
      const diff = score(b) - score(a);
      return diff !== 0 ? diff : a.id.localeCompare(b.id);
    });

    for (const hub of prioritizedHubs) {
      const isSelected = hub.id === selectedHubId;
      let offset: [number, number] = [0, 0];

      if (useDetailedPins) {
        const projected = map.project([hub.lat, hub.lng], currentZoom);
        for (const candidate of candidateOffsets) {
          const cx = projected.x + candidate[0];
          const cy = projected.y + candidate[1];
          const collides = placedPoints.some(
            (p) => Math.abs(p.x - cx) < pinW && Math.abs(p.y - cy) < pinH,
          );
          if (!collides) {
            offset = candidate;
            placedPoints.push({ x: cx, y: cy });
            break;
          }
        }
        if (placedPoints.length === 0 || (offset[0] === 0 && offset[1] === 0)) {
          placedPoints.push({ x: projected.x + offset[0], y: projected.y + offset[1] });
        }
      }

      const icon = useDetailedPins
        ? buildHubIcon(hub, isSelected, stopOrder.get(hub.id), offset)
        : buildCompactHubIcon(hub, isSelected);
      const marker = L.marker([hub.lat, hub.lng], {
        icon,
        zIndexOffset: isSelected ? 500 : hub.needsPickup ? 400 : 100,
      });

      const compLines = COMP_ORDER.map((cat) => {
        const comp = hub.compartments.find((c) => c.category === cat);
        const pct = comp?.fillPercent ?? 0;
        const dot = INGUB_BAR_COLORS[cat];
        return `<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;font-family:'JetBrains Mono',monospace;font-size:10px;">
          <span style="display:inline-flex;align-items:center;gap:4px;"><span style="width:6px;height:6px;border-radius:1px;background:${dot};display:inline-block;"></span>${escapeHtml(cat)}</span>
          <strong>${pct}%</strong>
        </div>`;
      }).join('');

      const complexLabel = hub.complexName ?? 'Kelapa Nias';
      marker.bindTooltip(
        `<div style="min-width:160px;padding:2px 0;">
          <div style="font-weight:700;font-size:11px;color:#0F172A;margin-bottom:2px;">${escapeHtml(hub.id)} · ${escapeHtml(hub.name)}</div>
          <div style="font-size:10px;color:#475569;margin-bottom:5px;">${escapeHtml(t('Komplek', 'Complex'))} ${escapeHtml(complexLabel)}</div>
          ${compLines}
        </div>`,
        { direction: 'top', offset: [offset[0], (useDetailedPins ? -16 : -8) + offset[1]] },
      );

      marker.on('click', () => {
        onSelectHubRef.current?.(hub.id);
      });

      marker.addTo(layer);
    }
  }, [hubs, selectedHubId, routeStops, currentZoom, t]);

  // Render & update rotating top-down SVG truck marker
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!truckPos) {
      if (truckMarkerRef.current) {
        truckMarkerRef.current.remove();
        truckMarkerRef.current = null;
      }
      return;
    }

    const icon = buildTruckIcon(truckHeading, truckLabel);
    if (!truckMarkerRef.current) {
      truckMarkerRef.current = L.marker([truckPos.lat, truckPos.lng], {
        icon,
        zIndexOffset: 900,
      }).addTo(map);
    } else {
      truckMarkerRef.current.setLatLng([truckPos.lat, truckPos.lng]);
      truckMarkerRef.current.setIcon(icon);
    }
  }, [truckPos, truckHeading, truckLabel]);

  function handleResetFocus() {
    mapRef.current?.setView([focusCenter.lat, focusCenter.lng], focusZoom, { animate: true });
  }

  return (
    <div
      className={`flex w-full flex-col overflow-hidden rounded-card border border-border bg-surface ${heightClassName}`}
    >
      <div className="relative min-h-0 flex-1">
        <div ref={containerRef} className="h-full w-full" />

        {/* Toolbar top-right: Reset to nearest area + Demo Boundary + Basemap */}
        <div className="pointer-events-auto absolute right-3 top-3 z-[400] flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={handleResetFocus}
            className="whitespace-nowrap rounded-control border border-border-strong bg-white px-2.5 py-1.5 font-mono text-[11px] font-semibold text-ink-secondary shadow-sm transition-colors hover:bg-subtle"
          >
            {t('Lokasi Saya', 'My Area')}
          </button>

          <button
            type="button"
            aria-pressed={showDemoBoundary}
            onClick={() => setShowDemoBoundary((prev) => !prev)}
            className={`whitespace-nowrap rounded-control border px-2.5 py-1.5 font-mono text-[11px] font-semibold shadow-sm transition-colors ${
              showDemoBoundary
                ? 'border-[#0369A1] bg-[#0369A1] text-white'
                : 'border-border-strong bg-white text-ink-secondary hover:bg-subtle'
            }`}
          >
            {showDemoBoundary ? t('Batas Demo: ON', 'Demo Lines: ON') : t('Batas Demo', 'Demo Lines')}
          </button>

          <div
            role="group"
            aria-label={t('Jenis peta', 'Basemap layer')}
            className="flex overflow-hidden rounded-control border border-border-strong bg-white shadow-sm"
          >
            <button
              type="button"
              aria-pressed={basemap === 'street'}
              onClick={() => setBasemap('street')}
              className={`whitespace-nowrap px-2.5 py-1.5 font-mono text-[11px] font-semibold transition-colors ${
                basemap === 'street'
                  ? 'bg-ink-primary text-white'
                  : 'bg-white text-ink-secondary hover:bg-subtle'
              }`}
            >
              {t('Peta Jalan', 'Street Map')}
            </button>
            <button
              type="button"
              aria-pressed={basemap === 'satellite'}
              onClick={() => setBasemap('satellite')}
              className={`whitespace-nowrap border-l border-border-strong px-2.5 py-1.5 font-mono text-[11px] font-semibold transition-colors ${
                basemap === 'satellite'
                  ? 'bg-ink-primary text-white'
                  : 'bg-white text-ink-secondary hover:bg-subtle'
              }`}
            >
              {t('Citra Satelit', 'Satellite')}
            </button>
          </div>
        </div>
      </div>

      {/* Footer legenda terpisah di bawah kanvas peta agar tidak pernah menabrak pin selatan seperti KL2 */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-white px-3 py-2 text-[11px] text-ink-secondary">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {currentZoom >= 15 ? (
            <>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-[2px] bg-ingub-organik" />
                {t('Organik', 'Organic')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-[2px] bg-ingub-anorganik" />
                {t('Anorganik', 'Inorganic')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-[2px] bg-ingub-b3" />
                {t('B3', 'Hazardous')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-[2px] bg-ingub-residu" />
                {t('Residu', 'Residual')}
              </span>
            </>
          ) : (
            <>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-ingub-organik" />
                {t('Normal', 'Normal')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-ingub-b3" />
                {t('Perlu Jemput', 'Pickup Due')}
              </span>
              <span className="text-[10px] text-ink-muted">
                {t('Zoom masuk untuk detail 4 slot', 'Zoom in for 4-slot detail')}
              </span>
            </>
          )}
          {showDemoBoundary ? (
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-4 border-t-2 border-dashed border-canal" />
              {t('Kali Betik (Demo)', 'Kali Betik (Demo)')}
            </span>
          ) : null}
        </div>
        <span className="font-mono text-[10px] tabular-nums text-ink-muted">
          {hubs.length} {t('Hub aktif', 'active Hubs')}
        </span>
      </div>
    </div>
  );
}
