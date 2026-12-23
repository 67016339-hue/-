/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Grid,
  Map as MapIcon,
  Moon,
  Sun,
  Sunset,
  Tag,
  X,
} from 'lucide-react';
import {
  CAMPUS_ZONES,
  ZONE_MAP,
  type LightingPreset,
  type ZoneId,
} from './scene/campusData';
import { CampusScene, type ProjectedLabel } from './scene/CampusScene';

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<CampusScene | null>(null);

  const [activeCamera, setActiveCamera] = useState<ZoneId>('overview');
  const [selectedZone, setSelectedZone] = useState<ZoneId | null>(null);
  const [lighting, setLighting] = useState<LightingPreset>('day');
  const [showLabels, setShowLabels] = useState(true);
  const [wireframe, setWireframe] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [showReference, setShowReference] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [labels, setLabels] = useState<ProjectedLabel[]>([]);

  const isDarkSky = lighting === 'dusk';

  const handleSelectZoneFromScene = useCallback((zoneId: ZoneId | null) => {
    if (!zoneId) return;
    setSelectedZone(zoneId);
    setActiveCamera(zoneId);
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new CampusScene(container, {
      onSelectZone: handleSelectZoneFromScene,
      onLabelsUpdate: (next) => setLabels(next),
      onContextLost: () => setContextLost(true),
    });
    sceneRef.current = scene;

    return () => {
      scene.dispose();
      sceneRef.current = null;
    };
  }, [handleSelectZoneFromScene]);

  // Keyboard shortcut: H to toggle control dock, Escape to close modal/card
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.key === 'h' || e.key === 'H' || e.key === '็') {
        setDockCollapsed((prev) => !prev);
      } else if (e.key === 'Escape') {
        setShowReference(false);
        setSelectedZone(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const goToZone = (zoneId: ZoneId) => {
    setActiveCamera(zoneId);
    const zone = ZONE_MAP.get(zoneId);
    if (zone?.inspectable) {
      setSelectedZone(zoneId);
    } else {
      setSelectedZone(null);
    }
    sceneRef.current?.focusZone(zoneId);
  };

  const changeLighting = (preset: LightingPreset) => {
    setLighting(preset);
    sceneRef.current?.setLighting(preset);
  };

  const toggleWireframe = () => {
    setWireframe((prev) => {
      const next = !prev;
      sceneRef.current?.setWireframe(next);
      return next;
    });
  };

  const inspectedZone = useMemo(
    () => (selectedZone ? ZONE_MAP.get(selectedZone) ?? null : null),
    [selectedZone],
  );

  // Surface styling tokens (solid translucent rgba, NO backdrop-filter over WebGL)
  const panelStyle = isDarkSky
    ? 'bg-[#121a28]/90 text-slate-100 border border-slate-700/80 shadow-lg'
    : 'bg-[#fcfbf8]/92 text-slate-900 border border-slate-300/75 shadow-lg';

  const subtleText = isDarkSky ? 'text-slate-300' : 'text-slate-600';

  return (
    <div className="relative h-screen w-screen overflow-hidden select-none">
      {/* Isolated WebGL Canvas Container */}
      <div
        ref={mountRef}
        className="absolute inset-0 h-full w-full"
        aria-label="มุมมอง 3 มิติ ของโรงเรียนสามพรานวิทยา"
      />

      {/* Fallback message if WebGL context is lost */}
      {contextLost && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#d8e6f0] p-6">
          <div className="max-w-md rounded-xl border border-slate-300 bg-white p-6 text-center shadow-lg">
            <h2 className="text-lg font-semibold text-slate-900">
              ไม่สามารถแสดงผลกราฟิก 3 มิติได้ชั่วคราว
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              กรุณารีเฟรชหน้าเว็บเพื่อโหลดโมเดลโรงเรียนใหม่อีกครั้ง
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 rounded-lg bg-[#a64a32] px-4 py-2 text-sm font-medium text-white hover:bg-[#8f3d28]"
            >
              รีเฟรชหน้าเว็บ
            </button>
          </div>
        </div>
      )}

      {/* Minimal Top-Left Title Header (zero pills, zero side clutter) */}
      <header className="pointer-events-none fixed left-5 top-5 z-20 max-w-[360px]">
        <div className={`rounded-xl px-4 py-3 ${panelStyle}`}>
          <h1 className="text-base font-semibold tracking-tight sm:text-lg">
            โรงเรียนสามพรานวิทยา
          </h1>
          <p className={`mt-0.5 text-xs ${subtleText}`}>
            จำลองผัง 3 มิติ · อาคาร 1 (4 ชั้น เหนือ-ขวา) · อาคาร 2–3 (3 ชั้น)
          </p>
        </div>
      </header>

      {/* Projected 3D Building Labels */}
      {showLabels && !contextLost && (
        <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
          {labels.map((lbl) => {
            if (!lbl.visible) return null;
            const zone = ZONE_MAP.get(lbl.id);
            if (!zone) return null;
            const isSelected = selectedZone === lbl.id;
            return (
              <button
                key={lbl.id}
                type="button"
                onClick={() => goToZone(lbl.id)}
                style={{
                  transform: `translate(-50%, -100%) translate(${lbl.x}px, ${lbl.y}px)`,
                }}
                className={`pointer-events-auto absolute left-0 top-0 flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-medium whitespace-nowrap shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a64a32] ${
                  isSelected
                    ? 'border-[#8f3d28] bg-[#a64a32] text-white'
                    : isDarkSky
                      ? 'border-slate-600/90 bg-[#141d2d]/88 text-slate-100 hover:bg-[#1e2b42]'
                      : 'border-slate-300/85 bg-[#fcfbf8]/92 text-slate-900 hover:bg-white'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="inline-block h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: isSelected ? '#fff' : zone.swatch }}
                />
                <span>{zone.shortLabel}</span>
                {zone.floorsLabel && lbl.id.startsWith('building') && (
                  <span
                    className={`tabular-nums ${
                      isSelected ? 'text-white/90' : subtleText
                    }`}
                  >
                    {zone.floorsLabel}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Compact Inspected Building Detail Strip (positioned above bottom dock) */}
      {inspectedZone && !dockCollapsed && (
        <aside
          aria-live="polite"
          className={`fixed bottom-[126px] left-1/2 z-20 w-[min(560px,92vw)] -translate-x-1/2 rounded-xl px-4 py-3 sm:bottom-[104px] ${panelStyle}`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                <h2 className="text-sm font-semibold">{inspectedZone.name}</h2>
                <span className={`text-xs ${subtleText}`}>
                  {inspectedZone.subtitle}
                  {inspectedZone.floorsLabel ? ` · ${inspectedZone.floorsLabel}` : ''}
                  {inspectedZone.footprintLabel ? ` · ${inspectedZone.footprintLabel}` : ''}
                </span>
              </div>
              <p className={`mt-1 text-xs leading-relaxed ${subtleText}`}>
                {inspectedZone.description}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedZone(null)}
              aria-label="ปิดรายละเอียด"
              className={`shrink-0 rounded-lg p-1.5 transition-colors hover:bg-black/10 ${subtleText}`}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </aside>
      )}

      {/* Unified Collapsible Bottom Control Dock */}
      <div
        className={`fixed bottom-4 left-1/2 z-30 flex w-[min(960px,95vw)] -translate-x-1/2 flex-col items-center transition-transform duration-200 ease-out ${
          dockCollapsed ? 'translate-y-[calc(100%-28px)]' : 'translate-y-0'
        }`}
      >
        {/* Collapse / Expand Toggle Handle */}
        <button
          type="button"
          onClick={() => setDockCollapsed((prev) => !prev)}
          aria-expanded={!dockCollapsed}
          className={`mb-1 flex items-center gap-1 rounded-t-lg border-b-0 px-3 py-1 text-[11px] font-medium whitespace-nowrap transition-colors ${panelStyle}`}
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="h-3.5 w-3.5" />
              <span>แสดงแผงควบคุม</span>
            </>
          ) : (
            <>
              <ChevronDown className="h-3.5 w-3.5" />
              <span>ซ่อนแผงควบคุม</span>
            </>
          )}
        </button>

        {/* Dock Content */}
        <nav
          aria-label="ควบคุมมุมมองและแสง"
          className={`w-full rounded-xl p-2 ${panelStyle}`}
        >
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            {/* Camera Viewpoints */}
            <div className="dock-scroll flex items-center gap-1 overflow-x-auto pb-0.5 sm:pb-0">
              {CAMPUS_ZONES.map((zone) => {
                const active = activeCamera === zone.id;
                return (
                  <button
                    key={zone.id}
                    type="button"
                    onClick={() => goToZone(zone.id)}
                    className={`shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a64a32] ${
                      active
                        ? 'bg-[#a64a32] text-white'
                        : isDarkSky
                          ? 'text-slate-200 hover:bg-slate-800'
                          : 'text-slate-700 hover:bg-slate-200/75'
                    }`}
                  >
                    {zone.shortLabel}
                  </button>
                );
              })}
            </div>

            {/* Divider on desktop */}
            <div
              aria-hidden="true"
              className={`hidden h-5 w-px shrink-0 sm:block ${
                isDarkSky ? 'bg-slate-700' : 'bg-slate-300'
              }`}
            />

            {/* Lighting & Display Controls */}
            <div className="flex shrink-0 items-center justify-between gap-1 sm:justify-end">
              <div
                className={`flex items-center rounded-lg p-0.5 ${
                  isDarkSky ? 'bg-slate-800/80' : 'bg-slate-200/65'
                }`}
              >
                <button
                  type="button"
                  onClick={() => changeLighting('day')}
                  aria-label="แสงกลางวัน"
                  title="กลางวัน"
                  className={`flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                    lighting === 'day'
                      ? isDarkSky
                        ? 'bg-slate-600 text-white'
                        : 'bg-white text-slate-900 shadow-xs'
                      : subtleText
                  }`}
                >
                  <Sun className="h-3.5 w-3.5" />
                  <span className="hidden md:inline">กลางวัน</span>
                </button>
                <button
                  type="button"
                  onClick={() => changeLighting('golden')}
                  aria-label="แสงเย็น"
                  title="แสงเย็น"
                  className={`flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                    lighting === 'golden'
                      ? isDarkSky
                        ? 'bg-slate-600 text-white'
                        : 'bg-white text-slate-900 shadow-xs'
                      : subtleText
                  }`}
                >
                  <Sunset className="h-3.5 w-3.5" />
                  <span className="hidden md:inline">แสงเย็น</span>
                </button>
                <button
                  type="button"
                  onClick={() => changeLighting('dusk')}
                  aria-label="แสงพลบค่ำ"
                  title="พลบค่ำ"
                  className={`flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                    lighting === 'dusk'
                      ? 'bg-slate-600 text-white'
                      : subtleText
                  }`}
                >
                  <Moon className="h-3.5 w-3.5" />
                  <span className="hidden md:inline">พลบค่ำ</span>
                </button>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setShowLabels((prev) => !prev)}
                  aria-pressed={showLabels}
                  title="เปิด/ปิดป้ายชื่ออาคาร"
                  className={`flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                    showLabels
                      ? isDarkSky
                        ? 'bg-slate-700 text-white'
                        : 'bg-slate-800 text-white'
                      : isDarkSky
                        ? 'text-slate-300 hover:bg-slate-800'
                        : 'text-slate-700 hover:bg-slate-200/75'
                  }`}
                >
                  <Tag className="h-3.5 w-3.5" />
                  <span className="hidden lg:inline">ป้ายชื่อ</span>
                </button>

                <button
                  type="button"
                  onClick={toggleWireframe}
                  aria-pressed={wireframe}
                  title="โหมดเส้นโครง"
                  className={`flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                    wireframe
                      ? 'bg-[#a64a32] text-white'
                      : isDarkSky
                        ? 'text-slate-300 hover:bg-slate-800'
                        : 'text-slate-700 hover:bg-slate-200/75'
                  }`}
                >
                  <Grid className="h-3.5 w-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => setShowReference(true)}
                  title="เทียบกับภาพแผนที่อ้างอิง"
                  className={`flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                    isDarkSky
                      ? 'text-slate-200 hover:bg-slate-800'
                      : 'text-slate-700 hover:bg-slate-200/75'
                  }`}
                >
                  <MapIcon className="h-3.5 w-3.5" />
                  <span className="hidden md:inline">เทียบแผนที่</span>
                </button>
              </div>
            </div>
          </div>
        </nav>
      </div>

      {/* Reference Comparison Modal (opens only when user clicks เทียบแผนที่) */}
      {showReference && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4"
          onClick={() => setShowReference(false)}
          role="dialog"
          aria-modal="true"
          aria-label="ภาพแผนที่อ้างอิงโรงเรียนสามพรานวิทยา"
        >
          <div
            className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-[#fcfbf8] p-5 text-slate-900 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-3">
              <div>
                <h2 className="text-base font-semibold">ภาพอ้างอิงผังโรงเรียนสามพรานวิทยา</h2>
                <p className="text-xs text-slate-600">
                  เปรียบเทียบตำแหน่งอาคาร 1 (4 ชั้น), อาคาร 2 (3 ชั้น), อาคาร 3 (3 ชั้น), โดมสีส้มอิฐ และสนามฟุตบอล
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowReference(false)}
                aria-label="ปิดหน้าต่าง"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200/70 hover:text-slate-900"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <figure className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                <img
                  src="/assets/aistudio/3178_e9ac25ce.png"
                  alt="แผนที่ดาวเทียมโรงเรียนสามพรานวิทยา"
                  referrerPolicy="no-referrer"
                  className="aspect-[9/16] max-h-[58vh] w-full object-cover"
                />
                <figcaption className="px-3 py-2 text-xs text-slate-600">
                  ภาพแผนที่ดาวเทียมต้นฉบับ
                </figcaption>
              </figure>
              <figure className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                <img
                  src="/assets/aistudio/3180_1d6c3446.png"
                  alt="ผังมุมบนโรงเรียนสามพรานวิทยา"
                  referrerPolicy="no-referrer"
                  className="aspect-[9/16] max-h-[58vh] w-full object-cover"
                />
                <figcaption className="px-3 py-2 text-xs text-slate-600">
                  ภาพผังมุมบนสำหรับอ้างอิงสัดส่วน
                </figcaption>
              </figure>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
