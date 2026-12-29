'use client';

import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  ALL_KELAPA_GADING_HUBS,
  KALI_BETIK_LINE,
  KELAPA_NIAS_POLYGON,
  type LatLng,
} from '@/lib/geo';
import { useLanguage } from '@/lib/i18n';
import { escapeHtml } from '@/lib/utils';

interface RegisterMapPickerProps {
  value: LatLng;
  onChange: (next: LatLng) => void;
}

export default function RegisterMapPicker({ value, onChange }: RegisterMapPickerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.CircleMarker | null>(null);
  const demoLayerRef = useRef<L.LayerGroup | null>(null);
  const onChangeRef = useRef(onChange);
  const [showDemoBoundary, setShowDemoBoundary] = useState(false);
  const { t } = useLanguage();

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [value.lat, value.lng],
      zoom: 15,
      zoomControl: true,
      attributionControl: false,
    });

    L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
      { maxZoom: 19 },
    ).addTo(map);

    // Tampilkan 114 titik Micro-Hub di 11 komplek perumahan Kelapa Gading sebagai penanda halus
    for (const hub of ALL_KELAPA_GADING_HUBS) {
      L.circleMarker([hub.lat, hub.lng], {
        radius: 4,
        color: '#0F172A',
        weight: 1,
        fillColor: '#FFFFFF',
        fillOpacity: 0.95,
      })
        .bindTooltip(`${escapeHtml(hub.id)} · ${escapeHtml(hub.complexName)}`, { direction: 'top' })
        .addTo(map);
    }

    demoLayerRef.current = L.layerGroup().addTo(map);

    const pin = L.circleMarker([value.lat, value.lng], {
      radius: 9,
      color: '#FFFFFF',
      weight: 3,
      fillColor: '#15803D',
      fillOpacity: 1,
    }).addTo(map);

    setTimeout(() => map.invalidateSize(), 150);

    map.on('click', (e: L.LeafletMouseEvent) => {
      const next = {
        lat: Number(e.latlng.lat.toFixed(6)),
        lng: Number(e.latlng.lng.toFixed(6)),
      };
      pin.setLatLng([next.lat, next.lng]);
      onChangeRef.current(next);
    });

    mapRef.current = map;
    markerRef.current = pin;

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
      demoLayerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const layer = demoLayerRef.current;
    if (!layer) return;
    layer.clearLayers();
    if (!showDemoBoundary) return;

    L.polygon(
      KELAPA_NIAS_POLYGON.map((p) => [p.lat, p.lng] as [number, number]),
      {
        color: '#0369A1',
        weight: 2,
        fillColor: '#0369A1',
        fillOpacity: 0.08,
      },
    ).addTo(layer);

    L.polyline(
      KALI_BETIK_LINE.map((p) => [p.lat, p.lng] as [number, number]),
      {
        color: '#0369A1',
        weight: 4,
        dashArray: '6 5',
      },
    ).addTo(layer);
  }, [showDemoBoundary]);

  useEffect(() => {
    if (markerRef.current) {
      markerRef.current.setLatLng([value.lat, value.lng]);
    }
  }, [value.lat, value.lng]);

  return (
    <div className="relative h-60 w-full overflow-hidden rounded-control border border-border bg-subtle">
      <div
        ref={containerRef}
        className="h-full w-full"
        aria-label={t(
          'Peta pemilih lokasi rumah di sekitar komplek Anda',
          'Home location picker map around your complex',
        )}
      />
      <button
        type="button"
        aria-pressed={showDemoBoundary}
        onClick={() => setShowDemoBoundary((prev) => !prev)}
        className={`absolute right-2 top-2 z-[400] whitespace-nowrap rounded-control border px-2 py-1 font-mono text-[10px] font-semibold shadow-sm transition-colors ${
          showDemoBoundary
            ? 'border-[#0369A1] bg-[#0369A1] text-white'
            : 'border-border-strong bg-white text-ink-secondary hover:bg-subtle'
        }`}
      >
        {showDemoBoundary ? t('Batas Demo: ON', 'Demo Lines: ON') : t('Batas Demo RW 017', 'RW 017 Demo Lines')}
      </button>
    </div>
  );
}
