'use client';

import 'leaflet/dist/leaflet.css';
import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { buildStreetGridWaypoints } from '@/lib/geo';
import { useLanguage } from '@/lib/i18n';
import { escapeHtml } from '@/lib/utils';
import type { HubItem } from './types';

interface WargaNearbyMapProps {
  origin: { lat: number; lng: number };
  hubs: HubItem[];
  selectedHubId: string;
  onSelectHub: (hubId: string) => void;
  onRequestGps?: () => void;
  gpsActive?: boolean;
  heightClassName?: string;
}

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

function buildCompactHubIcon(hub: HubItem, selected: boolean): L.DivIcon {
  const fill = hub.needsPickup ? '#B91C1C' : '#15803D';
  const size = selected ? 14 : 11;
  const border = selected ? '2.5px solid #0F172A' : '2px solid #FFFFFF';
  return L.divIcon({
    html: `<div style="width:${size}px;height:${size}px;border-radius:999px;background:${fill};border:${border};box-shadow:0 1px 3px rgba(15,23,42,0.28);cursor:pointer;"></div>`,
    className: 'totoria-warga-hub-dot',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

function buildHubIcon(hub: HubItem, selected: boolean): L.DivIcon {
  const byCat = new Map(hub.compartments.map((c) => [c.category, c.fillPercent]));
  const bars = COMP_ORDER.map((cat) => {
    const pct = Math.min(100, Math.max(0, byCat.get(cat) ?? 0));
    const color = INGUB_BAR_COLORS[cat];
    return `<div style="width:4px;height:15px;background:#E2E6E2;border-radius:1px;position:relative;overflow:hidden;">
      <div style="position:absolute;bottom:0;left:0;right:0;height:${pct}%;background:${color};border-radius:1px;"></div>
    </div>`;
  }).join('');

  const borderColor = selected ? '#0F172A' : hub.needsPickup ? '#B91C1C' : '#CBD5E1';
  const borderWidth = selected || hub.needsPickup ? '2px' : '1px';
  const bg = hub.needsPickup ? '#FEF2F2' : '#FFFFFF';
  const shadow = selected
    ? '0 0 0 3px rgba(15,23,42,0.18), 0 2px 6px rgba(15,23,42,0.18)'
    : '0 1px 3px rgba(15,23,42,0.14)';

  return L.divIcon({
    html: `<div style="display:flex;flex-direction:column;align-items:center;gap:2px;padding:3px 4px;background:${bg};border:${borderWidth} solid ${borderColor};border-radius:4px;box-shadow:${shadow};cursor:pointer;min-width:30px;">
      <div style="font-family:'JetBrains Mono',monospace;font-size:9px;font-weight:700;line-height:1;color:#0F172A;">${escapeHtml(hub.id)}</div>
      <div style="display:flex;align-items:flex-end;gap:2px;height:15px;">${bars}</div>
    </div>`,
    className: 'totoria-warga-hub-pin',
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  });
}

function buildOriginIcon(gpsActive: boolean): L.DivIcon {
  const color = gpsActive ? '#0369A1' : '#15803D';
  return L.divIcon({
    html: `<div style="position:relative;width:24px;height:24px;display:flex;align-items:center;justify-content:center;">
      <span style="position:absolute;inset:0;border-radius:999px;background:${color};opacity:0.22;"></span>
      <span style="width:12px;height:12px;border-radius:999px;background:${color};border:2.5px solid #FFFFFF;box-shadow:0 1px 4px rgba(15,23,42,0.35);"></span>
    </div>`,
    className: 'totoria-origin-pin',
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  });
}

export function WargaNearbyMap({
  origin,
  hubs,
  selectedHubId,
  onSelectHub,
  onRequestGps,
  gpsActive = false,
  heightClassName = 'h-[280px] sm:h-[320px]',
}: WargaNearbyMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);
  const hubLayerRef = useRef<L.LayerGroup | null>(null);
  const originMarkerRef = useRef<L.Marker | null>(null);
  const onSelectHubRef = useRef(onSelectHub);
  onSelectHubRef.current = onSelectHub;
  const mountedBasemapRef = useRef<'street' | 'satellite'>('street');
  const hasFittedRef = useRef(false);
  const { t } = useLanguage();

  const [basemap, setBasemap] = useState<'street' | 'satellite'>('street');
  const [currentZoom, setCurrentZoom] = useState<number>(16);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [origin.lat, origin.lng],
      zoom: 16,
      zoomControl: false,
      attributionControl: false,
    });

    // Letakkan tombol zoom + / - di kanan bawah agar tidak berdesakan dengan tombol GPS dan pin utara
    L.control.zoom({ position: 'bottomright' }).addTo(map);

    tileLayerRef.current = L.tileLayer(ARCGIS_STREET, { maxZoom: 19 }).addTo(map);
    routeLayerRef.current = L.layerGroup().addTo(map);
    hubLayerRef.current = L.layerGroup().addTo(map);
    map.on('zoomend', () => setCurrentZoom(map.getZoom()));
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      routeLayerRef.current = null;
      hubLayerRef.current = null;
      originMarkerRef.current = null;
      hasFittedRef.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (mountedBasemapRef.current === basemap) return;
    mountedBasemapRef.current = basemap;
    if (tileLayerRef.current) tileLayerRef.current.remove();
    tileLayerRef.current = L.tileLayer(
      basemap === 'street' ? ARCGIS_STREET : ARCGIS_SATELLITE,
      { maxZoom: 19 },
    ).addTo(map);
    tileLayerRef.current.bringToBack();
  }, [basemap]);

  // Origin beacon (Home or Live GPS)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const icon = buildOriginIcon(gpsActive);
    const label = escapeHtml(
      gpsActive ? t('Posisi GPS Anda', 'Your GPS Location') : t('Rumah Anda', 'Your Home'),
    );
    if (!originMarkerRef.current) {
      originMarkerRef.current = L.marker([origin.lat, origin.lng], {
        icon,
        zIndexOffset: 700,
      })
        .bindTooltip(label, { direction: 'top', offset: [0, -10] })
        .addTo(map);
    } else {
      originMarkerRef.current.setLatLng([origin.lat, origin.lng]);
      originMarkerRef.current.setIcon(icon);
      originMarkerRef.current.setTooltipContent(label);
    }
  }, [origin.lat, origin.lng, gpsActive, t]);

  // Fit bounds once around origin + closest hubs
  useEffect(() => {
    const map = mapRef.current;
    if (!map || hasFittedRef.current || hubs.length === 0) return;
    const pts: L.LatLngExpression[] = [
      [origin.lat, origin.lng],
      ...hubs.slice(0, 6).map((h) => [h.lat, h.lng] as L.LatLngExpression),
    ];
    map.fitBounds(L.latLngBounds(pts), {
      paddingTopLeft: [44, 52],
      paddingBottomRight: [44, 52],
      maxZoom: 16,
    });
    hasFittedRef.current = true;
  }, [hubs, origin.lat, origin.lng]);

  // Walking route polyline snapped to real OSRM foot roads (fallback to grid while loading)
  useEffect(() => {
    const layer = routeLayerRef.current;
    if (!layer) return;
    layer.clearLayers();
    const target = hubs.find((h) => h.id === selectedHubId);
    if (!target) return;

    let cancelled = false;
    const draw = (pts: Array<{ lat: number; lng: number }>, dashed: boolean) => {
      layer.clearLayers();
      const coords: L.LatLngExpression[] = pts.map((p) => [p.lat, p.lng]);
      L.polyline(coords, { color: '#FFFFFF', weight: 6, opacity: 0.85, lineJoin: 'round', lineCap: 'round' }).addTo(layer);
      L.polyline(coords, {
        color: '#0369A1',
        weight: 3.5,
        dashArray: dashed ? '6 5' : undefined,
        opacity: 0.95,
        lineJoin: 'round',
        lineCap: 'round',
      }).addTo(layer);
    };

    const fallback = buildStreetGridWaypoints([
      { lat: origin.lat, lng: origin.lng },
      { lat: target.lat, lng: target.lng },
    ]).map((p) => ({ lat: p.lat, lng: p.lng }));
    draw(fallback, true);

    fetch('/api/route-geometry', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        profile: 'foot',
        points: [
          { lat: origin.lat, lng: origin.lng },
          { lat: target.lat, lng: target.lng },
        ],
      }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { path?: Array<{ lat: number; lng: number }> } | null) => {
        if (!cancelled && data?.path && data.path.length >= 2) {
          draw(data.path, false);
        }
      })
      .catch(() => {
        // keep fallback
      });

    return () => {
      cancelled = true;
    };
  }, [hubs, origin.lat, origin.lng, selectedHubId]);

  // Nearby Hub pins with zoom-adaptive LOD (4-bar pins zoomed in, dots zoomed out across all 114 hubs)
  useEffect(() => {
    const layer = hubLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    const useDetailedPins = currentZoom >= 15;
    for (const hub of hubs) {
      const selected = hub.id === selectedHubId;
      const marker = L.marker([hub.lat, hub.lng], {
        icon: useDetailedPins ? buildHubIcon(hub, selected) : buildCompactHubIcon(hub, selected),
        zIndexOffset: selected ? 600 : hub.needsPickup ? 400 : 150,
      });

      const compLines = COMP_ORDER.map((cat) => {
        const pct = hub.compartments.find((c) => c.category === cat)?.fillPercent ?? 0;
        return `<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;font-family:'JetBrains Mono',monospace;font-size:10px;">
          <span style="display:inline-flex;align-items:center;gap:4px;"><span style="width:6px;height:6px;border-radius:1px;background:${INGUB_BAR_COLORS[cat]};display:inline-block;"></span>${escapeHtml(cat)}</span>
          <strong>${pct}%</strong>
        </div>`;
      }).join('');

      marker.bindTooltip(
        `<div style="min-width:140px;padding:2px 0;">
          <div style="font-weight:700;font-size:11px;color:#0F172A;margin-bottom:2px;">${escapeHtml(hub.id)} · ${escapeHtml(hub.name)}</div>
          ${hub.complexName ? `<div style="font-size:10px;color:#475569;margin-bottom:4px;">${escapeHtml(hub.complexName)}</div>` : ''}
          ${compLines}
        </div>`,
        { direction: 'top', offset: [0, useDetailedPins ? -14 : -8] },
      );

      marker.on('click', () => {
        onSelectHubRef.current(hub.id);
      });

      marker.addTo(layer);
    }
  }, [hubs, selectedHubId, currentZoom]);

  return (
    <div className={`relative w-full overflow-hidden rounded-control border border-border bg-subtle ${heightClassName}`}>
      <div ref={containerRef} className="h-full w-full" aria-label={t('Peta Micro-Hub terdekat', 'Nearby Micro-Hub map')} />

      {/* Tombol GPS di kiri atas agar tidak berdesakan dengan pilihan peta dan zoom */}
      {onRequestGps ? (
        <div className="pointer-events-auto absolute left-2.5 top-2.5 z-[400]">
          <button
            type="button"
            aria-pressed={gpsActive}
            onClick={onRequestGps}
            className={`whitespace-nowrap rounded-control border px-2.5 py-1.5 font-mono text-[10px] font-semibold shadow-sm transition-colors ${
              gpsActive
                ? 'border-[#0369A1] bg-[#0369A1] text-white'
                : 'border-border-strong bg-white text-ink-secondary hover:bg-subtle'
            }`}
          >
            {gpsActive ? t('GPS Aktif', 'GPS On') : t('Posisi GPS', 'Use GPS')}
          </button>
        </div>
      ) : null}

      {/* Top-right basemap toggle */}
      <div className="pointer-events-auto absolute right-2.5 top-2.5 z-[400] flex items-center">
        <div
          role="group"
          aria-label={t('Jenis peta', 'Basemap layer')}
          className="flex overflow-hidden rounded-control border border-border-strong bg-white shadow-sm"
        >
          <button
            type="button"
            aria-pressed={basemap === 'street'}
            onClick={() => setBasemap('street')}
            className={`whitespace-nowrap px-2 py-1.5 font-mono text-[10px] font-semibold transition-colors ${
              basemap === 'street'
                ? 'bg-ink-primary text-white'
                : 'bg-white text-ink-secondary hover:bg-subtle'
            }`}
          >
            {t('Peta Jalan', 'Map')}
          </button>
          <button
            type="button"
            aria-pressed={basemap === 'satellite'}
            onClick={() => setBasemap('satellite')}
            className={`whitespace-nowrap border-l border-border-strong px-2 py-1.5 font-mono text-[10px] font-semibold transition-colors ${
              basemap === 'satellite'
                ? 'bg-ink-primary text-white'
                : 'bg-white text-ink-secondary hover:bg-subtle'
            }`}
          >
            {t('Citra Satelit', 'Satellite')}
          </button>
        </div>
      </div>

      {/* Bottom-left minimal legend */}
      <div className="pointer-events-none absolute bottom-2.5 left-2.5 z-[400] flex flex-wrap items-center gap-x-2.5 gap-y-1 rounded-control border border-border-strong bg-white px-2 py-1 text-[10px] text-ink-secondary shadow-sm">
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-[#15803D]" />
          {currentZoom >= 15 ? (gpsActive ? t('GPS', 'GPS') : t('Rumah', 'Home')) : t('Normal', 'Normal')}
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-[2px] bg-ingub-b3" />
          {t('Penuh', 'Full')}
        </span>
        {currentZoom >= 15 ? (
          <span className="inline-flex items-center gap-1">
            <span className="h-0.5 w-3 border-t-2 border-dashed border-[#0369A1]" />
            {t('Rute Jalan', 'Walk Route')}
          </span>
        ) : (
          <span className="text-[9px] text-ink-muted">
            {t('Zoom masuk untuk detail', 'Zoom in for detail')}
          </span>
        )}
      </div>
    </div>
  );
}
