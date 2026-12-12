import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ManagedLabelInput, resolveLabelLayout } from '../core/GlobalLabelManager';
import { useSimulationStore } from '../core/SimulationState';

/**
 * SimulationEngine2D
 * Dynamic interactive SVG 2D engine synchronized with SimulationState and SimulationEngine3D.
 * Renders cross-sections, animated flow paths, day/night terminator, seismic waves, wind circulation,
 * water cycle, basin profiles, tidal ellipses, ocean current maps, soil horizons, Vietnam disaster profiles,
 * and socio-economic network maps — all governed by GlobalLabelManager for zero label collisions.
 */
export const SimulationEngine2D: React.FC = () => {
  const state = useSimulationStore();
  const [animTick, setAnimTick] = useState(0);
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const [containerWidth, setContainerWidth] = useState(640);

  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;
    let rafId = 0;
    const ro = new ResizeObserver((entries) => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const w = Math.round(entries[0]?.contentRect?.width ?? el.clientWidth);
        if (w > 0) setContainerWidth((prev) => (Math.abs(prev - w) >= 12 ? w : prev));
      });
    });
    ro.observe(el);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!state.isPlaying || state.reducedMotion || !state.effectsEnabled) return;
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setAnimTick((prev) => (prev + dt * state.speed * 40) % 1000);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [state.isPlaying, state.speed, state.reducedMotion, state.effectsEnabled]);

  const W = 640;
  const H = 390;

  const selectObj = (id: string) => state.setParam('selectedObjectId', id);
  const isSel = (id: string) => state.selectedObjectId === id;

  // Derived solar declination for Earth Motion
  const declination = 23.45 * Math.sin(((2 * Math.PI) / 365) * (state.dayOfYear - 80));

  // Build collision-free labels via GlobalLabelManager for the current simulation
  const rawLabels: ManagedLabelInput[] = useMemo(() => {
    const id = state.activeSimId;
    if (id === 'earth-motion') {
      return [
        { id: 'axis', text: 'Trục nghiêng 23°27′', anchorX: 330, anchorY: 66, group: 'core', priority: 10, isSelected: isSel('axis') },
        { id: 'equator', text: 'Xích đạo 0°', anchorX: 430, anchorY: 205, group: 'core', priority: 9, isSelected: isSel('equator') },
        { id: 'tropics', text: 'Chí tuyến Bắc 23°27′B', anchorX: 425, anchorY: 148, group: 'core', priority: 8, isSelected: isSel('tropics') },
        { id: 'terminator', text: 'Đường phân chia sáng – tối', anchorX: 295, anchorY: 315, group: 'core', priority: 9, isSelected: isSel('terminator') },
      ];
    }
    if (id === 'earth-interior') {
      return [
        { id: 'crust', text: 'Vỏ Trái Đất (5–70 km)', anchorX: 320, anchorY: 54, group: 'core', priority: 10, isSelected: isSel('crust') },
        { id: 'mantle', text: 'Lớp Manti (đến 2 900 km)', anchorX: 455, anchorY: 138, group: 'core', priority: 9, isSelected: isSel('mantle') },
        { id: 'outer-core', text: 'Nhân ngoài (Lỏng)', anchorX: 405, anchorY: 222, group: 'core', priority: 9, isSelected: isSel('outer-core') },
        { id: 'inner-core', text: 'Nhân trong (Rắn)', anchorX: 320, anchorY: 215, group: 'core', priority: 10, isSelected: isSel('inner-core') },
      ];
    }
    if (id === 'plate-tectonics') {
      return [
        { id: 'ocean-plate', text: 'Mảng đại dương', anchorX: 155, anchorY: 165, group: 'core', priority: 10, isSelected: isSel('ocean-plate') },
        { id: 'cont-plate', text: 'Mảng lục địa', anchorX: 475, anchorY: 150, group: 'core', priority: 10, isSelected: isSel('cont-plate') },
        { id: 'magma-plume', text: 'Dòng đối lưu Manti & Magma', anchorX: 320, anchorY: 310, group: 'core', priority: 9, isSelected: isSel('magma-plume') },
      ];
    }
    if (id === 'volcano') {
      return [
        { id: 'crater', text: 'Miệng núi lửa & Tro bụi', anchorX: 320, anchorY: 90, group: 'core', priority: 10, isSelected: isSel('crater') },
        { id: 'conduit', text: 'Ống dẫn magma', anchorX: 320, anchorY: 205, group: 'core', priority: 9, isSelected: isSel('conduit') },
        { id: 'magma-chamber', text: 'Buồng magma', anchorX: 320, anchorY: 320, group: 'core', priority: 10, isSelected: isSel('magma-chamber') },
      ];
    }
    if (id === 'earthquake') {
      const hypoY = 175 + (state.altitude / 3500) * 155;
      return [
        { id: 'epicenter', text: 'Tâm chấn (Mặt đất)', anchorX: 320, anchorY: 118, group: 'core', priority: 10, isSelected: isSel('epicenter') },
        { id: 'hypocenter', text: 'Chấn tiêu (Đứt gãy)', anchorX: 320, anchorY: hypoY, group: 'core', priority: 10, isSelected: isSel('hypocenter') },
        { id: 'seismic-waves', text: 'Sóng P (nhanh) & Sóng S', anchorX: 460, anchorY: hypoY - 25, group: 'core', priority: 8, isSelected: isSel('seismic-waves') },
      ];
    }
    if (id === 'water-cycle') {
      return [
        { id: 'evaporation', text: 'Bốc hơi đại dương', anchorX: 145, anchorY: 260, group: 'core', priority: 10, isSelected: isSel('evaporation') },
        { id: 'condensation', text: 'Ngưng tụ & Mưa', anchorX: 430, anchorY: 90, group: 'core', priority: 10, isSelected: isSel('condensation') },
        { id: 'groundwater', text: 'Dòng chảy mặt & Nước ngầm', anchorX: 465, anchorY: 295, group: 'core', priority: 9, isSelected: isSel('groundwater') },
      ];
    }
    if (id === 'river-basin') {
      return [
        { id: 'upper-course', text: 'Thượng lưu (Xói mòn sâu)', anchorX: 135, anchorY: 110, group: 'core', priority: 10, isSelected: isSel('upper-course') },
        { id: 'middle-course', text: 'Trung lưu (Vận chuyển)', anchorX: 325, anchorY: 215, group: 'core', priority: 9, isSelected: isSel('middle-course') },
        { id: 'delta', text: 'Hạ lưu (Bồi tụ châu thổ)', anchorX: 515, anchorY: 295, group: 'core', priority: 10, isSelected: isSel('delta') },
      ];
    }
    if (id === 'tides-waves') {
      return [
        { id: 'tidal-bulge', text: 'Khối nước triều lí tưởng hóa', anchorX: 250, anchorY: 150, group: 'core', priority: 10, isSelected: isSel('tidal-bulge') },
        { id: 'moon', text: 'Mặt Trăng', anchorX: 250 + Math.cos((state.lunarPhase * Math.PI) / 180) * 125, anchorY: 195 + Math.sin((state.lunarPhase * Math.PI) / 180) * 110, group: 'core', priority: 10, isSelected: isSel('moon') },
      ];
    }
    if (id === 'ocean-currents') {
      return [
        { id: 'gulf-stream', text: 'Dòng nóng Gơn-xtrim', anchorX: 235, anchorY: 135, group: 'core', priority: 10, isSelected: isSel('gulf-stream') },
        { id: 'kuroshio', text: 'Cư-rô-si-ô & Ô-i-a-si-ô', anchorX: 525, anchorY: 140, group: 'core', priority: 10, isSelected: isSel('kuroshio') },
        { id: 'peru-current', text: 'Dòng lạnh Pê-ru', anchorX: 165, anchorY: 265, group: 'core', priority: 9, isSelected: isSel('peru-current') },
      ];
    }
    if (id === 'soil-biosphere') {
      return [
        { id: 'horizon-a', text: 'Tầng thảm mục (O) & Mùn (A)', anchorX: 190, anchorY: 140, group: 'core', priority: 10, isSelected: isSel('horizon-a') },
        { id: 'horizon-b', text: 'Tầng tích tụ (B)', anchorX: 190, anchorY: 225, group: 'core', priority: 9, isSelected: isSel('horizon-b') },
        { id: 'horizon-cr', text: 'Đá mẹ (C) & Đá gốc (R)', anchorX: 190, anchorY: 320, group: 'core', priority: 9, isSelected: isSel('horizon-cr') },
      ];
    }
    if (id === 'vietnam-disasters') {
      return [
        { id: 'mountain-zone', text: 'Đồi núi đầu nguồn', anchorX: 115, anchorY: 160, group: 'core', priority: 10, isSelected: isSel('mountain-zone') },
        { id: 'urban-zone', text: 'Đô thị & Đê điều', anchorX: 295, anchorY: 225, group: 'core', priority: 10, isSelected: isSel('urban-zone') },
        { id: 'coast-zone', text: state.mitigationOn ? 'Rừng ngập mặn & Bờ biển' : 'Bờ biển xung yếu', anchorX: 495, anchorY: 255, group: 'core', priority: 10, isSelected: isSel('coast-zone') },
      ];
    }
    if (id === 'socio-economic') {
      return [
        { id: 'metro-core', text: 'Trung tâm Đô thị – Dịch vụ', anchorX: 165, anchorY: 110, group: 'core', priority: 10, isSelected: isSel('metro-core') },
        { id: 'industrial-port', text: 'Khu Công nghiệp – Cảng biển', anchorX: 430, anchorY: 278, group: 'core', priority: 10, isSelected: isSel('industrial-port') },
        { id: 'agri-belt', text: 'Vành đai Nông nghiệp', anchorX: 150, anchorY: 292, group: 'core', priority: 10, isSelected: isSel('agri-belt') },
        { id: 'transport-hub', text: 'Cầu vòm & Đường bộ', anchorX: 300, anchorY: 202, group: 'core', priority: 9, isSelected: isSel('transport-hub') },
        { id: 'cargo-ship', text: 'Tàu hàng Container', anchorX: 558, anchorY: 240, group: 'core', priority: 9, isSelected: isSel('cargo-ship') },
      ];
    }
    if (id === 'world-regions-11') {
      return [
        { id: 'region-terrain', text: 'Cảnh quan tự nhiên', anchorX: 145, anchorY: 190, group: 'core', priority: 10, isSelected: isSel('region-terrain') },
        { id: 'region-hub', text: 'Đô thị – Công nghiệp', anchorX: 350, anchorY: 160, group: 'core', priority: 10, isSelected: isSel('region-hub') },
        { id: 'region-trade', text: 'Cảng biển & Giao thương', anchorX: 535, anchorY: 240, group: 'core', priority: 10, isSelected: isSel('region-trade') },
      ];
    }
    if (id === 'vietnam-regions-12') {
      return [
        { id: 'vn-landscape', text: 'Địa hình đặc trưng vùng', anchorX: 150, anchorY: 175, group: 'core', priority: 10, isSelected: isSel('vn-landscape') },
        { id: 'vn-economy', text: 'Ngành kinh tế mũi nhọn', anchorX: 345, anchorY: 195, group: 'core', priority: 10, isSelected: isSel('vn-economy') },
        { id: 'vn-sustain', text: state.vietnamRegionPreset === 'duyen-hai' ? 'Hoàng Sa – Trường Sa' : 'Sinh thái bền vững', anchorX: 525, anchorY: 225, group: 'core', priority: 10, isSelected: isSel('vn-sustain') },
      ];
    }
    return [
      { id: 'foehn-ridge', text: 'Sườn đón gió ẩm & Sườn khuất gió', anchorX: 320, anchorY: 135, group: 'core', priority: 10, isSelected: isSel('foehn-ridge') },
      { id: 'pressure-belt', text: 'Dòng khí quyển di chuyển', anchorX: 145, anchorY: 220, group: 'core', priority: 9, isSelected: isSel('pressure-belt') },
    ];
  }, [state.activeSimId, state.selectedObjectId, state.altitude, state.lunarPhase, state.mitigationOn, state.vietnamRegionPreset]);

  const adaptiveLabelScale = useMemo(() => {
    const widthBoost = containerWidth < 420 ? 1.08 : 1;
    return Number((state.labelScale * widthBoost).toFixed(2));
  }, [state.labelScale, containerWidth]);

  const placedLabels = useMemo(
    () => resolveLabelLayout(rawLabels, { width: W, height: H, padding: 14 }, { scale: adaptiveLabelScale }),
    [rawLabels, adaptiveLabelScale]
  );

  // Foehn calculation for atmosphere-wind 2D readout
  const peakHeightM = Math.max(400, state.altitude);
  const summitTemp = Number((state.temperature - (peakHeightM / 100) * 0.6).toFixed(1));
  const leewardTemp = Number((summitTemp + (peakHeightM / 100) * 1.0).toFixed(1));

  const isDarkSpaceBg = ['earth-motion', 'earth-interior', 'tides-waves', 'ocean-currents'].includes(state.activeSimId);

  return (
    <div
      ref={wrapperRef}
      className="relative h-full min-h-[240px] w-full min-w-0 overflow-hidden rounded-xl border border-[#DCE5F0] bg-white"
    >
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="xMidYMid meet"
        className="h-full min-h-[240px] w-full select-none"
        role="img"
        aria-label={`Sơ đồ mô phỏng 2D: ${state.activeSimId}`}
      >
        <defs>
          <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#E0F2FE" />
            <stop offset="100%" stopColor="#F8FAFC" />
          </linearGradient>
          <linearGradient id="spaceGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#091628" />
            <stop offset="100%" stopColor="#102A43" />
          </linearGradient>
          <marker id="arrowBlue" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
            <path d="M0,0 L0,6 L7,3 z" fill="#0284C7" />
          </marker>
          <marker id="arrowRed" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
            <path d="M0,0 L0,6 L7,3 z" fill="#DC2626" />
          </marker>
        </defs>

        {/* Background */}
        <rect
          width={W}
          height={H}
          fill={isDarkSpaceBg ? 'url(#spaceGrad)' : 'url(#skyGrad)'}
        />

        {/* Optional subtle reference coordinate grid */}
        {state.showReferenceLines && (
          <g
            stroke={isDarkSpaceBg ? 'rgba(148, 163, 184, 0.14)' : 'rgba(11, 57, 84, 0.08)'}
            strokeWidth={1}
            strokeDasharray="4 6"
            pointerEvents="none"
          >
            {[128, 256, 384, 512].map((x) => (
              <line key={`rx-${x}`} x1={x} y1={0} x2={x} y2={H} />
            ))}
            {[98, 195, 292].map((y) => (
              <line key={`ry-${y}`} x1={0} y1={y} x2={W} y2={y} />
            ))}
          </g>
        )}

        {/* 1. EARTH MOTION 2D */}
        {state.activeSimId === 'earth-motion' && (
          <g>
            {/* Sun rays from left */}
            <circle cx={68} cy={195} r={42} fill="#FDB813" />
            {[95, 145, 195, 245, 295].map((y) => (
              <line
                key={y}
                x1={120}
                y1={y}
                x2={235}
                y2={y}
                stroke="#FACC15"
                strokeWidth={2}
                strokeDasharray="6 6"
                strokeDashoffset={-animTick * 0.6}
              />
            ))}
            {/* Earth circle rotated by axial tilt according to season */}
            <g transform={`translate(350, 195)`}>
              <circle
                r={108}
                fill="#0D6B9E"
                stroke="#7DD3FC"
                strokeWidth={2}
                className="cursor-pointer"
                onClick={() => selectObj('terminator')}
              />
              {/* Night hemisphere shading */}
              <path d="M 0,-108 A 108,108 0 0,1 0,108 Z" fill="rgba(7, 18, 36, 0.72)" />
              {/* Tilted grid group */}
              <g transform={`rotate(${(declination / 23.45) * 23.45})`}>
                <line
                  x1={0}
                  y1={-135}
                  x2={0}
                  y2={135}
                  stroke={isSel('axis') ? '#FACC15' : '#E0F2FE'}
                  strokeWidth={isSel('axis') ? 4 : 2.5}
                  className="cursor-pointer"
                  onClick={() => selectObj('axis')}
                />
                <line
                  x1={-108}
                  y1={0}
                  x2={108}
                  y2={0}
                  stroke={isSel('equator') ? '#FACC15' : '#22D3EE'}
                  strokeWidth={2.5}
                  className="cursor-pointer"
                  onClick={() => selectObj('equator')}
                />
                {/* Tropics */}
                <line
                  x1={-99}
                  y1={-43}
                  x2={99}
                  y2={-43}
                  stroke="#FACC15"
                  strokeWidth={1.6}
                  strokeDasharray="5 4"
                  className="cursor-pointer"
                  onClick={() => selectObj('tropics')}
                />
                <line
                  x1={-99}
                  y1={43}
                  x2={99}
                  y2={43}
                  stroke="#FACC15"
                  strokeWidth={1.6}
                  strokeDasharray="5 4"
                  className="cursor-pointer"
                  onClick={() => selectObj('tropics')}
                />
                {/* Selected latitude marker */}
                <circle cx={-30} cy={-(state.latitude / 90) * 100} r={6} fill="#EF4444" stroke="#FFF" strokeWidth={2} />
              </g>
              {/* Vertical terminator */}
              <line
                x1={0}
                y1={-115}
                x2={0}
                y2={115}
                stroke="#F8FAFC"
                strokeWidth={2}
                strokeDasharray="4 4"
              />
            </g>
            <text x={24} y={366} fill="#BAE6FD" fontSize={15} fontWeight={500}>
              Mặt Trời chiếu thẳng góc tại vĩ độ: {Math.abs(declination).toFixed(1)}°{declination >= 0 ? 'B' : 'N'}
            </text>
          </g>
        )}

        {/* 2. EARTH INTERIOR 2D */}
        {state.activeSimId === 'earth-interior' && (
          <g transform="translate(320, 200)">
            <circle
              r={154}
              fill="#2E8B57"
              stroke={isSel('crust') ? '#FACC15' : '#A7F3D0'}
              strokeWidth={isSel('crust') ? 5 : 2}
              className="cursor-pointer"
              onClick={() => selectObj('crust')}
            />
            <circle
              r={142}
              fill="#D9480F"
              stroke={isSel('mantle') ? '#FACC15' : '#FDBA74'}
              strokeWidth={isSel('mantle') ? 5 : 1.5}
              className="cursor-pointer"
              onClick={() => selectObj('mantle')}
            />
            <circle
              r={82}
              fill="#F59E0B"
              stroke={isSel('outer-core') ? '#FFF' : '#FDE68A'}
              strokeWidth={isSel('outer-core') ? 5 : 1.5}
              className="cursor-pointer"
              onClick={() => selectObj('outer-core')}
            />
            <circle
              r={40}
              fill="#FEF08A"
              stroke={isSel('inner-core') ? '#0284C7' : '#FFF'}
              strokeWidth={isSel('inner-core') ? 4 : 1.5}
              className="cursor-pointer"
              onClick={() => selectObj('inner-core')}
            />
            {/* Depth scale */}
            <line x1={0} y1={0} x2={0} y2={154} stroke="#0F172A" strokeWidth={1.5} strokeDasharray="3 3" />
            <text x={8} y={150} fill="#F8FAFC" fontSize={14} fontWeight={600}>
              6 371 km (Tâm → Bề mặt)
            </text>
          </g>
        )}

        {/* 3. PLATE TECTONICS 2D */}
        {state.activeSimId === 'plate-tectonics' && (
          <g>
            {/* Asthenosphere */}
            <rect
              x={20}
              y={245}
              width={600}
              height={125}
              rx={8}
              fill="#C2410C"
              className="cursor-pointer"
              onClick={() => selectObj('magma-plume')}
            />
            {/* Animated convection loops */}
            <ellipse
              cx={190}
              cy={308}
              rx={95}
              ry={34}
              fill="none"
              stroke="#FED7AA"
              strokeWidth={2.5}
              strokeDasharray="10 8"
              strokeDashoffset={state.tectonicType === 'divergent' ? animTick : -animTick}
            />
            <ellipse
              cx={450}
              cy={308}
              rx={95}
              ry={34}
              fill="none"
              stroke="#FED7AA"
              strokeWidth={2.5}
              strokeDasharray="10 8"
              strokeDashoffset={state.tectonicType === 'divergent' ? -animTick : animTick}
            />
            {state.tectonicType === 'convergent' && (
              <>
                <rect x={20} y={160} width={270} height={35} fill="#0284C7" opacity={0.75} />
                <polygon
                  points="20,195 295,195 365,285 320,285 260,225 20,225"
                  fill="#334155"
                  stroke={isSel('ocean-plate') ? '#FACC15' : '#94A3B8'}
                  strokeWidth={2}
                  className="cursor-pointer"
                  onClick={() => selectObj('ocean-plate')}
                />
                <polygon
                  points="295,195 360,120 420,160 620,160 620,245 330,245"
                  fill="#8D6E63"
                  stroke={isSel('cont-plate') ? '#FACC15' : '#5D4037'}
                  strokeWidth={2}
                  className="cursor-pointer"
                  onClick={() => selectObj('cont-plate')}
                />
                <path d="M 355 245 Q 375 185 362 124" stroke="#F97316" strokeWidth={8} fill="none" />
                <line x1={120} y1={145} x2={220} y2={145} stroke="#0284C7" strokeWidth={3} markerEnd="url(#arrowBlue)" />
                <line x1={520} y1={145} x2={420} y2={145} stroke="#DC2626" strokeWidth={3} markerEnd="url(#arrowRed)" />
              </>
            )}
            {state.tectonicType === 'divergent' && (
              <>
                <rect x={20} y={155} width={600} height={42} fill="#0284C7" opacity={0.68} />
                <rect x={20} y={197} width={260} height={48} fill="#334155" onClick={() => selectObj('ocean-plate')} className="cursor-pointer" />
                <rect x={360} y={197} width={260} height={48} fill="#334155" onClick={() => selectObj('cont-plate')} className="cursor-pointer" />
                <polygon points="280,245 320,175 360,245" fill="#F97316" />
                <line x1={230} y1={140} x2={130} y2={140} stroke="#0284C7" strokeWidth={3} markerEnd="url(#arrowBlue)" />
                <line x1={410} y1={140} x2={510} y2={140} stroke="#0284C7" strokeWidth={3} markerEnd="url(#arrowBlue)" />
              </>
            )}
            {state.tectonicType === 'transform' && (
              <>
                <rect x={40} y={120} width={268} height={120} rx={6} fill="#64748B" onClick={() => selectObj('ocean-plate')} className="cursor-pointer" />
                <rect x={332} y={120} width={268} height={120} rx={6} fill="#8D6E63" onClick={() => selectObj('cont-plate')} className="cursor-pointer" />
                <line x1={320} y1={105} x2={320} y2={250} stroke="#EF4444" strokeWidth={4} strokeDasharray="8 6" />
                <line x1={260} y1={215} x2={260} y2={145} stroke="#0284C7" strokeWidth={3} markerEnd="url(#arrowBlue)" />
                <line x1={380} y1={145} x2={380} y2={215} stroke="#DC2626" strokeWidth={3} markerEnd="url(#arrowRed)" />
              </>
            )}
          </g>
        )}

        {/* 4. VOLCANO 2D */}
        {state.activeSimId === 'volcano' && (
          <g>
            <rect x={0} y={295} width={W} height={95} fill="#5C4738" />
            <polygon
              points="110,295 280,105 360,105 530,295"
              fill="#4B3B30"
              stroke="#292524"
              strokeWidth={2}
              className="cursor-pointer"
              onClick={() => selectObj('crater')}
            />
            <ellipse
              cx={320}
              cy={335}
              rx={105}
              ry={36}
              fill="#EA580C"
              stroke="#FDE047"
              strokeWidth={2.5}
              className="cursor-pointer"
              onClick={() => selectObj('magma-chamber')}
            />
            <rect
              x={304}
              y={104}
              width={32}
              height={215}
              fill="#F97316"
              className="cursor-pointer"
              onClick={() => selectObj('conduit')}
            />
            {/* Lava flows down slopes */}
            <path d="M 304 108 Q 250 175 190 250" stroke="#EF4444" strokeWidth={7} fill="none" strokeLinecap="round" />
            <path d="M 336 108 Q 395 170 455 248" stroke="#EF4444" strokeWidth={7} fill="none" strokeLinecap="round" />
            {/* Ash cloud */}
            <circle cx={320} cy={62 - ((animTick * 0.2) % 18)} r={28} fill="#64748B" opacity={0.75} />
            <circle cx={292} cy={74 - ((animTick * 0.2) % 14)} r={22} fill="#94A3B8" opacity={0.7} />
            <circle cx={352} cy={72 - ((animTick * 0.2) % 16)} r={24} fill="#94A3B8" opacity={0.7} />
          </g>
        )}

        {/* 5. EARTHQUAKE 2D */}
        {state.activeSimId === 'earthquake' && (
          <g>
            <rect x={0} y={135} width={W} height={255} fill="#8C735B" />
            <rect x={0} y={120} width={W} height={18} fill="#4D7C0F" />
            {/* Fault line */}
            <line x1={270} y1={120} x2={370} y2={380} stroke="#451A03" strokeWidth={4} strokeDasharray="8 5" />
            {(() => {
              const hypoY = 175 + (state.altitude / 3500) * 155;
              const pR = 25 + ((animTick * 1.4) % 165);
              const sR = 15 + ((animTick * 0.85) % 130);
              return (
                <>
                  <circle cx={320} cy={hypoY} r={pR} fill="none" stroke="#0284C7" strokeWidth={3} opacity={0.85} onClick={() => selectObj('seismic-waves')} />
                  <circle cx={320} cy={hypoY} r={sR} fill="none" stroke="#EA580C" strokeWidth={3} strokeDasharray="6 4" onClick={() => selectObj('seismic-waves')} />
                  <line x1={320} y1={128} x2={320} y2={hypoY} stroke="#FEF08A" strokeWidth={2} strokeDasharray="4 4" />
                  <circle cx={320} cy={hypoY} r={12} fill="#DC2626" stroke="#FFF" strokeWidth={2} className="cursor-pointer" onClick={() => selectObj('hypocenter')} />
                  <polygon points="320,104 332,126 308,126" fill="#FACC15" stroke="#0F172A" strokeWidth={1.5} className="cursor-pointer" onClick={() => selectObj('epicenter')} />
                </>
              );
            })()}
          </g>
        )}

        {/* 6. WATER CYCLE 2D */}
        {state.activeSimId === 'water-cycle' && (
          <g>
            <rect x={0} y={270} width={275} height={120} fill="#0284C7" className="cursor-pointer" onClick={() => selectObj('evaporation')} />
            <polygon points="245,270 365,245 485,155 640,120 640,390 245,390" fill="#4D7C0F" opacity={0.88} />
            <polygon points="245,315 640,265 640,390 245,390" fill="#78716C" />
            {/* Groundwater blue band */}
            <path d="M 275 330 Q 430 315 620 295" stroke="#38BDF8" strokeWidth={14} fill="none" opacity={0.65} className="cursor-pointer" onClick={() => selectObj('groundwater')} />
            {/* Evaporation arrows */}
            {[75, 135, 195].map((x) => (
              <line
                key={x}
                x1={x}
                y1={262}
                x2={x}
                y2={135}
                stroke="#0284C7"
                strokeWidth={2.5}
                strokeDasharray="6 6"
                strokeDashoffset={animTick}
                markerEnd="url(#arrowBlue)"
              />
            ))}
            {/* Cloud */}
            <g className="cursor-pointer" onClick={() => selectObj('condensation')}>
              <ellipse cx={455} cy={92} rx={78} ry={28} fill="#CBD5E1" />
              <ellipse cx={420} cy={82} rx={42} ry={24} fill="#F1F5F9" />
              <ellipse cx={492} cy={86} rx={46} ry={22} fill="#E2E8F0" />
            </g>
            {/* Rain drops */}
            {[400, 430, 460, 490, 520].map((x, idx) => (
              <line
                key={x}
                x1={x}
                y1={122 + ((animTick * 1.6 + idx * 14) % 45)}
                x2={x - 8}
                y2={140 + ((animTick * 1.6 + idx * 14) % 45)}
                stroke="#0284C7"
                strokeWidth={2.5}
              />
            ))}
            {/* Surface runoff */}
            <path d="M 555 155 Q 430 225 275 275" stroke="#0EA5E9" strokeWidth={6} fill="none" markerEnd="url(#arrowBlue)" />
          </g>
        )}

        {/* 7. RIVER BASIN 2D */}
        {state.activeSimId === 'river-basin' && (
          <g>
            <polygon
              points={`0,${120 - state.slope * 0.7} 230,220 430,290 640,315 640,390 0,390`}
              fill={state.vegetation > 45 ? '#3F8F4E' : '#9A6B3E'}
            />
            <path
              d={`M 20 ${125 - state.slope * 0.7} Q 210 218 420 292 T 635 322`}
              stroke="#0284C7"
              strokeWidth={6 + (state.rainfall / 400) * 14}
              fill="none"
            />
            <circle cx={120} cy={155} r={14} fill="rgba(255,255,255,0.25)" stroke="#FFF" className="cursor-pointer" onClick={() => selectObj('upper-course')} />
            <circle cx={320} cy={250} r={14} fill="rgba(255,255,255,0.25)" stroke="#FFF" className="cursor-pointer" onClick={() => selectObj('middle-course')} />
            <circle cx={520} cy={312} r={14} fill="rgba(255,255,255,0.25)" stroke="#FFF" className="cursor-pointer" onClick={() => selectObj('delta')} />
          </g>
        )}

        {/* 8. TIDES & WAVES 2D */}
        {state.activeSimId === 'tides-waves' && (
          <g>
            {(() => {
              const rad = (state.lunarPhase * Math.PI) / 180;
              const align = Math.abs(Math.cos(rad));
              const mx = 250 + Math.cos(rad) * 125;
              const my = 195 + Math.sin(rad) * 110;
              return (
                <>
                  {/* Sun on right */}
                  <circle cx={575} cy={195} r={34} fill="#FACC15" />
                  <text x={542} y={248} fill="#FDE047" fontSize={14} fontWeight={600}>
                    Mặt Trời
                  </text>
                  {/* Moon orbit */}
                  <ellipse cx={250} cy={195} rx={125} ry={110} fill="none" stroke="#475569" strokeDasharray="5 5" />
                  {/* Tidal bulge */}
                  <ellipse
                    cx={250}
                    cy={195}
                    rx={66 + align * 24}
                    ry={52 - align * 6}
                    transform={`rotate(${state.lunarPhase}, 250, 195)`}
                    fill="rgba(56, 189, 248, 0.35)"
                    stroke="#38BDF8"
                    strokeWidth={2}
                    className="cursor-pointer"
                    onClick={() => selectObj('tidal-bulge')}
                  />
                  {/* Earth */}
                  <circle cx={250} cy={195} r={42} fill="#0E639C" stroke="#7DD3FC" strokeWidth={2} />
                  {/* Moon */}
                  <circle cx={mx} cy={my} r={16} fill="#CBD5E1" stroke="#FFF" strokeWidth={2} className="cursor-pointer" onClick={() => selectObj('moon')} />
                  <text x={24} y={366} fill="#BAE6FD" fontSize={15} fontWeight={600}>
                    Trạng thái: {align > 0.72 ? 'TRIỀU CƯỜNG (Thẳng hàng)' : align < 0.3 ? 'TRIỀU KÉM (Vuông góc)' : 'Triều trung bình'}
                  </text>
                </>
              );
            })()}
          </g>
        )}

        {/* 9. OCEAN CURRENTS 2D */}
        {state.activeSimId === 'ocean-currents' && (
          <g>
            {/* Equator */}
            <line x1={0} y1={195} x2={W} y2={195} stroke="#38BDF8" strokeDasharray="5 5" opacity={0.6} />
            {/* Stylized continents */}
            <rect x={85} y={70} width={110} height={95} rx={16} fill="#2E8B57" opacity={0.85} />
            <rect x={145} y={195} width={75} height={130} rx={14} fill="#2E8B57" opacity={0.85} />
            <rect x={305} y={70} width={220} height={105} rx={18} fill="#2E8B57" opacity={0.85} />
            <rect x={305} y={185} width={85} height={120} rx={16} fill="#3B945E" opacity={0.85} />
            <rect x={485} y={245} width={85} height={60} rx={12} fill="#B88B4A" opacity={0.85} />
            {/* Gulf stream */}
            <path
              d="M 195 165 Q 245 130 305 100"
              stroke="#EF4444"
              strokeWidth={5}
              fill="none"
              strokeDasharray="10 6"
              strokeDashoffset={-animTick}
              markerEnd="url(#arrowRed)"
              className="cursor-pointer"
              onClick={() => selectObj('gulf-stream')}
            />
            {/* Kuroshio & Oyashio */}
            <path
              d="M 505 190 Q 545 155 585 125"
              stroke="#EF4444"
              strokeWidth={5}
              fill="none"
              strokeDasharray="10 6"
              strokeDashoffset={-animTick}
              markerEnd="url(#arrowRed)"
              className="cursor-pointer"
              onClick={() => selectObj('kuroshio')}
            />
            <path
              d="M 595 70 Q 565 105 535 135"
              stroke="#38BDF8"
              strokeWidth={5}
              fill="none"
              strokeDasharray="10 6"
              strokeDashoffset={-animTick}
              markerEnd="url(#arrowBlue)"
              className="cursor-pointer"
              onClick={() => selectObj('kuroshio')}
            />
            {/* Peru cold current */}
            <path
              d="M 140 320 Q 125 260 135 205"
              stroke="#38BDF8"
              strokeWidth={5}
              fill="none"
              strokeDasharray="10 6"
              strokeDashoffset={-animTick}
              markerEnd="url(#arrowBlue)"
              className="cursor-pointer"
              onClick={() => selectObj('peru-current')}
            />
          </g>
        )}

        {/* 10. SOIL & BIOSPHERE 2D */}
        {state.activeSimId === 'soil-biosphere' && (
          <g>
            {/* Left: Soil Profile */}
            <rect x={45} y={115} width={220} height={48} fill="#3F2E21" className="cursor-pointer" onClick={() => selectObj('horizon-a')} />
            <rect x={45} y={163} width={220} height={92} fill="#A14D28" className="cursor-pointer" onClick={() => selectObj('horizon-b')} />
            <rect x={45} y={255} width={220} height={60} fill="#78716C" className="cursor-pointer" onClick={() => selectObj('horizon-cr')} />
            <rect x={45} y={315} width={220} height={45} fill="#44403C" className="cursor-pointer" onClick={() => selectObj('horizon-cr')} />
            {/* Right: Altitude vegetation zones */}
            <polygon points="340,360 475,85 610,360" fill="#64748B" />
            <polygon points="340,360 390,260 560,260 610,360" fill="#15803D" />
            <polygon points="390,260 442,155 508,155 560,260" fill="#0F766E" />
            {/* Current altitude marker */}
            {(() => {
              const yAlt = 355 - (Math.min(3200, state.altitude) / 3200) * 265;
              return (
                <>
                  <line x1={325} y1={yAlt} x2={615} y2={yAlt} stroke="#FACC15" strokeWidth={2.5} strokeDasharray="5 4" />
                  <text x={335} y={yAlt - 8} fill="#0F172A" fontSize={14} fontWeight={700}>
                    Độ cao: {state.altitude} m ({state.altitude < 700 ? 'Đai nhiệt đới' : state.altitude < 2600 ? 'Đai cận nhiệt' : 'Đai ôn đới núi cao'})
                  </text>
                </>
              );
            })()}
          </g>
        )}

        {/* 11. VIETNAM DISASTERS 2D (8 Disasters + Before/After Mitigation) */}
        {state.activeSimId === 'vietnam-disasters' && (
          <g>
            {/* Mountain & Coastal plain */}
            <polygon
              points="0,115 185,245 435,270 435,390 0,390"
              fill={state.disasterType === 'drought' ? '#C29356' : '#4D7C0F'}
              onClick={() => selectObj('mountain-zone')}
              className="cursor-pointer"
            />
            {/* Headwater trees when mitigated */}
            {state.mitigationOn &&
              [42, 74, 108, 142].map((tx, i) => (
                <g key={tx}>
                  <rect x={tx - 2} y={145 + i * 24} width={4} height={14} fill="#6B4423" />
                  <polygon points={`${tx},${120 + i * 24} ${tx - 12},${148 + i * 24} ${tx + 12},${148 + i * 24}`} fill="#15803D" />
                </g>
              ))}
            {/* Urban center houses + skyscraper */}
            <g className="cursor-pointer" onClick={() => selectObj('urban-zone')}>
              <rect x={242} y={208} width={28} height={54} rx={2} fill="#0B3954" />
              <rect x={278} y={226} width={26} height={36} fill="#F8FAFC" stroke="#CBD5E1" />
              <polygon points="274,226 291,210 308,226" fill="#C2410C" />
              <rect x={312} y={232} width={26} height={32} fill="#FEF3C7" stroke="#CBD5E1" />
              <polygon points="308,232 325,216 342,232" fill="#D97706" />
              {/* Urban flooding sheet */}
              {state.disasterType === 'urban_flood' && !state.mitigationOn && (
                <rect x={225} y={248} width={145} height={18} rx={4} fill="#38BDF8" opacity={0.78} />
              )}
            </g>
            {/* Sea & surge */}
            <rect
              x={state.disasterType === 'salinity' && !state.mitigationOn ? 275 : 425}
              y={['flood', 'flash_flood', 'salinity'].includes(state.disasterType) && !state.mitigationOn ? 242 : 268}
              width={365}
              height={125}
              fill={state.disasterType === 'salinity' ? '#0F766E' : '#0284C7'}
              opacity={0.86}
              className="cursor-pointer"
              onClick={() => selectObj('coast-zone')}
            />
            {/* Sea Dyke & Mangroves when mitigated */}
            {state.mitigationOn && (
              <>
                <rect x={412} y={244} width={16} height={44} fill="#64748B" />
                {[436, 458, 480].map((x) => (
                  <g key={x}>
                    <rect x={x - 2} y={260} width={4} height={14} fill="#5D4037" />
                    <circle cx={x} cy={256} r={13} fill="#047857" />
                  </g>
                ))}
                <rect x={16} y={346} width={608} height={32} rx={6} fill="#0B3954" opacity={0.9} />
                <text x={28} y={367} fill="#E0F2FE" fontSize={15} fontWeight={600}>
                  SAU GIẢI PHÁP: Rừng đầu nguồn + Đê điều + Rừng ngập mặn → Giảm ~55% rủi ro thiệt hại
                </text>
              </>
            )}
            {!state.mitigationOn && (
              <>
                <rect x={16} y={346} width={608} height={32} rx={6} fill="#7C2D12" opacity={0.9} />
                <text x={28} y={367} fill="#FEF08A" fontSize={15} fontWeight={600}>
                  TRƯỚC GIẢI PHÁP: Thiên tai tác động trực tiếp vào đô thị, đồng bằng & vùng ven biển
                </text>
              </>
            )}
          </g>
        )}

        {/* 12. ATMOSPHERE-WIND 2D */}
        {state.activeSimId === 'atmosphere-wind' && (
          <g>
            <rect x={0} y={300} width={155} height={90} fill="#0284C7" opacity={0.85} />
            <polygon
              points={`130,320 320,${255 - (peakHeightM / 3500) * 160} 580,320 640,320 640,390 130,390`}
              fill="#65A30D"
              className="cursor-pointer"
              onClick={() => selectObj('foehn-ridge')}
            />
            <polygon
              points={`225,280 320,${255 - (peakHeightM / 3500) * 160} 415,280`}
              fill="#78716C"
            />
            <path
              d={`M 60 278 Q 185 155 320 ${230 - (peakHeightM / 3500) * 160}`}
              stroke="#0284C7"
              strokeWidth={4.5}
              fill="none"
              strokeDasharray="8 6"
              strokeDashoffset={-animTick}
              markerEnd="url(#arrowBlue)"
            />
            <path
              d={`M 320 ${230 - (peakHeightM / 3500) * 160} Q 455 162 565 280`}
              stroke="#DC2626"
              strokeWidth={4.5}
              fill="none"
              strokeDasharray="8 6"
              strokeDashoffset={-animTick}
              markerEnd="url(#arrowRed)"
            />
            <rect x={16} y={346} width={608} height={32} rx={6} fill="#0B3954" opacity={0.92} />
            <text x={28} y={367} fill="#F8FAFC" fontSize={15} fontWeight={600}>
              Sườn đón gió: {state.temperature}°C → Đỉnh ({peakHeightM}m): {summitTemp}°C → Sườn khuất gió: {leewardTemp}°C
            </text>
          </g>
        )}

        {/* 13. ENDO-EXO 2D (Dedicated Multi-Strata Before/After Cross-Section) */}
        {state.activeSimId === 'endo-exo' && (
          <g>
            {state.beforeAfterMode === 'before' ? (
              <g className="cursor-pointer" onClick={() => selectObj('strata')}>
                <rect x={40} y={175} width={560} height={32} fill="#65A30D" />
                <rect x={40} y={207} width={560} height={42} fill="#D97706" />
                <rect x={40} y={249} width={560} height={46} fill="#B45309" />
                <rect x={40} y={295} width={560} height={50} fill="#78350F" />
              </g>
            ) : state.endoExoStage === 'folding' ? (
              <g className="cursor-pointer" onClick={() => selectObj('strata')}>
                {[
                  { dy: 0, c: '#65A30D' },
                  { dy: 30, c: '#D97706' },
                  { dy: 65, c: '#B45309' },
                  { dy: 105, c: '#78350F' },
                ].map((ly) => (
                  <path
                    key={ly.dy}
                    d={`M 40 ${205 + ly.dy} Q 180 ${110 + ly.dy} 320 ${205 + ly.dy} T 600 ${205 + ly.dy} L 600 ${245 + ly.dy} Q 460 ${335 + ly.dy} 320 ${245 + ly.dy} T 40 ${245 + ly.dy} Z`}
                    fill={ly.c}
                  />
                ))}
              </g>
            ) : state.endoExoStage === 'faulting' ? (
              <g className="cursor-pointer" onClick={() => selectObj('strata')}>
                {/* Left block */}
                <rect x={40} y={195} width={175} height={140} fill="#B45309" />
                <rect x={40} y={175} width={175} height={24} fill="#65A30D" />
                {/* Center Horst (uplifted) */}
                <rect x={225} y={125} width={190} height={210} fill="#D97706" />
                <rect x={225} y={105} width={190} height={24} fill="#4D7C0F" />
                {/* Right Graben (downthrown) */}
                <rect x={425} y={230} width={175} height={105} fill="#92400E" />
                <rect x={425} y={210} width={175} height={24} fill="#65A30D" />
              </g>
            ) : (
              <g>
                <polygon points="40,335 190,115 355,335" fill="#78716C" className="cursor-pointer" onClick={() => selectObj('strata')} />
                <path d="M 190 135 Q 290 250 420 290 L 600 305 L 600 335 L 330 335 Z" fill="#C29356" className="cursor-pointer" onClick={() => selectObj('alluvial')} />
                <path d="M 195 145 Q 295 258 430 292 T 595 308" stroke="#0EA5E9" strokeWidth={6} fill="none" />
              </g>
            )}
            <rect x={16} y={346} width={608} height={32} rx={6} fill="#0B3954" opacity={0.92} />
            <text x={28} y={367} fill="#F8FAFC" fontSize={15} fontWeight={600}>
              Chế độ: {state.beforeAfterMode === 'before' ? 'TRƯỚC TÁC ĐỘNG (Các lớp đá nằm ngang)' : `SAU TÁC ĐỘNG (${state.endoExoStage === 'folding' ? 'Uốn nếp' : state.endoExoStage === 'faulting' ? 'Đứt gãy Địa lũy – Địa hào' : 'Bóc mòn & Bồi tụ'})`}
            </text>
          </g>
        )}

        {/* 14. UPGRADED SOCIO-ECONOMIC 2D MAP SYNCHRONIZED WITH 3D DIORAMA */}
        {state.activeSimId === 'socio-economic' && (
          <g>
            {/* Land & Coastal Ocean Bay */}
            <rect x={0} y={0} width={W} height={H} fill="#DCEFD4" />
            <path d="M 485 0 L 640 0 L 640 390 L 470 390 Q 495 270 485 0 Z" fill="#0284C7" opacity={0.88} />

            {/* Winding Inland River */}
            <path
              d="M 0 212 Q 160 220 295 202 T 490 192"
              stroke="#0EA5E9"
              strokeWidth={28}
              fill="none"
              opacity={0.85}
            />

            {/* Asphalt Road Network */}
            <rect x={55} y={142} width={350} height={18} rx={4} fill="#334155" />
            <line x1={65} y1={151} x2={395} y2={151} stroke="#FBBF24" strokeWidth={2} strokeDasharray="8 6" />
            <rect x={288} y={142} width={20} height={162} rx={4} fill="#334155" />
            <rect x={288} y={286} width={175} height={18} rx={4} fill="#334155" />

            {/* Arch Bridge over River (transport-hub) */}
            <g className="cursor-pointer" onClick={() => selectObj('transport-hub')}>
              <rect x={282} y={182} width={32} height={42} rx={3} fill="#475569" stroke={isSel('transport-hub') ? '#F59E0B' : '#CBD5E1'} strokeWidth={2.5} />
              <path d="M 284 184 Q 298 203 284 222" stroke="#38BDF8" strokeWidth={3} fill="none" />
              <path d="M 312 184 Q 298 203 312 222" stroke="#38BDF8" strokeWidth={3} fill="none" />
            </g>

            {/* Zone 1: Urban Center Skyscrapers + Park (metro-core) */}
            <g className="cursor-pointer" onClick={() => selectObj('metro-core')}>
              <rect x={52} y={44} width={225} height={92} rx={10} fill="#E2E8F0" stroke={isSel('metro-core') ? '#F59E0B' : '#94A3B8'} strokeWidth={isSel('metro-core') ? 3 : 1.5} />
              {/* Skyscraper silhouettes with lit windows */}
              <rect x={70} y={58} width={36} height={68} rx={3} fill="#0B3954" />
              <rect x={114} y={70} width={32} height={56} rx={3} fill="#087F73" />
              <rect x={154} y={80} width={28} height={46} rx={3} fill="#0284C7" />
              {[66, 78, 90, 102].map((wy) => (
                <g key={wy}>
                  <rect x={76} y={wy} width={8} height={6} fill="#FEF08A" />
                  <rect x={90} y={wy} width={8} height={6} fill="#7DD3FC" />
                </g>
              ))}
              {/* Green Central Park */}
              <rect x={194} y={64} width={72} height={60} rx={8} fill="#86EFAC" />
              <circle cx={214} cy={86} r={10} fill="#15803D" />
              <circle cx={244} cy={104} r={11} fill="#16A34A" />
            </g>

            {/* Zone 2: Industrial Zone & Seaport + Gantry Cranes (industrial-port) */}
            <g className="cursor-pointer" onClick={() => selectObj('industrial-port')}>
              <rect x={335} y={230} width={145} height={116} rx={8} fill="#CBD5E1" stroke={isSel('industrial-port') ? '#F59E0B' : '#64748B'} strokeWidth={isSel('industrial-port') ? 3 : 1.5} />
              {/* Sawtooth Factory + Smokestacks */}
              <rect x={348} y={244} width={58} height={34} fill="#334155" />
              <rect x={354} y={226} width={7} height={18} fill="#DC2626" />
              <rect x={366} y={226} width={7} height={18} fill="#DC2626" />
              {/* Colorful Containers */}
              <rect x={350} y={292} width={24} height={12} fill="#DC2626" />
              <rect x={378} y={292} width={24} height={12} fill="#0284C7" />
              <rect x={350} y={308} width={24} height={12} fill="#087F73" />
              <rect x={378} y={308} width={24} height={12} fill="#D97706" />
              {/* Orange STS Gantry Cranes overhanging Quay */}
              <rect x={456} y={245} width={44} height={10} fill="#EA580C" />
              <rect x={456} y={302} width={44} height={10} fill="#EA580C" />
            </g>

            {/* Sailing Cargo Container Ship (cargo-ship) */}
            <g
              className="cursor-pointer"
              transform={`translate(0, ${Math.sin(animTick * 0.04) * 28})`}
              onClick={() => selectObj('cargo-ship')}
            >
              <polygon points="540,210 568,210 578,242 568,295 540,295 530,242" fill="#0F172A" stroke={isSel('cargo-ship') ? '#F59E0B' : '#FFFFFF'} strokeWidth={2} />
              <rect x={542} y={224} width={24} height={14} fill="#DC2626" />
              <rect x={542} y={242} width={24} height={14} fill="#0284C7" />
              <rect x={542} y={260} width={24} height={14} fill="#087F73" />
              <rect x={544} y={278} width={20} height={12} fill="#F8FAFC" />
            </g>

            {/* Zone 3: Commercial Agriculture Belt (agri-belt) */}
            <g className="cursor-pointer" onClick={() => selectObj('agri-belt')}>
              <rect x={44} y={244} width={218} height={104} rx={8} fill="#65A30D" stroke={isSel('agri-belt') ? '#F59E0B' : '#3F6212'} strokeWidth={isSel('agri-belt') ? 3 : 1.5} />
              {/* Gridded Rice Paddies */}
              <line x1={115} y1={244} x2={115} y2={348} stroke="#0EA5E9" strokeWidth={3} />
              <line x1={44} y1={296} x2={262} y2={296} stroke="#0EA5E9" strokeWidth={3} />
              {/* Greenhouses */}
              <rect x={182} y={254} width={68} height={16} rx={6} fill="#E0F2FE" stroke="#0284C7" />
              <rect x={182} y={274} width={68} height={16} rx={6} fill="#E0F2FE" stroke="#0284C7" />
              {/* Farm barn */}
              <rect x={58} y={256} width={38} height={26} fill="#B91C1C" />
            </g>

            {/* Moving Composite Cargo Trucks on Roads */}
            {(() => {
              const t1x = 80 + ((animTick * 2.2) % 210);
              const t2y = 152 + ((animTick * 1.9) % 134);
              return (
                <>
                  <g transform={`translate(${t1x}, 145)`}>
                    <rect width={20} height={10} rx={2} fill="#F59E0B" />
                    <rect x={20} y={1} width={8} height={8} rx={1} fill="#FFFFFF" />
                  </g>
                  <g transform={`translate(293, ${t2y})`}>
                    <rect width={10} height={20} rx={2} fill="#0284C7" />
                    <rect x={1} y={20} width={8} height={7} rx={1} fill="#FFFFFF" />
                  </g>
                </>
              );
            })()}

            {/* Toggleable Logistics Flow Arcs */}
            {state.showTransportRoutes && (
              <g>
                <path d="M 160 245 Q 145 180 165 130" stroke="#16A34A" strokeWidth={3} fill="none" strokeDasharray="7 5" strokeDashoffset={-animTick} />
                <path d="M 255 110 Q 360 140 410 232" stroke="#0284C7" strokeWidth={3} fill="none" strokeDasharray="7 5" strokeDashoffset={-animTick} markerEnd="url(#arrowBlue)" />
                <path d="M 480 278 Q 520 265 540 250" stroke="#EA580C" strokeWidth={3} fill="none" strokeDasharray="7 5" strokeDashoffset={-animTick} />
              </g>
            )}
          </g>
        )}

        {/* 15. WORLD REGIONS (GRADE 11) 2D SCHEMATIC */}
        {state.activeSimId === 'world-regions-11' && (
          <g>
            <rect x={0} y={0} width={W} height={H} fill="#EDF5FC" />
            <rect x={470} y={0} width={170} height={H} fill="#0284C7" opacity={0.86} />
            <g className="cursor-pointer" onClick={() => selectObj('region-terrain')}>
              <polygon points="30,310 145,115 260,310" fill={state.countryPreset === 'australia' ? '#B45309' : state.countryPreset === 'russia' ? '#64748B' : '#3F8F3A'} />
              {['japan', 'usa', 'china', 'russia', 'eu'].includes(state.countryPreset) && (
                <polygon points="116,164 145,115 174,164" fill="#F8FAFC" />
              )}
              <rect x={45} y={310} width={220} height={38} rx={6} fill="#65A30D" />
            </g>
            <g className="cursor-pointer" onClick={() => selectObj('region-hub')}>
              <rect x={295} y={135} width={44} height={175} rx={4} fill="#0B3954" />
              <rect x={348} y={175} width={38} height={135} rx={4} fill="#087F73" />
              <rect x={395} y={220} width={52} height={90} rx={4} fill="#475569" />
            </g>
            <g className="cursor-pointer" onClick={() => selectObj('region-trade')}>
              <rect x={455} y={230} width={48} height={10} fill="#EA580C" />
              <rect x={518} y={235} width={78} height={32} rx={6} fill="#0F172A" />
              <rect x={528} y={220} width={42} height={14} fill="#DC2626" />
            </g>
            <rect x={16} y={352} width={608} height={28} rx={6} fill="#0B3954" opacity={0.92} />
            <text x={28} y={371} fill="#F8FAFC" fontSize={14} fontWeight={600}>
              Quốc gia / Khu vực đang quan sát: {state.countryPreset.toUpperCase()} · Nhấp 3 khối để xem đặc trưng Địa lí 11
            </text>
          </g>
        )}

        {/* 16. VIETNAM 6 REGIONS (GRADE 12) 2D SCHEMATIC */}
        {state.activeSimId === 'vietnam-regions-12' && (
          <g>
            <rect x={0} y={0} width={W} height={H} fill="#ECF7F0" />
            <rect x={465} y={0} width={175} height={H} fill="#0284C7" opacity={0.86} />
            <g className="cursor-pointer" onClick={() => selectObj('vn-landscape')}>
              <polygon
                points={
                  state.vietnamRegionPreset === 'tay-bac'
                    ? '25,315 155,85 285,315'
                    : state.vietnamRegionPreset === 'tay-nguyen'
                    ? '35,315 70,170 250,170 285,315'
                    : '30,315 120,255 285,275 285,315'
                }
                fill={state.vietnamRegionPreset === 'tay-nguyen' ? '#9A4B29' : '#3F8F3A'}
              />
            </g>
            <g className="cursor-pointer" onClick={() => selectObj('vn-economy')}>
              <rect x={295} y={165} width={46} height={150} rx={4} fill="#0B3954" />
              <rect x={352} y={205} width={52} height={110} rx={4} fill="#087F73" />
              <rect x={412} y={248} width={42} height={67} rx={4} fill="#D97706" />
            </g>
            <g className="cursor-pointer" onClick={() => selectObj('vn-sustain')}>
              <circle cx={535} cy={155} r={20} fill="#FDE68A" stroke="#FFFFFF" strokeWidth={2} />
              <circle cx={565} cy={270} r={22} fill="#FDE68A" stroke="#FFFFFF" strokeWidth={2} />
              <text x={498} y={190} fill="#FFFFFF" fontSize={13} fontWeight={700}>Hoàng Sa</text>
              <text x={525} y={308} fill="#FFFFFF" fontSize={13} fontWeight={700}>Trường Sa</text>
            </g>
            <rect x={16} y={352} width={608} height={28} rx={6} fill="#0B3954" opacity={0.92} />
            <text x={28} y={371} fill="#F8FAFC" fontSize={14} fontWeight={600}>
              Vùng kinh tế Việt Nam: {state.vietnamRegionPreset.toUpperCase()} · Khung phân vùng SGK Địa lí 12
            </text>
          </g>
        )}

        {/* GLOBAL LABEL MANAGER OVERLAY (Zero collision, leader lines, clickable) */}
        {state.showLabels &&
          placedLabels.map((lbl) => {
            if (!lbl.visible) return null;
            const centerX = lbl.x + lbl.width / 2;
            const centerY = lbl.y + lbl.height / 2;
            const fontSize = Math.max(15, Math.round(15 * state.labelScale));
            return (
              <g key={lbl.id} className="cursor-pointer" onClick={() => selectObj(lbl.id)}>
                {lbl.needsLeader && (
                  <line
                    x1={lbl.anchorX}
                    y1={lbl.anchorY}
                    x2={centerX}
                    y2={centerY}
                    stroke={lbl.isSelected ? '#FACC15' : '#0F172A'}
                    strokeWidth={1.6}
                    strokeDasharray="3 3"
                  />
                )}
                <circle cx={lbl.anchorX} cy={lbl.anchorY} r={4} fill={lbl.isSelected ? '#FACC15' : '#0284C7'} />
                <rect
                  x={lbl.x}
                  y={lbl.y}
                  width={lbl.width}
                  height={lbl.height}
                  rx={6}
                  fill={lbl.isSelected ? '#0B3B60' : 'rgba(255,255,255,0.95)'}
                  stroke={lbl.isSelected ? '#38BDF8' : '#94A3B8'}
                  strokeWidth={lbl.isSelected ? 2 : 1}
                />
                <text
                  x={centerX}
                  y={centerY + 5}
                  textAnchor="middle"
                  fill={lbl.isSelected ? '#FFFFFF' : '#0F172A'}
                  fontSize={fontSize}
                  fontWeight={lbl.isSelected ? 700 : 600}
                >
                  {lbl.text}
                </text>
              </g>
            );
          })}
      </svg>

      <div className="pointer-events-none absolute top-3 left-3 max-w-[calc(100%-24px)] rounded-md border border-slate-200 bg-white/95 px-3 py-1 text-[15px] font-medium text-slate-800 shadow-sm">
        Sơ đồ động 2D · Nhấp nhãn hoặc đối tượng để đồng bộ với 3D
      </div>
    </div>
  );
};
