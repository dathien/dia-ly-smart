import React, { useMemo } from 'react';
import {
  CountryPreset,
  useSimulationStore,
  VietnamRegionPreset,
} from '../../core/SimulationState';
import { getSimulationById } from '../SimulationCatalog';

export const COUNTRY_METRICS: Record<
  CountryPreset,
  { name: string; gdp: string; pop: string; feature: string; source: string }
> = {
  usa: {
    name: 'Hoa Kỳ',
    gdp: '27 360 tỉ USD',
    pop: '334,9 triệu',
    feature: 'Đồng bằng Trung tâm rộng, kinh tế và công nghệ cao hàng đầu thế giới.',
    source: 'World Bank 2023',
  },
  china: {
    name: 'Trung Quốc',
    gdp: '17 795 tỉ USD',
    pop: '1 410,7 triệu',
    feature: 'Công xưởng chế tạo toàn cầu, phân hóa Đông – Tây rõ rệt.',
    source: 'World Bank 2023',
  },
  japan: {
    name: 'Nhật Bản',
    gdp: '4 213 tỉ USD',
    pop: '124,5 triệu',
    feature: 'Quốc đảo núi lửa, nghèo khoáng sản nhưng dẫn đầu công nghệ và cảng biển.',
    source: 'World Bank 2023',
  },
  russia: {
    name: 'Liên bang Nga',
    gdp: '2 021 tỉ USD',
    pop: '143,8 triệu',
    feature: 'Diện tích lớn nhất thế giới, rừng taiga và tài nguyên năng lượng dồi dào.',
    source: 'World Bank 2023',
  },
  australia: {
    name: 'Ô-xtrây-li-a',
    gdp: '1 724 tỉ USD',
    pop: '26,6 triệu',
    feature: 'Lục địa khô hạn trung tâm, thế mạnh khai khoáng, chăn nuôi và năng lượng mặt trời.',
    source: 'World Bank 2023',
  },
  asean: {
    name: 'Khu vực ASEAN',
    gdp: '~3 800 tỉ USD',
    pop: '~680 triệu',
    feature: 'Ngã tư hàng hải quốc tế, nông nghiệp nhiệt đới và công nghiệp năng động.',
    source: 'World Bank / ASEANStats 2023',
  },
  eu: {
    name: 'Liên minh châu Âu (EU)',
    gdp: '18 349 tỉ USD',
    pop: '449,2 triệu',
    feature: 'Thị trường chung thống nhất, dẫn đầu chuyển đổi xanh và giao thương nội khối.',
    source: 'World Bank 2023',
  },
};

export const VIETNAM_REGION_METRICS: Record<
  VietnamRegionPreset,
  { name: string; highlight: string; focus: string }
> = {
  'tay-bac': {
    name: 'Trung du & Miền núi Bắc Bộ',
    highlight: 'Thủy điện · Chè · Ruộng bậc thang',
    focus: 'Địa hình núi cao Hoàng Liên Sơn, giàu khoáng sản và thủy năng.',
  },
  dbsh: {
    name: 'Đồng bằng sông Hồng',
    highlight: 'Đô thị hóa cao · Công nghiệp · Dịch vụ',
    focus: 'Vùng Thủ đô Hà Nội – cảng Hải Phòng, hệ thống đê điều lâu đời.',
  },
  'tay-nguyen': {
    name: 'Tây Nguyên',
    highlight: 'Cà phê · Hồ tiêu · Điện gió – Mặt trời',
    focus: 'Các cao nguyên xếp tầng đất đỏ badan màu mỡ, vai trò rừng đầu nguồn.',
  },
  'duyen-hai': {
    name: 'Bắc Trung Bộ & DH Nam Trung Bộ',
    highlight: 'Kinh tế biển · Cảng nước sâu · Hoàng Sa – Trường Sa',
    focus: 'Hành lang biển dài, đánh bắt – du lịch biển và chủ quyền hải đảo.',
  },
  dnb: {
    name: 'Đông Nam Bộ',
    highlight: 'Đầu tàu Công nghiệp · Tài chính · Logistics',
    focus: 'TP. Hồ Chí Minh dẫn đầu GRDP cả nước, cụm cảng nước sâu hiện đại.',
  },
  dbscl: {
    name: 'Đồng bằng sông Cửu Long',
    highlight: 'Vựa lúa · Thủy sản · Rừng ngập mặn',
    focus: 'Hệ thống kênh rạch chằng chịt, thích ứng xâm nhập mặn và nước biển dâng.',
  },
};

interface MetricCard {
  label: string;
  value: string;
  sub?: string;
  tone?: 'ocean' | 'teal' | 'amber' | 'rose' | 'neutral';
}

function formatViDecimal(n: number, digits = 1): string {
  return n.toFixed(digits).replace('.', ',');
}

interface SimulationResultsPanelProps {
  theme?: 'light' | 'dark';
  compact?: boolean;
}

/**
 * Live SimulationResultsPanel
 * Compact analytical metric strip rendered directly beneath the simulation viewport.
 * Updates instantaneously with zero layout shift (tabular-nums) across all 16 models.
 */
export const SimulationResultsPanel: React.FC<SimulationResultsPanelProps> = ({
  theme = 'light',
  compact = false,
}) => {
  const st = useSimulationStore();
  const sim = getSimulationById(st.activeSimId);
  const selectedObj = sim.objects.find((o) => o.id === st.selectedObjectId) ?? sim.objects[0];

  const metrics: MetricCard[] = useMemo(() => {
    const id = st.activeSimId;

    if (id === 'earth-motion') {
      const solarDecl = 23.45 * Math.sin(((2 * Math.PI) / 365) * (st.dayOfYear - 80));
      const latRad = (st.latitude * Math.PI) / 180;
      const declRad = (solarDecl * Math.PI) / 180;
      const cosH0 = Math.max(-1, Math.min(1, -Math.tan(latRad) * Math.tan(declRad)));
      const dayLengthHours = Number(((2 * Math.acos(cosH0) * 180) / Math.PI / 15).toFixed(1));
      const nightLengthHours = Number((24 - dayLengthHours).toFixed(1));
      const rawTz = Math.round(st.longitude / 15);
      const tzLabel = rawTz === 0 ? 'UTC±0' : rawTz > 0 ? `UTC+${rawTz}` : `UTC${rawTz}`;
      const zenithStr =
        Math.abs(solarDecl) < 0.15
          ? '0,0° (Xích đạo)'
          : `${formatViDecimal(Math.abs(solarDecl), 1)}°${solarDecl >= 0 ? 'B' : 'N'}`;
      const dayStatus =
        dayLengthHours >= 23.9
          ? 'Ngày địa cực'
          : dayLengthHours <= 0.1
            ? 'Đêm địa cực'
            : `Tại ${formatViDecimal(Math.abs(st.latitude), 1)}°${st.latitude >= 0 ? 'B' : 'N'}`;

      return [
        {
          label: 'Độ dài ban ngày',
          value: `${formatViDecimal(dayLengthHours, 1)} giờ`,
          sub: dayStatus,
          tone: 'ocean',
        },
        {
          label: 'Độ dài ban đêm',
          value: `${formatViDecimal(nightLengthHours, 1)} giờ`,
          sub: 'Tổng ngày + đêm = 24,0 giờ',
          tone: 'neutral',
        },
        {
          label: 'Múi giờ lí thuyết',
          value: tzLabel,
          sub: 'Theo kinh độ (khác giờ hành chính)',
          tone: 'teal',
        },
        {
          label: 'Mặt Trời lên thiên đỉnh',
          value: zenithStr,
          sub: `Ngày thứ ${st.dayOfYear}/365`,
          tone: 'amber',
        },
      ];
    }

    if (id === 'earth-interior') {
      const layerDepthMap: Record<string, { depth: string; state: string }> = {
        crust: { depth: '5 – 70 km', state: 'Rắn (đá granit / badan)' },
        mantle: { depth: '70 – 2 900 km', state: 'Quánh dẻo → rắn (~80% V)' },
        'outer-core': { depth: '2 900 – 5 100 km', state: 'Lỏng (Fe – Ni)' },
        'inner-core': { depth: '5 100 – 6 371 km', state: 'Rắn do áp suất cực lớn' },
      };
      const layerInfo = layerDepthMap[selectedObj?.id ?? 'crust'] ?? layerDepthMap.crust;
      return [
        { label: 'Lớp đang chọn', value: selectedObj?.name ?? 'Vỏ Trái Đất', sub: layerInfo.state, tone: 'ocean' },
        { label: 'Độ sâu phân bố', value: layerInfo.depth, sub: 'Bán kính TB 6 371 km', tone: 'teal' },
        { label: 'Mặt cắt địa cầu', value: `${st.cutawayDepth}%`, sub: 'Mở cấu trúc bên trong', tone: 'neutral' },
        { label: 'Tách lớp 3D', value: `${st.explodedFactor}%`, sub: 'So sánh độ dày các lớp', tone: 'amber' },
      ];
    }

    if (id === 'plate-tectonics') {
      const modeMap = {
        convergent: { label: 'Hội tụ', relief: 'Vực biển sâu, núi trẻ, núi lửa' },
        divergent: { label: 'Phân kì', relief: 'Sống núi giữa đại dương' },
        transform: { label: 'Trượt ngang', relief: 'Đứt gãy sâu, động đất mạnh' },
      }[st.tectonicType];
      return [
        { label: 'Kiểu tiếp xúc mảng', value: modeMap.label, sub: 'Ranh giới thạch quyển', tone: 'ocean' },
        { label: 'Hệ quả địa hình', value: modeMap.relief, tone: 'teal' },
        { label: 'Độ mở lát cắt 3D', value: `${st.cutawayDepth}%`, sub: 'Quan sát dòng đối lưu Manti', tone: 'neutral' },
        { label: 'Vận tốc thực tế', value: '2 – 10 cm/năm', sub: 'Phóng đại tốc độ minh họa', tone: 'amber' },
      ];
    }

    if (id === 'volcano') {
      const eruptionLevel =
        st.pressure >= 1020 ? 'Phun trào dữ dội' : st.pressure >= 1000 ? 'Phun trào trung bình' : 'Âm ỉ thoát khí';
      return [
        { label: 'Áp suất buồng magma', value: `${st.pressure} hPa`, sub: 'Mức minh họa học tập', tone: 'rose' },
        { label: 'Cường độ phun trào', value: eruptionLevel, sub: 'Phụ thuộc áp suất khí hòa tan', tone: 'amber' },
        { label: 'Nhiệt độ magma', value: '800 – 1 200 °C', sub: 'Lên mặt đất gọi là dung nham', tone: 'ocean' },
        { label: 'Độ mở mặt cắt', value: `${st.cutawayDepth}%`, sub: 'Quan sát ống dẫn magma', tone: 'teal' },
      ];
    }

    if (id === 'earthquake') {
      const depthKm = Math.round(5 + (st.altitude / 3200) * 320);
      const depthType = depthKm < 70 ? 'Chấn tiêu nông (tàn phá mạnh)' : depthKm <= 300 ? 'Chấn tiêu trung bình' : 'Chấn tiêu sâu';
      const magEst = Number((4.5 + ((st.pressure - 960) / 80) * 4.0).toFixed(1));
      return [
        { label: 'Độ sâu chấn tiêu', value: `${depthKm} km`, sub: depthType, tone: 'ocean' },
        { label: 'Độ lớn minh họa', value: `M ${formatViDecimal(magEst, 1)}`, sub: 'Thang độ lớn mô-men', tone: 'rose' },
        { label: 'Thứ tự sóng đến', value: 'Sóng P → Sóng S', sub: 'Sóng P nhanh hơn sóng S', tone: 'teal' },
        { label: 'Vị trí trên mặt đất', value: 'Tâm chấn', sub: 'Hình chiếu thẳng đứng chấn tiêu', tone: 'amber' },
      ];
    }

    if (id === 'endo-exo') {
      const stageLabels = {
        folding: { name: 'Uốn nếp', force: 'Nội lực · Vùng đá dẻo' },
        faulting: { name: 'Đứt gãy', force: 'Nội lực · Vùng đá cứng' },
        weathering: { name: 'Phong hóa', force: 'Ngoại lực · Phá hủy đá tại chỗ' },
        erosion_deposition: { name: 'Xói mòn – Bồi tụ', force: 'Ngoại lực · San bằng địa hình' },
      }[st.endoExoStage];
      return [
        { label: 'Quá trình địa chất', value: stageLabels.name, sub: stageLabels.force, tone: 'ocean' },
        {
          label: 'Trạng thái so sánh',
          value: st.beforeAfterMode === 'before' ? 'Trước tác động' : 'Sau tác động',
          sub: st.beforeAfterMode === 'before' ? 'Các lớp đá ban đầu' : 'Địa hình đã biến dạng',
          tone: 'teal',
        },
        { label: 'Lượng mưa tác động', value: `${st.rainfall} mm`, sub: 'Tăng rửa trôi ngoại lực', tone: 'neutral' },
        { label: 'Độ dốc sườn', value: `${st.slope}°`, sub: 'Ảnh hưởng tốc độ bóc mòn', tone: 'amber' },
      ];
    }

    if (id === 'atmosphere-wind') {
      const peakM = Math.max(400, st.altitude);
      const summitTemp = Number((st.temperature - (peakM / 100) * 0.6).toFixed(1));
      const foehnLeeTemp = Number((summitTemp + (peakM / 100) * 1.0).toFixed(1));
      const diffTemp = Number((foehnLeeTemp - st.temperature).toFixed(1));
      return [
        {
          label: 'Nhiệt độ sườn đón gió',
          value: `${formatViDecimal(st.temperature, 1)} °C`,
          sub: `Chân núi · Giảm 0,6 °C/100m`,
          tone: 'ocean',
        },
        {
          label: 'Nhiệt độ đỉnh núi',
          value: `${formatViDecimal(summitTemp, 1)} °C`,
          sub: `Tại độ cao ${peakM} m`,
          tone: 'teal',
        },
        {
          label: 'Nhiệt độ sườn khuất gió',
          value: `${formatViDecimal(foehnLeeTemp, 1)} °C`,
          sub: `Gió Phơn khô nóng (+${formatViDecimal(diffTemp, 1)} °C)`,
          tone: 'rose',
        },
        {
          label: 'Tốc độ gió',
          value: `${st.windSpeed} km/h`,
          sub: 'Thổi từ áp cao → áp thấp',
          tone: 'amber',
        },
      ];
    }

    if (id === 'water-cycle' || id === 'river-basin') {
      const runoffIndex = Math.round((st.rainfall * (1 + st.slope / 45) * (1.25 - st.vegetation / 120)) / 2.2);
      const infiltrationPct = Math.min(72, Math.round(12 + st.vegetation * 0.58));
      const evapIndex = Math.round(20 + st.temperature * 2.1);
      const floodRisk = runoffIndex > 150 ? 'Cao (nguy cơ lũ nhanh)' : runoffIndex > 85 ? 'Trung bình' : 'Ổn định';
      return id === 'water-cycle'
        ? [
            { label: 'Cường độ bốc hơi', value: `${evapIndex} đv`, sub: `Nhiệt độ mặt biển ${st.temperature} °C`, tone: 'amber' },
            { label: 'Lượng mưa rơi xuống', value: `${st.rainfall} mm`, sub: 'Ngưng tụ tạo mưa lục địa', tone: 'ocean' },
            { label: 'Tỉ lệ thấm nước ngầm', value: `${infiltrationPct}%`, sub: `Che phủ rừng ${st.vegetation}%`, tone: 'teal' },
            { label: 'Chỉ số dòng chảy mặt', value: `${runoffIndex} đv`, sub: floodRisk, tone: runoffIndex > 150 ? 'rose' : 'neutral' },
          ]
        : [
            { label: 'Chỉ số dòng chảy đỉnh lũ', value: `${runoffIndex} đv`, sub: floodRisk, tone: runoffIndex > 150 ? 'rose' : 'ocean' },
            { label: 'Tỉ lệ thấm nước ngầm', value: `${infiltrationPct}%`, sub: `Độ che phủ rừng ${st.vegetation}%`, tone: 'teal' },
            { label: 'Độ dốc lưu vực', value: `${st.slope}°`, sub: st.slope >= 30 ? 'Xâm thực thượng lưu mạnh' : 'Dòng chảy điều hòa hơn', tone: 'amber' },
            { label: 'Mực nước dòng chảy', value: `${st.waterLevel}%`, sub: `Mưa ${st.rainfall} mm`, tone: 'neutral' },
          ];
    }

    if (id === 'tides-waves') {
      const tidalAlign = Math.abs(Math.cos((st.lunarPhase * Math.PI) / 180));
      const tideAmplitudeM = Number((1.2 + tidalAlign * 2.4).toFixed(2));
      const waveHeightM = Number(Math.max(0.3, (st.windSpeed / 40) * 1.4).toFixed(1));
      const tideClass = tidalAlign > 0.72 ? 'Triều cường' : tidalAlign < 0.3 ? 'Triều kém' : 'Triều trung bình';
      return [
        { label: 'Biên độ triều minh họa', value: `${formatViDecimal(tideAmplitudeM, 2)} m`, sub: 'Mô hình cân bằng lí tưởng', tone: 'ocean' },
        { label: 'Phân loại thủy triều', value: tideClass, sub: `Pha Mặt Trăng ${st.lunarPhase}°`, tone: 'teal' },
        { label: 'Chiều cao sóng gió', value: `${formatViDecimal(waveHeightM, 1)} m`, sub: `Gió ${st.windSpeed} km/h`, tone: 'amber' },
        { label: 'Nguyên nhân chính', value: 'Hấp dẫn Mặt Trăng', sub: 'Gấp ~2,2 lần lực Mặt Trời', tone: 'neutral' },
      ];
    }

    if (id === 'ocean-currents') {
      const hemi = st.latitude >= 0 ? 'Bắc bán cầu' : 'Nam bán cầu';
      const gyreDir = st.latitude >= 0 ? 'Thuận chiều kim đồng hồ' : 'Ngược chiều kim đồng hồ';
      const climateEffect = st.temperature >= 22 ? 'Gây ấm ẩm, tăng mưa ven bờ' : 'Hạ nhiệt, hạn chế mưa ven bờ';
      return [
        { label: 'Vĩ độ quan sát', value: `${formatViDecimal(Math.abs(st.latitude), 1)}°${st.latitude >= 0 ? 'B' : 'N'}`, sub: hemi, tone: 'ocean' },
        { label: 'Nhiệt độ mặt biển', value: `${st.temperature} °C`, sub: climateEffect, tone: st.temperature >= 22 ? 'rose' : 'teal' },
        { label: 'Chiều hoàn lưu mặt', value: gyreDir, sub: 'Do gió hành tinh & Cô-ri-ô-lít', tone: 'amber' },
        { label: 'Dòng biển đang chọn', value: selectedObj?.name ?? 'Gơn-xtrim', sub: selectedObj?.category, tone: 'neutral' },
      ];
    }

    if (id === 'soil-biosphere') {
      const belt =
        st.altitude < 650
          ? 'Đai nhiệt đới gió mùa'
          : st.altitude <= 2600
            ? 'Đai cận nhiệt trên núi'
            : 'Đai ôn đới gió mùa núi cao';
      const tempAtAlt = Number((26 - (st.altitude / 100) * 0.6 - Math.abs(st.latitude) * 0.25).toFixed(1));
      return [
        { label: 'Đai cao tự nhiên (VN)', value: belt, sub: `Tại độ cao ${st.altitude} m`, tone: 'teal' },
        { label: 'Nhiệt độ ước tính', value: `${formatViDecimal(tempAtAlt, 1)} °C`, sub: 'Giảm 0,6 °C / 100 m cao', tone: 'ocean' },
        { label: 'Lượng mưa vùng', value: `${st.rainfall} mm`, sub: 'Ảnh hưởng rửa trôi – tích tụ', tone: 'amber' },
        { label: 'Tầng đất đang chọn', value: selectedObj?.name ?? 'Tầng mùn (A)', sub: 'Phẫu diện O–A–B–C–R', tone: 'neutral' },
      ];
    }

    if (id === 'vietnam-disasters') {
      const rawRisk = Math.max(
        12,
        Math.min(98, Math.round(st.rainfall / 4 + st.windSpeed / 2.4 + (100 - st.vegetation) * 0.35))
      );
      const riskScore = Math.max(12, Math.min(98, Math.round(rawRisk * (st.mitigationOn ? 0.45 : 1))));
      const reductionPct = st.mitigationOn ? Math.round(((rawRisk - riskScore) / rawRisk) * 100) : 0;
      return [
        {
          label: 'Chỉ số rủi ro mô phỏng',
          value: `${riskScore}/100`,
          sub: riskScore > 65 ? 'Mức nguy hiểm cao' : riskScore > 40 ? 'Mức trung bình' : 'Mức kiểm soát tốt',
          tone: riskScore > 65 ? 'rose' : 'teal',
        },
        {
          label: 'Trạng thái bảo vệ',
          value: st.mitigationOn ? 'Sau giảm thiểu' : 'Chưa có bảo vệ',
          sub: st.mitigationOn ? `Giảm khoảng ${reductionPct}% rủi ro` : 'Bật để so sánh hiệu quả',
          tone: st.mitigationOn ? 'teal' : 'amber',
        },
        { label: 'Mưa & Gió tác động', value: `${st.rainfall} mm · ${st.windSpeed} km/h`, sub: 'Thông số cường độ thiên tai', tone: 'ocean' },
        { label: 'Độ che phủ rừng', value: `${st.vegetation}%`, sub: 'Lá chắn sinh học phòng hộ', tone: 'neutral' },
      ];
    }

    if (id === 'socio-economic') {
      const planLabel =
        st.spatialPlanMode === 'balanced'
          ? 'Phát triển cân bằng'
          : st.spatialPlanMode === 'port-led'
            ? 'Hướng cảng – Logistics'
            : 'Hành lang sinh thái';
      return [
        { label: 'Phương án quy hoạch', value: planLabel, sub: 'Tổ chức lãnh thổ vùng', tone: 'ocean' },
        { label: 'Cường độ vận tải', value: `${st.windSpeed}%`, sub: st.showTransportRoutes ? 'Luồng kết nối đang bật' : 'Luồng kết nối đang ẩn', tone: 'teal' },
        { label: 'Mực nước sông – cảng', value: `${st.waterLevel}%`, sub: 'Giao thông thủy – cảng biển', tone: 'amber' },
        { label: 'Phân khu đang chọn', value: selectedObj?.name ?? 'Trung tâm đô thị', sub: selectedObj?.category, tone: 'neutral' },
      ];
    }

    if (id === 'world-regions-11') {
      const c = COUNTRY_METRICS[st.countryPreset];
      return [
        { label: 'Quốc gia / Khu vực', value: c.name, sub: c.source, tone: 'ocean' },
        { label: 'Quy mô GDP', value: c.gdp, sub: 'Số liệu tham chiếu', tone: 'teal' },
        { label: 'Dân số tham chiếu', value: c.pop, sub: 'Địa lí 11', tone: 'amber' },
        { label: 'Đặc trưng nổi bật', value: c.feature, tone: 'neutral' },
      ];
    }

    if (id === 'vietnam-regions-12') {
      const vn = VIETNAM_REGION_METRICS[st.vietnamRegionPreset];
      return [
        { label: 'Vùng kinh tế – xã hội', value: vn.name, sub: 'SGK Địa lí 12', tone: 'ocean' },
        { label: 'Thế mạnh mũi nhọn', value: vn.highlight, tone: 'teal' },
        { label: 'Độ che phủ thực vật', value: `${st.vegetation}%`, sub: 'Phát triển bền vững vùng', tone: 'amber' },
        { label: 'Đặc trưng lãnh thổ', value: vn.focus, tone: 'neutral' },
      ];
    }

    return [
      { label: 'Trạng thái mô hình', value: st.isPlaying ? 'Đang vận hành' : 'Đang tạm dừng', tone: 'ocean' },
      { label: 'Chế độ hiển thị', value: st.viewMode === 'split' ? '2D + 3D' : st.viewMode.toUpperCase(), tone: 'teal' },
      { label: 'Tốc độ mô phỏng', value: `${formatViDecimal(st.speed, 1)}×`, tone: 'amber' },
      { label: 'Đối tượng đang chọn', value: selectedObj?.name ?? 'Mặc định', tone: 'neutral' },
    ];
  }, [st, selectedObj]);

  const isDark = theme === 'dark';

  const getValueTone = (tone: MetricCard['tone']) => {
    if (isDark) {
      switch (tone) {
        case 'ocean':
          return 'text-sky-300';
        case 'teal':
          return 'text-teal-300';
        case 'amber':
          return 'text-amber-300';
        case 'rose':
          return 'text-rose-300';
        default:
          return 'text-white';
      }
    }
    switch (tone) {
      case 'ocean':
        return 'text-[#0B3954]';
      case 'teal':
        return 'text-[#087F73]';
      case 'amber':
        return 'text-amber-700';
      case 'rose':
        return 'text-rose-700';
      default:
        return 'text-[#172B4D]';
    }
  };

  return (
    <section aria-label="Kết quả phân tích trực tiếp" className="min-w-0">
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((m, idx) => (
          <div
            key={`${st.activeSimId}-m-${idx}`}
            className={`min-w-0 rounded-xl border px-3 py-2.5 ${
              isDark
                ? 'border-slate-700 bg-slate-800/90'
                : 'border-[#DCE5F0] bg-[#F5F8FC]'
            }`}
          >
            <div
              className={`text-[15px] font-medium leading-snug ${
                isDark ? 'text-slate-300' : 'text-[#50607A]'
              }`}
            >
              {m.label}
            </div>
            <div
              className={`mt-0.5 break-words font-mono font-bold tabular-nums leading-snug ${
                compact ? 'text-[16px]' : 'text-[17px]'
              } ${getValueTone(m.tone)}`}
            >
              {m.value}
            </div>
            {m.sub && (
              <div
                className={`mt-0.5 break-words text-[13px] leading-snug ${
                  isDark ? 'text-slate-400' : 'text-[#64748B]'
                }`}
              >
                {m.sub}
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
};
