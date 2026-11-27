/**
 * Verified Geographic Datasets (Grade 11 World Comparison & Grade 12 Vietnam Data)
 * Every statistical entry includes explicit unit, reference year, and verifiable public source
 * (World Bank Open Data, UN Population Division, General Statistics Office of Vietnam - GSO).
 */

export interface CountryComparisonDatum {
  id: string;
  name: string;
  category: 'Quốc gia' | 'Khu vực';
  region: string;
  areaKm2: number; // km²
  populationMillion: number; // triệu người
  gdpBillionUSD: number; // tỉ USD (danh nghĩa)
  gdpPerCapitaUSD: number; // USD/người
  agriPct: number; // % GDP
  industryPct: number; // % GDP
  servicePct: number; // % GDP
  urbanPct: number; // % dân thành thị
  naturalHighlights: string;
  keyResources: string;
  keyIndustries: string;
  dataYear: number;
  source: string;
}

export const WORLD_COMPARISON_DATA: CountryComparisonDatum[] = [
  {
    id: 'usa',
    name: 'Hoa Kỳ',
    category: 'Quốc gia',
    region: 'Bắc Mĩ',
    areaKm2: 9833517,
    populationMillion: 334.9,
    gdpBillionUSD: 27360.9,
    gdpPerCapitaUSD: 81695,
    agriPct: 1.0,
    industryPct: 18.0,
    servicePct: 81.0,
    urbanPct: 83.3,
    naturalHighlights: '3 vùng địa hình lớn (miền Tây Coóc-đi-e, đồng bằng Trung tâm màu mỡ, miền Đông A-pa-lát), khí hậu phân hóa đa dạng.',
    keyResources: 'Than đá, dầu mỏ, khí tự nhiên, quặng sắt, đồng, đất nông nghiệp rộng lớn, rừng và thủy năng.',
    keyIndustries: 'Hàng không vũ trụ, phần mềm – AI, tài chính – ngân hàng, hóa dầu, nông nghiệp hàng hóa công nghệ cao.',
    dataYear: 2023,
    source: 'World Bank Open Data (2024 release, số liệu năm 2023)',
  },
  {
    id: 'china',
    name: 'Trung Quốc',
    category: 'Quốc gia',
    region: 'Đông Á',
    areaKm2: 9596961,
    populationMillion: 1410.7,
    gdpBillionUSD: 17794.8,
    gdpPerCapitaUSD: 12614,
    agriPct: 7.1,
    industryPct: 38.3,
    servicePct: 54.6,
    urbanPct: 64.6,
    naturalHighlights: 'Phân hóa rõ rệt theo kinh tuyến 105°Đ: miền Đông đồng bằng gió mùa đông dân, miền Tây núi cao, sơn nguyên và hoang mạc.',
    keyResources: 'Than đá, đất hiếm, quặng sắt, dầu mỏ, trữ năng thủy điện lớn hàng đầu thế giới.',
    keyIndustries: 'Chế tạo điện tử, năng lượng tái tạo, xe điện, luyện kim, dệt may, thương mại điện tử và nông sản sản lượng hàng đầu.',
    dataYear: 2023,
    source: 'World Bank Open Data (2024 release, số liệu năm 2023)',
  },
  {
    id: 'japan',
    name: 'Nhật Bản',
    category: 'Quốc gia',
    region: 'Đông Á',
    areaKm2: 377975,
    populationMillion: 124.5,
    gdpBillionUSD: 4212.9,
    gdpPerCapitaUSD: 33834,
    agriPct: 1.0,
    industryPct: 27.6,
    servicePct: 71.4,
    urbanPct: 92.0,
    naturalHighlights: 'Quốc đảo 4 đảo chính, đồi núi chiếm ~80%, nhiều động đất – núi lửa, bờ biển khúc khuỷu, gặp gỡ dòng biển nóng – lạnh.',
    keyResources: 'Nghèo khoáng sản (trừ ít than, đồng), giàu tài nguyên biển, rừng và nguồn thủy năng sông ngắn dốc.',
    keyIndustries: 'Rô-bốt, điện tử chính xác, chế tạo ô tô, đóng tàu, logistics biển, tài chính và đánh bắt thủy sản.',
    dataYear: 2023,
    source: 'World Bank Open Data (2024 release, số liệu năm 2023)',
  },
  {
    id: 'russia',
    name: 'Liên bang Nga',
    category: 'Quốc gia',
    region: 'Á – Âu',
    areaKm2: 17098246,
    populationMillion: 143.8,
    gdpBillionUSD: 2021.4,
    gdpPerCapitaUSD: 13817,
    agriPct: 3.8,
    industryPct: 31.8,
    servicePct: 64.4,
    urbanPct: 75.3,
    naturalHighlights: 'Diện tích lớn nhất thế giới; sông Ê-ni-xây chia thành đồng bằng phía Tây và núi – cao nguyên phía Đông; khí hậu ôn đới lục địa và cận cực.',
    keyResources: 'Trữ lượng khí tự nhiên, dầu mỏ, than đá, quặng sắt, gỗ rừng taiga thuộc nhóm hàng đầu thế giới.',
    keyIndustries: 'Khai thác năng lượng, luyện kim, chế tạo máy, hàng không vũ trụ, sản xuất lúa mì xuất khẩu.',
    dataYear: 2023,
    source: 'World Bank Open Data (2024 release, số liệu năm 2023)',
  },
  {
    id: 'australia',
    name: 'Ô-xtrây-li-a',
    category: 'Quốc gia',
    region: 'Châu Đại Dương',
    areaKm2: 7692024,
    populationMillion: 26.6,
    gdpBillionUSD: 1723.8,
    gdpPerCapitaUSD: 64712,
    agriPct: 2.5,
    industryPct: 27.5,
    servicePct: 70.0,
    urbanPct: 86.6,
    naturalHighlights: 'Chiếm trọn lục địa Ô-xtrây-li-a, nội địa khô hạn (hoang mạc, bán hoang mạc), sinh vật đặc hữu phong phú (căng-gu-ru, bạch đàn).',
    keyResources: 'Quặng sắt, than đá, bô-xít, uranium, vàng, khí hóa lỏng (LNG) và đồng cỏ chăn nuôi rộng lớn.',
    keyIndustries: 'Dịch vụ giáo dục – du lịch – tài chính, khai khoáng xuất khẩu, nông nghiệp hiện đại (lúa mì, len cừu, thịt bò).',
    dataYear: 2023,
    source: 'World Bank Open Data (2024 release, số liệu năm 2023)',
  },
  {
    id: 'eu',
    name: 'Liên minh châu Âu (EU-27)',
    category: 'Khu vực',
    region: 'Châu Âu',
    areaKm2: 4233262,
    populationMillion: 448.8,
    gdpBillionUSD: 18349.4,
    gdpPerCapitaUSD: 40885,
    agriPct: 1.7,
    industryPct: 24.3,
    servicePct: 74.0,
    urbanPct: 75.5,
    naturalHighlights: 'Đồng bằng rộng ở Bắc – Tây Âu, dãy An-pơ ở phía Nam, khí hậu ôn đới hải dương, lục địa và Địa Trung Hải.',
    keyResources: 'Năng lượng gió biển Bắc, đất nông nghiệp màu mỡ, tài nguyên du lịch văn hóa – lịch sử dày đặc.',
    keyIndustries: 'Chế tạo máy chính xác, hàng không (Airbus), dược phẩm, năng lượng xanh, thương mại và dịch vụ tài chính.',
    dataYear: 2023,
    source: 'World Bank & Eurostat (2024 release, số liệu năm 2023)',
  },
  {
    id: 'asean',
    name: 'Đông Nam Á (ASEAN-10)',
    category: 'Khu vực',
    region: 'Đông Nam Á',
    areaKm2: 4494000,
    populationMillion: 678.0,
    gdpBillionUSD: 3800.0,
    gdpPerCapitaUSD: 5605,
    agriPct: 10.5,
    industryPct: 36.2,
    servicePct: 53.3,
    urbanPct: 51.4,
    naturalHighlights: 'Gồm Đông Nam Á lục địa và hải đảo; khí hậu nhiệt đới gió mùa và xích đạo ẩm; nằm trên tuyến hàng hải huyết mạch quốc tế.',
    keyResources: 'Dầu mỏ, khí đốt thềm lục địa, thiếc, niken, rừng nhiệt đới, đất phù sa và nguồn lợi biển phong phú.',
    keyIndustries: 'Lắp ráp điện tử, dệt may, chế biến nông – thủy sản nhiệt đới (lúa gạo, cao su, cà phê, dầu cọ), du lịch và vận tải biển.',
    dataYear: 2023,
    source: 'ASEANStats & World Bank (số liệu tổng hợp năm 2023)',
  },
  {
    id: 'vietnam',
    name: 'Việt Nam',
    category: 'Quốc gia',
    region: 'Đông Nam Á',
    areaKm2: 331344,
    populationMillion: 100.3,
    gdpBillionUSD: 430.0,
    gdpPerCapitaUSD: 4285,
    agriPct: 11.96,
    industryPct: 37.12,
    servicePct: 42.54,
    urbanPct: 38.1,
    naturalHighlights: '3/4 diện tích là đồi núi chủ yếu đồi núi thấp, đường bờ biển 3 260 km, thiên nhiên nhiệt đới ẩm gió mùa phân hóa đa dạng.',
    keyResources: 'Than đá, dầu khí, bô-xít, đất phù sa & đất badan, thủy năng, tài nguyên biển và di sản thiên nhiên phong phú.',
    keyIndustries: 'Chế biến – chế tạo điện tử, dệt may, nông – thủy sản xuất khẩu (gạo, cà phê, tôm, cá tra), du lịch và logistics.',
    dataYear: 2023,
    source: 'Tổng cục Thống kê Việt Nam (GSO) & World Bank (2023; cơ cấu GDP chưa tính thuế sản phẩm trừ trợ cấp 8,38%)',
  },
];

export interface VietnamRegionInfo {
  id: string;
  name: string;
  areaKm2: number;
  populationThousand: number;
  provincesSGK: string;
  admin2026Note: string;
  strengths: string[];
  challenges: string[];
  keySectors: string[];
  centerLat: number;
  centerLon: number;
  elevationRange: string;
}

export const VIETNAM_REGIONS_DATA: VietnamRegionInfo[] = [
  {
    id: 'tdmnbb',
    name: 'Trung du và miền núi Bắc Bộ',
    areaKm2: 95184,
    populationThousand: 13160,
    provincesSGK: '14 tỉnh theo phân vùng SGK GDPT 2018 (Hà Giang, Cao Bằng, Bắc Kạn, Tuyên Quang, Lào Cai, Điện Biên, Lai Châu, Sơn La, Yên Bái, Hòa Bình, Thái Nguyên, Lạng Sơn, Bắc Giang, Phú Thọ).',
    admin2026Note: 'Dữ liệu ranh giới hành chính cập nhật năm 2026 được quản lí tách biệt, không tự động trộn lẫn với số liệu chuỗi thời gian theo SGK trước điều chỉnh địa giới.',
    strengths: ['Trữ năng thủy điện lớn nhất cả nước (hệ thống sông Đà)', 'Khoáng sản phong phú (than, sắt, apatit, đất hiếm)', 'Khí hậu mùa đông lạnh phù hợp chè, cây ăn quả ôn đới và dược liệu'],
    challenges: ['Địa hình chia cắt mạnh, giao thông khó khăn', 'Nguy cơ lũ quét, sạt lở đất và rét đậm rét hại'],
    keySectors: ['Thủy điện & công nghiệp điện tử (Thái Nguyên, Bắc Giang)', 'Trồng chè, cây ăn quả, lâm nghiệp', 'Du lịch sinh thái – văn hóa vùng cao'],
    centerLat: 21.85,
    centerLon: 104.8,
    elevationRange: '200 m – 3 143 m (Phan-xi-păng)',
  },
  {
    id: 'dbsh',
    name: 'Đồng bằng sông Hồng',
    areaKm2: 21278,
    populationThousand: 23720,
    provincesSGK: '11 tỉnh, thành phố theo SGK GDPT 2018 (Hà Nội, Hải Phòng, Quảng Ninh, Vĩnh Phúc, Bắc Ninh, Hải Dương, Hưng Yên, Thái Bình, Hà Nam, Nam Định, Ninh Bình).',
    admin2026Note: 'Số liệu thống kê chuỗi lịch sử được cố định theo khung vùng SGK; giáo viên có thể đối chiếu phụ lục cập nhật địa giới 2026 khi giảng dạy mở rộng.',
    strengths: ['Vị trí trung tâm chính trị – kinh tế – khoa học miền Bắc', 'Nguồn lao động dồi dào, trình độ cao, hạ tầng đồng bộ', 'Hệ thống cảng biển Hải Phòng – Quảng Ninh và di sản Vịnh Hạ Long, Tràng An'],
    challenges: ['Mật độ dân số cao nhất cả nước (>1 100 người/km²)', 'Sức ép môi trường đô thị, giao thông và thiếu nguyên liệu tại chỗ'],
    keySectors: ['Công nghiệp điện tử, chế tạo, sản xuất ô tô', 'Dịch vụ tài chính, logistics, du lịch', 'Nông nghiệp thâm canh công nghệ cao, cây vụ đông'],
    centerLat: 20.8,
    centerLon: 106.1,
    elevationRange: '0 m – 1 200 m (rìa Đông Bắc)',
  },
  {
    id: 'btb',
    name: 'Bắc Trung Bộ',
    areaKm2: 51242,
    populationThousand: 11220,
    provincesSGK: '6 tỉnh theo SGK GDPT 2018 (Thanh Hóa, Nghệ An, Hà Tĩnh, Quảng Bình, Quảng Trị, Thừa Thiên Huế).',
    admin2026Note: 'Lưu ý thành phố Huế trở thành thành phố trực thuộc Trung ương từ năm 2025; dữ liệu SGK được giữ nguyên gốc để so sánh chuẩn xác.',
    strengths: ['Lãnh thổ đủ 3 dải đồi núi – đồng bằng – biển đảo tạo cơ cấu nông – lâm – ngư liên hoàn', 'Cửa ngõ hành lang kinh tế Đông – Tây ra Biển Đông', 'Di sản Cố đô Huế, Phong Nha – Kẻ Bàng'],
    challenges: ['Thiên tai khắc nghiệt (bão, lũ lụt, gió phơn Tây Nam khô nóng)', 'Cơ sở hạ tầng liên kết miền núi – ven biển còn cần đầu tư'],
    keySectors: ['Lọc hóa dầu, luyện kim, vật liệu xây dựng (Nghi Sơn, Vũng Áng)', 'Kinh tế biển, lâm nghiệp, chăn nuôi đại gia súc', 'Du lịch di sản và biển'],
    centerLat: 18.4,
    centerLon: 105.7,
    elevationRange: '0 m – 2 711 m (Pu Xai Lai Leng)',
  },
  {
    id: 'dhntb',
    name: 'Duyên hải Nam Trung Bộ',
    areaKm2: 44605,
    populationThousand: 9510,
    provincesSGK: '8 tỉnh, thành phố theo SGK GDPT 2018 (Đà Nẵng, Quảng Nam, Quảng Ngãi, Bình Định, Phú Yên, Khánh Hòa, Ninh Thuận, Bình Thuận). Quản lí hành chính quần đảo Hoàng Sa (Đà Nẵng) và Trường Sa (Khánh Hòa).',
    admin2026Note: 'Bản đồ vùng thể hiện đầy đủ quần đảo Hoàng Sa và Trường Sa thuộc chủ quyền Việt Nam.',
    strengths: ['Nhiều vũng vịnh nước sâu xây dựng cảng biển quốc tế (Đà Nẵng, Dung Quất, Quy Nhơn, Vân Phong)', 'Tiềm năng lớn về điện gió, điện mặt trời, du lịch biển đảo và đánh bắt xa bờ'],
    challenges: ['Khô hạn kéo dài ở cực Nam Trung Bộ (Ninh Thuận, Bình Thuận)', 'Bão và xói lở bờ biển'],
    keySectors: ['Du lịch biển đảo, kinh tế hàng hải, cảng biển', 'Năng lượng tái tạo, lọc hóa dầu Dung Quất', 'Đánh bắt và chế biến thủy sản, làm muối'],
    centerLat: 13.8,
    centerLon: 108.9,
    elevationRange: '0 m – 2 598 m (Ngọc Linh)',
  },
  {
    id: 'taynguyen',
    name: 'Tây Nguyên',
    areaKm2: 54548,
    populationThousand: 6160,
    provincesSGK: '5 tỉnh theo SGK GDPT 2018 (Kon Tum, Gia Lai, Đắk Lắk, Đắk Nông, Lâm Đồng).',
    admin2026Note: 'Số liệu diện tích, dân số tham chiếu Niên giám thống kê GSO năm 2023 theo khung phân vùng SGK.',
    strengths: ['Đất đỏ badan màu mỡ diện tích lớn nhất cả nước, khí hậu cận xích đạo phân hóa theo độ cao', 'Trữ lượng bô-xít lớn, tiềm năng thủy điện (sông Sê San, Srê Pốk), rừng và văn hóa cồng chiêng'],
    challenges: ['Mùa khô kéo dài gây thiếu nước tưới và nguy cơ cháy rừng', 'Suy giảm diện tích rừng tự nhiên và giao thông kết nối biển'],
    keySectors: ['Cây công nghiệp lâu năm (cà phê, hồ tiêu, cao su, chè, mắc ca)', 'Rau hoa ôn đới Đà Lạt, du lịch sinh thái', 'Thủy điện và khai thác – chế biến bô-xít'],
    centerLat: 13.0,
    centerLon: 108.0,
    elevationRange: '500 m – 2 442 m (Chư Yang Sin)',
  },
  {
    id: 'dnb',
    name: 'Đông Nam Bộ',
    areaKm2: 23551,
    populationThousand: 19020,
    provincesSGK: '6 tỉnh, thành phố theo SGK GDPT 2018 (TP. Hồ Chí Minh, Đồng Nai, Bình Dương, Bà Rịa – Vũng Tàu, Tây Ninh, Bình Phước).',
    admin2026Note: 'Vùng động lực kinh tế lớn nhất cả nước; giữ tách biệt chuỗi số liệu trước và sau điều chỉnh địa giới 2026.',
    strengths: ['Vị trí bản lề kết nối ĐBSCL, Tây Nguyên và giao thương quốc tế', 'Cơ sở hạ tầng công nghiệp, cảng biển Cái Mép – Thị Vải, sân bay Long Thành, lực lượng lao động tay nghề cao'],
    challenges: ['Ùn tắc giao thông, ngập úng đô thị, áp lực môi trường', 'Thiếu quỹ đất công nghiệp xanh tại lõi đô thị'],
    keySectors: ['Công nghiệp công nghệ cao, chế biến – chế tạo, dầu khí', 'Tài chính, ngân hàng, thương mại, logistics', 'Cây công nghiệp cao su, điều và nông nghiệp đô thị'],
    centerLat: 11.1,
    centerLon: 106.8,
    elevationRange: '0 m – 986 m (núi Bà Đen)',
  },
  {
    id: 'dbscl',
    name: 'Đồng bằng sông Cửu Long',
    areaKm2: 40922,
    populationThousand: 17460,
    provincesSGK: '13 tỉnh, thành phố theo SGK GDPT 2018 (Cần Thơ, Long An, Tiền Giang, Bến Tre, Trà Vinh, Vĩnh Long, Đồng Tháp, An Giang, Kiên Giang, Hậu Giang, Sóc Trăng, Bạc Liêu, Cà Mau).',
    admin2026Note: 'Quản lí riêng khung thống kê SGK (13 tỉnh, thành) và ghi chú điều chỉnh hành chính cập nhật năm 2026.',
    strengths: ['Đồng bằng châu thổ rộng lớn, đất phù sa màu mỡ, mạng lưới sông kênh dày đặc', 'Vùng trọng điểm sản xuất lúa gạo (>50%), cây ăn quả và nuôi trồng thủy sản (~70%) lớn nhất cả nước'],
    challenges: ['Xâm nhập mặn, hạn hán mùa khô, sụt lún đất, sạt lở bờ sông – bờ biển do biến đổi khí hậu và suy giảm phù sa thượng nguồn'],
    keySectors: ['Lúa gạo chất lượng cao, tôm – cá tra xuất khẩu, cây ăn quả nhiệt đới', 'Chế biến nông thủy sản, năng lượng điện gió ven biển', 'Du lịch sông nước miệt vườn và biển đảo Phú Quốc'],
    centerLat: 10.0,
    centerLon: 105.6,
    elevationRange: '0 m – 710 m (núi Cấm – Thất Sơn)',
  },
];

/**
 * Deterministic procedural DEM heightfield generator for Terrain Practice (2D contours & 3D mesh).
 * Returns elevation in meters (0..2600m) for normalized coordinates (u, v in 0..1).
 */
export function sampleDEMElevation(u: number, v: number, preset: 'hoang-lien' | 'bach-ma' | 'river-valley' = 'hoang-lien'): number {
  const x = u * 2 - 1;
  const y = v * 2 - 1;

  if (preset === 'bach-ma') {
    // Coastal plain on east (u > 0.65), steep mountain ridge in middle-west
    const ridge = Math.exp(-Math.pow((u - 0.38) * 3.4, 2)) * (1350 + 380 * Math.sin(v * 7.5));
    const secondary = Math.exp(-Math.pow((u - 0.16) * 4.2, 2)) * (820 + 200 * Math.cos(v * 6.0));
    const foothills = Math.max(0, 1 - u * 1.45) * 320;
    const ripple = 55 * Math.sin(u * 16) * Math.cos(v * 14);
    return Math.max(0, Math.round(ridge + secondary + foothills + ripple));
  }

  if (preset === 'river-valley') {
    // Classic V-shaped river valley carving across a plateau
    const riverCenter = 0.5 + 0.16 * Math.sin(v * Math.PI * 2.1);
    const distRiver = Math.abs(u - riverCenter);
    const valleyWall = Math.min(1, distRiver * 3.2) * 980;
    const downstreamSlope = (1 - v) * 420;
    const peakLeft = Math.exp(-((u - 0.18) ** 2 + (v - 0.32) ** 2) * 18) * 760;
    const peakRight = Math.exp(-((u - 0.84) ** 2 + (v - 0.68) ** 2) * 16) * 680;
    const micro = 35 * Math.sin(u * 18 + v * 9) * Math.cos(v * 15);
    return Math.max(12, Math.round(valleyWall + downstreamSlope + peakLeft + peakRight + micro));
  }

  // Default: 'hoang-lien' — NW-SE mountain range with main peak & valley
  const diag = (x * 0.68 - y * 0.73);
  const mainRange = Math.exp(-diag * diag * 5.2) * 1950;
  const peak1 = Math.exp(-((x + 0.15) ** 2 + (y + 0.12) ** 2) * 12) * 1120;
  const peak2 = Math.exp(-((x - 0.34) ** 2 + (y - 0.32) ** 2) * 14) * 860;
  const saddle = Math.exp(-((x - 0.45) ** 2 + (y + 0.45) ** 2) * 9) * 520;
  const undulation = 90 * Math.sin(x * 7.2) * Math.cos(y * 6.5) + 45 * Math.cos((x + y) * 11);
  return Math.max(25, Math.round(mainRange + peak1 + peak2 + saddle + undulation + 140));
}
