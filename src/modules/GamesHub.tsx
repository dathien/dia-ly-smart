import React, { useEffect, useMemo, useState } from 'react';
import { Award, CheckCircle2, Compass, Gamepad2, RotateCcw, Trophy, XCircle } from 'lucide-react';
import { db } from '../core/db';
import { GameScoreRecord } from '../core/types';

type Difficulty = 'Dễ' | 'Trung bình' | 'Khó';

interface GameQuestion {
  prompt: string;
  visualCue?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  difficulty: Difficulty;
}

interface GeoGameDef {
  id: string;
  number: number;
  title: string;
  category: string;
  shortDesc: string;
  questions: GameQuestion[];
}

const GEO_GAMES: GeoGameDef[] = [
  {
    id: 'coord-challenge',
    number: 1,
    title: 'Thử thách Tọa độ Địa lí',
    category: 'Bản đồ & Kinh vĩ tuyến',
    shortDesc: 'Xác định bán cầu, điểm cực Việt Nam và tọa độ các thành phố lớn.',
    questions: [
      {
        prompt: 'Điểm có tọa độ (21°02′B, 105°51′Đ) nằm ở bán cầu nào?',
        visualCue: '📍 21°02′B · 105°51′Đ (Hà Nội)',
        options: ['Bán cầu Bắc và bán cầu Đông', 'Bán cầu Nam và bán cầu Đông', 'Bán cầu Bắc và bán cầu Tây', 'Bán cầu Nam và bán cầu Tây'],
        correctIndex: 0,
        explanation: 'Vĩ độ Bắc (B) thuộc bán cầu Bắc; kinh độ Đông (Đ) thuộc bán cầu Đông.',
        difficulty: 'Dễ',
      },
      {
        prompt: 'Điểm cực Bắc trên đất liền của Việt Nam (23°23′B) thuộc tỉnh nào (theo SGK)?',
        visualCue: '🧭 Điểm cực Bắc Việt Nam',
        options: ['Lạng Sơn', 'Hà Giang', 'Cao Bằng', 'Lào Cai'],
        correctIndex: 1,
        explanation: 'Điểm cực Bắc trên đất liền của Việt Nam nằm tại xã Lũng Cú, huyện Đồng Văn, tỉnh Hà Giang (23°23′B).',
        difficulty: 'Dễ',
      },
      {
        prompt: 'Điểm cực Đông trên đất liền Việt Nam (109°24′Đ) nằm ở mũi Đôi thuộc tỉnh nào?',
        visualCue: '🌅 Nơi đón ánh bình minh sớm trên đất liền',
        options: ['Phú Yên', 'Khánh Hòa', 'Bình Định', 'Ninh Thuận'],
        correctIndex: 1,
        explanation: 'Mũi Đôi (bán đảo Hòn Gốm, huyện Vạn Ninh, tỉnh Khánh Hòa) có kinh độ 109°24′Đ là điểm cực Đông trên đất liền nước ta.',
        difficulty: 'Trung bình',
      },
      {
        prompt: 'Từ vĩ độ 8°34′B đến 23°23′B, lãnh thổ đất liền Việt Nam kéo dài gần bao nhiêu độ vĩ tuyến?',
        visualCue: '📐 23°23′B − 8°34′B',
        options: ['Gần 10 độ vĩ tuyến', 'Gần 15 độ vĩ tuyến', 'Gần 20 độ vĩ tuyến', 'Gần 7 độ vĩ tuyến'],
        correctIndex: 1,
        explanation: '23°23′ − 8°34′ = 14°49′, tức gần 15 độ vĩ tuyến, tạo sự phân hóa khí hậu rõ rệt từ Bắc vào Nam.',
        difficulty: 'Khó',
      },
    ],
  },
  {
    id: 'find-country',
    number: 2,
    title: 'Tìm Quốc gia trên Bản đồ Thế giới',
    category: 'Địa lí 11',
    shortDesc: 'Nhận diện vị trí, hình dạng lãnh thổ và đặc điểm địa lí của các quốc gia lớn.',
    questions: [
      {
        prompt: 'Quốc gia nào có diện tích lớn nhất thế giới, trải dài trên cả hai châu lục Á và Âu?',
        visualCue: '🌍 Diện tích ~17,1 triệu km²',
        options: ['Ca-na-đa', 'Trung Quốc', 'Liên bang Nga', 'Hoa Kỳ'],
        correctIndex: 2,
        explanation: 'Liên bang Nga có diện tích khoảng 17,1 triệu km², lớn nhất thế giới, trải dài qua 11 múi giờ.',
        difficulty: 'Dễ',
      },
      {
        prompt: 'Quốc gia nào là quốc đảo gồm 4 đảo lớn (Hô-cai-đô, Hôn-su, Xi-cô-cư, Kiu-xiu) nằm ở Đông Á?',
        visualCue: '🗾 Vòng cung đảo Thái Bình Dương',
        options: ['Phi-líp-pin', 'Nhật Bản', 'In-đô-nê-xi-a', 'Niu Di-lân'],
        correctIndex: 1,
        explanation: 'Nhật Bản là quốc đảo Đông Á với 4 đảo chính chiếm phần lớn diện tích lãnh thổ.',
        difficulty: 'Dễ',
      },
      {
        prompt: 'Quốc gia nào chiếm trọn một lục địa ở Nam bán cầu với loài thú có túi đặc hữu?',
        visualCue: '🦘 Nam bán cầu · Ấn Độ Dương & Thái Bình Dương',
        options: ['Bra-xin', 'Nam Phi', 'Ô-xtrây-li-a', 'Ác-hen-ti-na'],
        correctIndex: 2,
        explanation: 'Ô-xtrây-li-a là quốc gia duy nhất chiếm trọn một lục địa và nằm hoàn toàn ở Nam bán cầu.',
        difficulty: 'Trung bình',
      },
      {
        prompt: 'Ranh giới tự nhiên phân chia rõ miền Đông (đồng bằng gió mùa) và miền Tây (núi cao, hoang mạc) của Trung Quốc gần với kinh tuyến nào?',
        visualCue: '🗺️ Phân hóa Đông – Tây Trung Quốc',
        options: ['Kinh tuyến 90°Đ', 'Kinh tuyến 105°Đ', 'Kinh tuyến 120°Đ', 'Kinh tuyến 75°Đ'],
        correctIndex: 1,
        explanation: 'Kinh tuyến 105°Đ chia Trung Quốc thành miền Đông (đồng bằng châu thổ phì nhiêu, đông dân) và miền Tây (núi cao, sơn nguyên, hoang mạc).',
        difficulty: 'Khó',
      },
    ],
  },
  {
    id: 'country-capital',
    number: 3,
    title: 'Ghép Quốc gia – Thủ đô',
    category: 'Địa lí Thế giới & Đông Nam Á',
    shortDesc: 'Thử trí nhớ nhanh về thủ đô các quốc gia trọng điểm trong Địa lí 11.',
    questions: [
      {
        prompt: 'Thủ đô của Ô-xtrây-li-a là thành phố nào?',
        visualCue: '🏛️ Đừng nhầm với thành phố đông dân nhất!',
        options: ['Xít-ni (Sydney)', 'Men-bơn (Melbourne)', 'Can-bê-ra (Canberra)', 'Pớt (Perth)'],
        correctIndex: 2,
        explanation: 'Can-bê-ra (Canberra) là thủ đô được quy hoạch của Ô-xtrây-li-a, còn Xít-ni và Men-bơn là hai đô thị kinh tế lớn nhất.',
        difficulty: 'Dễ',
      },
      {
        prompt: 'Thủ đô của Bra-xin (Mĩ La-tinh) là thành phố nào?',
        visualCue: '🏛️ Thành phố nội địa vùng cao nguyên',
        options: ['Ri-ô đê Gia-nê-rô', 'Xao Pao-lô', 'Bra-xi-li-a (Brasília)', 'Bu-ê-nốt Ai-rét'],
        correctIndex: 2,
        explanation: 'Bra-xi-li-a là thủ đô hành chính của Bra-xin từ năm 1960.',
        difficulty: 'Trung bình',
      },
      {
        prompt: 'Thủ đô của Cộng hòa Nam Phi về mặt hành chính (nơi đặt Chính phủ) là thành phố nào?',
        visualCue: '🌍 Nam Phi có 3 thủ đô chức năng',
        options: ['Prê-tô-ri-a (Pretoria)', 'Giô-han-ne-xbớc', 'Đớc-ban', 'Kê-nia'],
        correctIndex: 0,
        explanation: 'Nam Phi có 3 thủ đô: Prê-tô-ri-a (hành chính), Kếp Tao (lập pháp) và Blôm-phôn-ten (tư pháp).',
        difficulty: 'Khó',
      },
      {
        prompt: 'Thủ đô của Hoa Kỳ nằm ở đặc khu nào bên bờ Đông?',
        visualCue: '🇺🇸 Đặc khu Columbia',
        options: ['Niu Oóc', 'Oa-sinh-tơn D.C.', 'Lốt An-giơ-lét', 'Si-ca-gô'],
        correctIndex: 1,
        explanation: 'Oa-sinh-tơn D.C. (Washington, D.C.) là thủ đô của Hợp chúng quốc Hoa Kỳ.',
        difficulty: 'Dễ',
      },
    ],
  },
  {
    id: 'landform-id',
    number: 4,
    title: 'Nhận diện Dạng Địa hình',
    category: 'Thạch quyển & Địa lí 10–12',
    shortDesc: 'Phân biệt địa lũy, địa hào, uốn nếp, thung lũng chữ V, cao nguyên badan và đồng bằng châu thổ.',
    questions: [
      {
        prompt: 'Khi vận động kiến tạo tạo ra các đứt gãy làm một khối đá cứng trồi nâng lên cao ở giữa hai khối sụt xuống, dạng địa hình nâng lên đó gọi là gì?',
        visualCue: '⛰️ Đứt gãy kiến tạo ở đá cứng',
        options: ['Địa hào', 'Địa lũy', 'Nếp lồi', 'Cồn cát'],
        correctIndex: 1,
        explanation: 'Phần nâng lên giữa các đứt gãy tạo thành địa lũy (ví dụ dãy Con Voi), còn phần sụt xuống tạo thành địa hào (như thung lũng sông Hồng, biển Đỏ).',
        difficulty: 'Dễ',
      },
      {
        prompt: 'Ở Việt Nam, dãy núi nào cao nhất cả nước với đỉnh Phan-xi-păng cao 3 143 m và hướng Tây Bắc – Đông Nam?',
        visualCue: '🏔️ Đỉnh cao 3 143 m',
        options: ['Dãy Trường Sơn Bắc', 'Dãy Hoàng Liên Sơn', 'Dãy Bạch Mã', 'Dãy Đông Triều'],
        correctIndex: 1,
        explanation: 'Dãy Hoàng Liên Sơn ở vùng núi Tây Bắc có đỉnh Phan-xi-păng (3 143 m) là "nóc nhà Đông Dương".',
        difficulty: 'Dễ',
      },
      {
        prompt: 'Các đường đồng mức trên bản đồ địa hình xếp càng sát nhau chứng tỏ điều gì?',
        visualCue: '〰️ Thực hành đọc bản đồ đồng mức',
        options: ['Địa hình càng bằng phẳng', 'Sườn địa hình càng dốc', 'Độ cao tuyệt đối bằng 0 m', 'Có dòng sông chảy qua'],
        correctIndex: 1,
        explanation: 'Cùng khoảng cao đều, khoảng cách ngang giữa các đường đồng mức càng nhỏ thì độ dốc sườn càng lớn.',
        difficulty: 'Trung bình',
      },
      {
        prompt: 'Bốn cánh cung núi lớn (Sông Gâm, Ngân Sơn, Bắc Sơn, Đông Triều) là đặc trưng của vùng núi nào?',
        visualCue: '🗺️ Chụm lại ở Tam Đảo, mở rộng về Bắc và Đông',
        options: ['Tây Bắc', 'Đông Bắc', 'Trường Sơn Bắc', 'Trường Sơn Nam'],
        correctIndex: 1,
        explanation: 'Vùng núi Đông Bắc (tả ngạn sông Hồng) nổi bật với 4 cánh cung lớn chụm ở Tam Đảo, mở ra hướng đón gió mùa Đông Bắc.',
        difficulty: 'Khó',
      },
    ],
  },
  {
    id: 'earth-structure',
    number: 5,
    title: 'Khám phá Cấu tạo Trái Đất',
    category: 'Địa lí 10 · Chương 2',
    shortDesc: 'Kiểm tra hiểu biết về Vỏ, Manti, Nhân ngoài, Nhân trong và Thạch quyển.',
    questions: [
      {
        prompt: 'Lớp nào chiếm trên 80% thể tích của Trái Đất?',
        visualCue: '🌋 Độ sâu tới ~2 900 km',
        options: ['Vỏ Trái Đất', 'Lớp Manti (Bao Manti)', 'Nhân ngoài', 'Nhân trong'],
        correctIndex: 1,
        explanation: 'Lớp Manti kéo dài từ dưới vỏ Trái Đất tới độ sâu ~2 900 km và chiếm hơn 80% thể tích Trái Đất.',
        difficulty: 'Dễ',
      },
      {
        prompt: 'Thạch quyển bao gồm những thành phần nào?',
        visualCue: '🪨 Phân biệt theo tính chất cơ học',
        options: ['Chỉ gồm Vỏ Trái Đất', 'Vỏ Trái Đất và phần trên cùng cứng của lớp Manti', 'Toàn bộ lớp Manti và Nhân ngoài', 'Chỉ gồm lớp vỏ lục địa'],
        correctIndex: 1,
        explanation: 'Thạch quyển gồm toàn bộ Vỏ Trái Đất và phần cứng phía trên cùng của lớp Manti (nằm trên quyển mềm quánh dẻo).',
        difficulty: 'Trung bình',
      },
      {
        prompt: 'Lớp nào của Trái Đất tồn tại ở trạng thái lỏng (sắt – niken nóng chảy), góp phần tạo nên từ trường Trái Đất?',
        visualCue: '🧲 Độ sâu 2 900 – 5 100 km',
        options: ['Vỏ đại dương', 'Nhân ngoài', 'Nhân trong', 'Manti dưới'],
        correctIndex: 1,
        explanation: 'Nhân ngoài ở trạng thái lỏng, dòng đối lưu kim loại nóng chảy trong nhân ngoài sinh ra từ trường Trái Đất.',
        difficulty: 'Trung bình',
      },
      {
        prompt: 'Loại đá nào cấu tạo chủ yếu nên lớp vỏ đại dương có tỉ trọng lớn (~3,0 g/cm³)?',
        visualCue: '🌊 Dày 5–10 km dưới đáy đại dương',
        options: ['Đá badan', 'Đá granit', 'Đá vôi', 'Đá cát kết'],
        correctIndex: 0,
        explanation: 'Vỏ đại dương mỏng hơn vỏ lục địa nhưng nặng hơn vì cấu tạo chủ yếu từ đá badan (không có tầng granit dày như vỏ lục địa).',
        difficulty: 'Khó',
      },
    ],
  },
  {
    id: 'timezone-challenge',
    number: 6,
    title: 'Thử thách Múi giờ Quốc tế',
    category: 'Địa lí 10 · Chuyển động Trái Đất',
    shortDesc: 'Tính nhanh giờ giữa Hà Nội (+7), Luân Đôn (0), Tô-ky-ô (+9) và Niu Oóc (−5).',
    questions: [
      {
        prompt: 'Mỗi múi giờ tiêu chuẩn trên Trái Đất rộng bao nhiêu độ kinh tuyến?',
        visualCue: '🕒 360° / 24 múi giờ',
        options: ['10° kinh tuyến', '15° kinh tuyến', '24° kinh tuyến', '30° kinh tuyến'],
        correctIndex: 1,
        explanation: 'Trái Đất hình cầu 360° chia thành 24 múi giờ → mỗi múi rộng 15° kinh tuyến.',
        difficulty: 'Dễ',
      },
      {
        prompt: 'Khi tại Việt Nam (UTC+7) là 20 giờ ngày 10/10, tại Luân Đôn (UTC+0) là mấy giờ?',
        visualCue: '🇬🇧 Luân Đôn ở phía Tây Việt Nam 7 múi giờ',
        options: ['13 giờ ngày 10/10', '3 giờ ngày 11/10', '12 giờ ngày 10/10', '15 giờ ngày 10/10'],
        correctIndex: 0,
        explanation: '20 − 7 = 13 giờ cùng ngày 10/10.',
        difficulty: 'Dễ',
      },
      {
        prompt: 'Một trận bóng đá bắt đầu lúc 19 giờ ngày 15/6 tại Tô-ky-ô (UTC+9). Ở Hà Nội (UTC+7) xem trực tiếp lúc mấy giờ?',
        visualCue: '🇯🇵 UTC+9 → 🇻🇳 UTC+7',
        options: ['21 giờ ngày 15/6', '17 giờ ngày 15/6', '18 giờ ngày 15/6', '16 giờ ngày 15/6'],
        correctIndex: 1,
        explanation: 'Hà Nội đi sau Tô-ky-ô 2 giờ: 19 − 2 = 17 giờ ngày 15/6.',
        difficulty: 'Trung bình',
      },
      {
        prompt: 'Khi tại Hà Nội (UTC+7) là 08 giờ sáng ngày 01/05, tại Niu Oóc (giờ chuẩn UTC−5) là mấy giờ ngày nào?',
        visualCue: '🇻🇳 +7 → 🇺🇸 −5 (chênh 12 giờ)',
        options: ['20 giờ ngày 30/04', '20 giờ ngày 01/05', '12 giờ ngày 01/05', '04 giờ ngày 30/04'],
        correctIndex: 0,
        explanation: '8 + (−5 − 7) = 8 − 12 = −4 → −4 + 24 = 20 giờ ngày hôm trước (30/04).',
        difficulty: 'Khó',
      },
    ],
  },
  {
    id: 'wind-types',
    number: 7,
    title: 'Nhận diện các Loại Gió',
    category: 'Khí quyển · Địa lí 10',
    shortDesc: 'Phân biệt gió Tín phong, Tây ôn đới, gió mùa, gió biển – đất và hiệu ứng phơn.',
    questions: [
      {
        prompt: 'Loại gió hành tinh nào thổi quanh năm từ áp cao cận chí tuyến về áp thấp Xích đạo?',
        visualCue: '💨 Đai 30° → 0°',
        options: ['Gió Tây ôn đới', 'Gió Mậu dịch (Tín phong)', 'Gió Đông cực', 'Gió phơn'],
        correctIndex: 1,
        explanation: 'Gió Tín phong (Mậu dịch) thổi đều đặn quanh năm từ áp cao cận chí tuyến về áp thấp Xích đạo, hướng Đông Bắc ở Bắc bán cầu.',
        difficulty: 'Dễ',
      },
      {
        prompt: 'Vào ban ngày ở vùng ven biển, gió thường thổi theo hướng nào?',
        visualCue: '🏖️ Ban ngày đất liền nóng nhanh hơn biển',
        options: ['Từ biển vào đất liền (gió biển)', 'Từ đất liền ra biển (gió đất)', 'Không có gió', 'Luôn thổi từ Bắc xuống Nam'],
        correctIndex: 0,
        explanation: 'Ban ngày đất liền hấp thụ nhiệt nhanh tạo áp thấp, biển mát hơn tạo áp cao nên gió biển thổi từ biển vào đất liền.',
        difficulty: 'Dễ',
      },
      {
        prompt: 'Tính chất khô và nóng của gió Tây Nam đầu mùa hạ ở Bắc Trung Bộ Việt Nam là hệ quả của hiện tượng nào?',
        visualCue: '⛰️ Vượt dãy Trường Sơn',
        options: ['Hiệu ứng gió phơn vượt núi', 'Dòng biển lạnh ven bờ', 'Gió Đông cực tràn xuống', 'Hoạt động của bão biển'],
        correctIndex: 0,
        explanation: 'Gió Tây Nam ẩm gây mưa sườn Tây Trường Sơn rồi vượt đỉnh sang sườn Đông (Bắc Trung Bộ) trở nên khô nóng (hiệu ứng phơn).',
        difficulty: 'Trung bình',
      },
      {
        prompt: 'Nhờ lực Cô-ri-ô-lít ở Bắc bán cầu, gió Tây ôn đới thổi từ áp cao cận chí tuyến lên áp thấp ôn đới có hướng chính là gì?',
        visualCue: '🧭 Lệch về bên phải hướng chuyển động ở BBC',
        options: ['Tây Nam', 'Đông Bắc', 'Tây Bắc', 'Đông Nam'],
        correctIndex: 0,
        explanation: 'Từ 30°B lên 60°B (hướng Bắc) bị lực Cô-ri-ô-lít làm lệch về bên phải thành hướng Tây Nam.',
        difficulty: 'Khó',
      },
    ],
  },
  {
    id: 'water-cycle-game',
    number: 8,
    title: 'Sắp xếp Vòng tuần hoàn Nước',
    category: 'Thủy quyển · Địa lí 10',
    shortDesc: 'Hiểu đúng trình tự các khâu của vòng tuần hoàn nước lớn và cân bằng nước.',
    questions: [
      {
        prompt: 'Trình tự đúng các khâu chính của vòng tuần hoàn nước lớn trên Trái Đất là gì?',
        visualCue: '💧 Đại dương → Khí quyển → Lục địa → Đại dương',
        options: [
          'Bốc hơi → Ngưng tụ tạo mây → Gió đưa vào lục địa & mưa → Dòng chảy mặt, nước ngầm về biển',
          'Mưa → Bốc hơi → Dòng chảy mặt → Ngưng tụ',
          'Thấm ngầm → Bốc hơi → Mưa → Ngưng tụ',
          'Bốc hơi → Dòng chảy mặt → Mưa → Ngưng tụ',
        ],
        correctIndex: 0,
        explanation: 'Bức xạ Mặt Trời làm nước bốc hơi, lên cao ngưng tụ thành mây, theo gió vào lục địa rơi thành mưa rồi chảy tràn và thấm ngầm về đại dương.',
        difficulty: 'Dễ',
      },
      {
        prompt: 'Nguồn năng lượng chủ yếu thúc đẩy quá trình bốc hơi mở đầu vòng tuần hoàn nước là gì?',
        visualCue: '☀️ Động lực của vòng tuần hoàn nước',
        options: ['Năng lượng bức xạ Mặt Trời', 'Năng lượng địa nhiệt trong nhân Trái Đất', 'Lực hút của Mặt Trăng', 'Hoạt động núi lửa'],
        correctIndex: 0,
        explanation: 'Bức xạ Mặt Trời cung cấp nhiệt làm nước ở đại dương, sông hồ và thực vật bốc hơi vào khí quyển.',
        difficulty: 'Dễ',
      },
      {
        prompt: 'Vòng tuần hoàn nước nhỏ khác vòng tuần hoàn nước lớn ở điểm nào?',
        visualCue: '🌊 Chỉ diễn ra trên phạm vi đại dương',
        options: ['Chỉ gồm 2 khâu bốc hơi và mưa rơi ngay trên biển', 'Có thêm khâu dòng chảy mặt và nước ngầm', 'Chỉ xảy ra ở vùng cực đóng băng', 'Không có quá trình ngưng tụ'],
        correctIndex: 0,
        explanation: 'Vòng tuần hoàn nhỏ chỉ gồm bốc hơi từ biển – ngưng tụ – mưa rơi trở lại biển, không có khâu vận chuyển ẩm vào đất liền.',
        difficulty: 'Trung bình',
      },
      {
        prompt: 'Biện pháp nào giúp tăng lượng nước thấm bổ cập tầng nước ngầm và giảm ngập úng đô thị hiệu quả?',
        visualCue: '🌳 Cân bằng nước lục địa',
        options: ['Tăng không gian cây xanh, hồ điều hòa và vật liệu thấm nước', 'Bê tông hóa toàn bộ vỉa hè và san lấp hồ ao', 'Phá rừng đầu nguồn để tăng tốc độ chảy tràn', 'Xả nước mưa trực tiếp qua kênh hẹp'],
        correctIndex: 0,
        explanation: 'Cây xanh, đất trống và vật liệu thấm giúp giữ nước mưa, giảm đỉnh dòng chảy mặt và bổ cập tầng nước ngầm.',
        difficulty: 'Khó',
      },
    ],
  },
  {
    id: 'river-systems',
    number: 9,
    title: 'Nhận diện Hệ thống Sông',
    category: 'Thủy quyển & Sông ngòi Việt Nam',
    shortDesc: 'Gắn đặc điểm chế độ nước, mùa lũ và vai trò kinh tế với các hệ thống sông lớn.',
    questions: [
      {
        prompt: 'Hệ thống sông nào ở Việt Nam có mạng lưới sông hình nan quạt dễ gây lũ lên nhanh khi mưa lớn tập trung?',
        visualCue: '🏞️ Sông Đà, sông Thao, sông Lô hợp lưu',
        options: ['Hệ thống sông Hồng', 'Hệ thống sông Mê Công', 'Hệ thống sông Đồng Nai', 'Hệ thống sông Thu Bồn'],
        correctIndex: 0,
        explanation: 'Các phụ lưu lớn (sông Đà, sông Lô) hội tụ tại Việt Trì tạo dạng nan quạt khiến nước lũ hệ thống sông Hồng dồn nhanh về hạ lưu.',
        difficulty: 'Dễ',
      },
      {
        prompt: 'Sông ngòi ở Trung Bộ Việt Nam có mùa lũ chậm dần sang thu – đông (tháng IX–XII) chủ yếu do đâu?',
        visualCue: '🌧️ Mùa mưa lệch thu đông ở Trung Bộ',
        options: ['Ảnh hưởng của địa hình đón gió Đông Bắc, bão và dải hội tụ nhiệt đới vào thu – đông', 'Băng tuyết tan vào mùa đông', 'Mưa đối lưu tập trung vào tháng 2', 'Chỉ do thủy triều Biển Đông'],
        correctIndex: 0,
        explanation: 'Mùa mưa ở Trung Bộ tập trung vào thu – đông nên chế độ nước sông cũng có đỉnh lũ vào các tháng IX–XII.',
        difficulty: 'Trung bình',
      },
      {
        prompt: 'Hệ thống sông nào có tiềm năng thủy điện lớn nhất cả nước (chiếm khoảng 1/3 trữ năng thủy điện Việt Nam)?',
        visualCue: '⚡ Hòa Bình, Sơn La, Lai Châu',
        options: ['Hệ thống sông Hồng (chủ yếu trên sông Đà)', 'Hệ thống sông Cửu Long', 'Hệ thống sông Mã', 'Hệ thống sông Cả'],
        correctIndex: 0,
        explanation: 'Hệ thống sông Hồng (đặc biệt nhánh sông Đà chảy qua địa hình núi cao dốc) tập trung các nhà máy thủy điện lớn nhất Việt Nam.',
        difficulty: 'Trung bình',
      },
      {
        prompt: 'Vì sao chế độ lũ sông Cửu Long điều hòa hơn sông Hồng?',
        visualCue: '🌾 Đồng bằng rộng và hồ Biển Hồ (Campuchia)',
        options: ['Có Biển Hồ điều tiết nước, lòng sông rộng nhiều cửa thoát và đồng bằng thấp thoáng', 'Lưu vực sông Cửu Long nhỏ hơn sông Hồng', 'ĐBSCL không có mưa mùa hạ', 'Hệ thống đê sông Cửu Long cao hơn sông Hồng'],
        correctIndex: 0,
        explanation: 'Biển Hồ (Tôn-lê Sáp) đóng vai trò hồ điều tiết tự nhiên khổng lồ kết hợp mạng lưới kênh rạch chằng chịt giúp lũ lên và rút chậm.',
        difficulty: 'Khó',
      },
    ],
  },
  {
    id: 'chart-choice',
    number: 10,
    title: 'Lựa chọn Dạng Biểu đồ Chuẩn',
    category: 'Kĩ năng Biểu đồ Địa lí',
    shortDesc: 'Rèn kĩ năng đọc từ khóa đề thi để chọn đúng dạng biểu đồ trong 5 giây.',
    questions: [
      {
        prompt: 'Đề bài yêu cầu: "Thể hiện tốc độ tăng trưởng sản lượng lúa, cà phê, cao su giai đoạn 2015–2023" (khác đơn vị tính). Nên chọn biểu đồ nào?',
        visualCue: '📈 Từ khóa: Tốc độ tăng trưởng · Nhiều năm',
        options: ['Biểu đồ đường (quy về năm gốc 100%)', 'Biểu đồ tròn', 'Biểu đồ cột chồng', 'Biểu đồ miền'],
        correctIndex: 0,
        explanation: 'Tốc độ tăng trưởng qua nhiều năm với các đối tượng khác đơn vị được biểu diễn chuẩn nhất bằng biểu đồ đường xuất phát từ 100%.',
        difficulty: 'Dễ',
      },
      {
        prompt: 'Đề bài yêu cầu: "Thể hiện sự chuyển dịch cơ cấu GDP phân theo khu vực kinh tế của Việt Nam giai đoạn 2010–2023" (6 mốc năm). Nên chọn dạng nào?',
        visualCue: '📊 Từ khóa: Chuyển dịch cơ cấu · ≥ 4 năm',
        options: ['Biểu đồ miền', 'Biểu đồ tròn 6 hình', 'Biểu đồ cột đơn', 'Biểu đồ kết hợp cột – đường'],
        correctIndex: 0,
        explanation: 'Sự chuyển dịch cơ cấu (%) qua chuỗi từ 4 mốc thời gian trở lên ưu tiên biểu đồ miền.',
        difficulty: 'Dễ',
      },
      {
        prompt: 'Đề bài yêu cầu: "Thể hiện lượng mưa (mm) và nhiệt độ (°C) 12 tháng của trạm Hà Nội". Nên chọn dạng biểu đồ nào?',
        visualCue: '🌦️ Hai đại lượng khác đơn vị theo 12 tháng',
        options: ['Biểu đồ kết hợp (cột lượng mưa, đường nhiệt độ)', 'Biểu đồ tròn', 'Biểu đồ miền', 'Biểu đồ cột chồng'],
        correctIndex: 0,
        explanation: 'Nhiệt độ (°C) vẽ bằng đường và lượng mưa (mm) vẽ bằng cột trên cùng biểu đồ 2 trục tung là chuẩn khí hậu học.',
        difficulty: 'Trung bình',
      },
      {
        prompt: 'Đề bài yêu cầu: "Thể hiện quy mô và cơ cấu dân số thành thị – nông thôn năm 2010 và năm 2023" (2 mốc năm). Dạng biểu đồ tối ưu là gì?',
        visualCue: '🥧 Từ khóa: Quy mô và cơ cấu · 2 năm',
        options: ['Biểu đồ tròn (2 hình tròn có bán kính tỉ lệ căn bậc hai quy mô)', 'Biểu đồ đường', 'Biểu đồ miền', 'Biểu đồ cột đơn'],
        correctIndex: 0,
        explanation: 'Với 2–3 mốc năm cần thể hiện đồng thời quy mô và cơ cấu, biểu đồ tròn có bán kính khác nhau (R ~ √Quy mô) là tối ưu nhất.',
        difficulty: 'Khó',
      },
    ],
  },
  {
    id: 'vietnam-geo',
    number: 11,
    title: 'Khám phá Địa lí Việt Nam',
    category: 'Địa lí 12',
    shortDesc: 'Kiến thức trọng tâm về vị trí, chủ quyền biển đảo, tự nhiên và 6–7 vùng kinh tế Việt Nam.',
    questions: [
      {
        prompt: 'Hai quần đảo xa bờ thuộc chủ quyền Việt Nam trên Biển Đông là gì?',
        visualCue: '🇻🇳 Chủ quyền biển đảo thiêng liêng',
        options: ['Quần đảo Hoàng Sa (Đà Nẵng) và Quần đảo Trường Sa (Khánh Hòa)', 'Côn Đảo và Phú Quốc', 'Cát Bà và Bạch Long Vĩ', 'Lý Sơn và Cù Lao Chàm'],
        correctIndex: 0,
        explanation: 'Quần đảo Hoàng Sa (TP. Đà Nẵng) và Quần đảo Trường Sa (tỉnh Khánh Hòa) là hai quần đảo xa bờ thuộc chủ quyền Việt Nam.',
        difficulty: 'Dễ',
      },
      {
        prompt: 'Vùng kinh tế nào dẫn đầu cả nước về diện tích đất đỏ badan và sản lượng cà phê xuất khẩu?',
        visualCue: '☕ Cao nguyên xếp tầng',
        options: ['Tây Nguyên', 'Đông Nam Bộ', 'Trung du và miền núi Bắc Bộ', 'Bắc Trung Bộ'],
        correctIndex: 0,
        explanation: 'Tây Nguyên có diện tích đất badan lớn nhất cả nước, là vùng chuyên canh cà phê, hồ tiêu hàng đầu Việt Nam.',
        difficulty: 'Dễ',
      },
      {
        prompt: 'Vùng nào sản xuất trên 50% sản lượng lúa gạo và khoảng 70% sản lượng thủy sản nuôi trồng của cả nước?',
        visualCue: '🌾 Vựa lúa và thủy sản lớn nhất Việt Nam',
        options: ['Đồng bằng sông Hồng', 'Đồng bằng sông Cửu Long', 'Duyên hải Nam Trung Bộ', 'Đông Nam Bộ'],
        correctIndex: 1,
        explanation: 'Đồng bằng sông Cửu Long là vùng trọng điểm lương thực, thực phẩm và thủy sản lớn nhất cả nước.',
        difficulty: 'Trung bình',
      },
      {
        prompt: 'Ranh giới tự nhiên phân chia miền khí hậu phía Bắc (có mùa đông lạnh) và miền khí hậu phía Nam (cận xích đạo nóng quanh năm) là dãy núi nào?',
        visualCue: '⛰️ Vĩ tuyến khoảng 16°B',
        options: ['Dãy Hoành Sơn', 'Dãy Bạch Mã', 'Dãy Hoàng Liên Sơn', 'Dãy Tam Điệp'],
        correctIndex: 1,
        explanation: 'Dãy Bạch Mã (khoảng 16°B) chắn gió mùa Đông Bắc, tạo ranh giới phân hóa thiên nhiên Bắc – Nam rõ nét.',
        difficulty: 'Khó',
      },
    ],
  },
  {
    id: 'geo-master-quiz',
    number: 12,
    title: 'Đấu trường Kiến thức Tổng hợp THPT',
    category: 'Tổng hợp Địa lí 10 · 11 · 12',
    shortDesc: 'Thử sức liên môn từ Khoa học Trái Đất, Kinh tế Thế giới đến Địa lí Việt Nam.',
    questions: [
      {
        prompt: 'Quá trình nào sau đây thuộc tác động của Ngoại lực?',
        visualCue: '🌦️ Nguồn năng lượng từ bức xạ Mặt Trời',
        options: ['Động đất và núi lửa', 'Vận động nâng lên, hạ xuống', 'Phong hóa, bóc mòn, vận chuyển và bồi tụ', 'Hình thành địa lũy, địa hào'],
        correctIndex: 2,
        explanation: 'Ngoại lực gồm 4 quá trình chính: phong hóa, bóc mòn, vận chuyển và bồi tụ — có xu hướng san bằng địa hình.',
        difficulty: 'Dễ',
      },
      {
        prompt: 'Tổ chức liên kết khu vực nào có đồng tiền chung Ơ-rô (Euro) và thị trường chung thống nhất sâu rộng nhất thế giới?',
        visualCue: '🇪🇺 Địa lí 11 · Các tổ chức khu vực',
        options: ['ASEAN', 'Liên minh châu Âu (EU)', 'APEC', 'MERCOSUR'],
        correctIndex: 1,
        explanation: 'Liên minh châu Âu (EU) có mức độ liên kết kinh tế – tiền tệ cao nhất thế giới với đồng tiền chung Euro.',
        difficulty: 'Dễ',
      },
      {
        prompt: 'Vùng kinh tế nào đóng góp tỉ trọng lớn nhất vào GDP và thu ngân sách quốc gia của Việt Nam?',
        visualCue: '🏙️ TP. Hồ Chí Minh – Bình Dương – Đồng Nai – Bà Rịa Vũng Tàu',
        options: ['Đông Nam Bộ', 'Tây Nguyên', 'Bắc Trung Bộ', 'Trung du và miền núi Bắc Bộ'],
        correctIndex: 0,
        explanation: 'Đông Nam Bộ là vùng kinh tế phát triển năng động nhất, đóng góp tỉ trọng lớn nhất trong GDP cả nước.',
        difficulty: 'Trung bình',
      },
      {
        prompt: 'Theo quy luật địa đới, khi đi từ Xích đạo về hai cực, góc nhập xạ trung bình năm thay đổi như thế nào?',
        visualCue: '🌐 Dạng hình cầu của Trái Đất',
        options: ['Giảm dần từ Xích đạo về hai cực', 'Tăng dần từ Xích đạo về hai cực', 'Không thay đổi ở mọi vĩ độ', 'Lớn nhất ở hai vòng cực'],
        correctIndex: 0,
        explanation: 'Do Trái Đất hình cầu nên góc chiếu của tia sáng Mặt Trời (góc nhập xạ) giảm dần từ Xích đạo về hai cực, tạo nên các đới khí hậu.',
        difficulty: 'Khó',
      },
    ],
  },
];

export const GamesHub: React.FC = () => {
  const [activeGameId, setActiveGameId] = useState<string | null>(null);
  const [difficulty, setDifficulty] = useState<Difficulty | 'Tất cả'>('Tất cả');
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [highScores, setHighScores] = useState<Record<string, GameScoreRecord>>({});

  const loadScores = async () => {
    const all = await db.gameScores.toArray();
    const best: Record<string, GameScoreRecord> = {};
    for (const s of all) {
      if (!best[s.gameId] || s.score > best[s.gameId].score) {
        best[s.gameId] = s;
      }
    }
    setHighScores(best);
  };

  useEffect(() => {
    loadScores();
  }, []);

  const activeGame = useMemo(
    () => GEO_GAMES.find((g) => g.id === activeGameId) ?? null,
    [activeGameId]
  );

  const playableQuestions = useMemo(() => {
    if (!activeGame) return [];
    if (difficulty === 'Tất cả') return activeGame.questions;
    const filtered = activeGame.questions.filter((q) => q.difficulty === difficulty);
    return filtered.length > 0 ? filtered : activeGame.questions;
  }, [activeGame, difficulty]);

  const startGame = (gameId: string) => {
    setActiveGameId(gameId);
    setCurrentIdx(0);
    setSelectedOpt(null);
    setScore(0);
    setFinished(false);
  };

  const handleChoose = (optIdx: number) => {
    if (selectedOpt !== null) return;
    setSelectedOpt(optIdx);
    const q = playableQuestions[currentIdx];
    if (q && optIdx === q.correctIndex) {
      setScore((s) => s + 10);
    }
  };

  const handleNext = async () => {
    if (currentIdx + 1 < playableQuestions.length) {
      setCurrentIdx((i) => i + 1);
      setSelectedOpt(null);
    } else {
      setFinished(true);
      if (activeGame) {
        await db.gameScores.add({
          gameId: activeGame.id,
          difficulty: difficulty === 'Tất cả' ? 'Trung bình' : difficulty,
          score,
          maxScore: playableQuestions.length * 10,
          playedAt: new Date().toISOString(),
        });
        await loadScores();
      }
    }
  };

  if (activeGame) {
    const q = playableQuestions[currentIdx];
    const maxScore = playableQuestions.length * 10;

    return (
      <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <p className="text-[15px] font-semibold text-teal-700">
              Trò chơi {activeGame.number}/12 · {activeGame.category}
            </p>
            <h1 className="text-2xl font-bold text-slate-900">{activeGame.title}</h1>
          </div>
          <button
            onClick={() => setActiveGameId(null)}
            className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-4 py-2 text-[15px] font-medium text-slate-700 hover:bg-slate-50"
          >
            ← Về danh sách 12 trò chơi
          </button>
        </div>

        {/* Difficulty & Score strip */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[15px] font-semibold text-slate-700">Mức độ:</span>
            {(['Tất cả', 'Dễ', 'Trung bình', 'Khó'] as const).map((lvl) => (
              <button
                key={lvl}
                onClick={() => {
                  setDifficulty(lvl);
                  setCurrentIdx(0);
                  setSelectedOpt(null);
                  setScore(0);
                  setFinished(false);
                }}
                className={`min-h-[38px] rounded-lg px-3 py-1 text-[15px] font-semibold ${
                  difficulty === lvl
                    ? 'bg-[#0B3B60] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
          <div className="font-mono text-[16px] font-bold text-[#0B3B60] tabular-nums">
            Điểm: {score} / {maxScore}
          </div>
        </div>

        {finished ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
            <Trophy className="mx-auto h-14 w-14 text-amber-500" />
            <h2 className="mt-3 text-2xl font-bold text-slate-900">Hoàn thành thử thách!</h2>
            <p className="mt-2 text-lg font-semibold text-[#0B3B60] tabular-nums">
              Điểm của em: {score} / {maxScore} điểm ({Math.round((score / Math.max(1, maxScore)) * 100)}%)
            </p>
            <p className="mt-2 text-[15px] text-slate-600">
              Kết quả đã được lưu tự động vào lịch sử điểm cao trên thiết bị này.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                onClick={() => startGame(activeGame.id)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0B3B60] px-5 py-2.5 text-[15px] font-semibold text-white hover:bg-[#092d4a]"
              >
                <RotateCcw className="h-4 w-4" />
                Chơi lại
              </button>
              <button
                onClick={() => setActiveGameId(null)}
                className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-[15px] font-semibold text-slate-700 hover:bg-slate-50"
              >
                Chọn trò chơi khác
              </button>
            </div>
          </div>
        ) : (
          q && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="mb-3 flex items-center justify-between text-[15px] font-semibold text-slate-500">
                <span>
                  Câu {currentIdx + 1} / {playableQuestions.length}
                </span>
                <span>Mức: {q.difficulty}</span>
              </div>

              {q.visualCue && (
                <div className="mb-4 rounded-lg bg-sky-50 px-4 py-2.5 text-[15px] font-semibold text-[#0B3B60]">
                  {q.visualCue}
                </div>
              )}

              <h2 className="text-lg font-bold leading-snug text-slate-900">{q.prompt}</h2>

              <div className="mt-5 grid grid-cols-1 gap-3">
                {q.options.map((opt, idx) => {
                  const isChosen = selectedOpt === idx;
                  const isCorrect = idx === q.correctIndex;
                  let cls = 'border-slate-200 bg-white text-slate-800 hover:border-[#0B3B60] hover:bg-slate-50';
                  if (selectedOpt !== null) {
                    if (isCorrect) cls = 'border-emerald-500 bg-emerald-50 text-emerald-950 font-semibold';
                    else if (isChosen) cls = 'border-red-400 bg-red-50 text-red-900';
                    else cls = 'border-slate-200 bg-slate-50 text-slate-500';
                  }
                  return (
                    <button
                      key={idx}
                      onClick={() => handleChoose(idx)}
                      disabled={selectedOpt !== null}
                      className={`flex min-h-[48px] items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left text-[15px] transition-colors ${cls}`}
                    >
                      <span>
                        <strong className="mr-2 font-mono">{['A', 'B', 'C', 'D'][idx]}.</strong>
                        {opt}
                      </span>
                      {selectedOpt !== null && isCorrect && <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />}
                      {selectedOpt !== null && isChosen && !isCorrect && <XCircle className="h-5 w-5 shrink-0 text-red-600" />}
                    </button>
                  );
                })}
              </div>

              {selectedOpt !== null && (
                <div className="mt-5 rounded-xl bg-slate-50 p-4">
                  <p className="text-[15px] font-semibold text-slate-900">
                    {selectedOpt === q.correctIndex ? 'Chính xác (+10 điểm)!' : 'Chưa đúng — Xem giải thích:'}
                  </p>
                  <p className="mt-1 text-[15px] leading-relaxed text-slate-700">{q.explanation}</p>
                  <div className="mt-4 flex justify-end">
                    <button
                      onClick={handleNext}
                      className="min-h-[44px] rounded-lg bg-[#0B3B60] px-5 py-2 text-[15px] font-semibold text-white hover:bg-[#092d4a]"
                    >
                      {currentIdx + 1 < playableQuestions.length ? 'Câu tiếp theo →' : 'Xem tổng kết'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto w-full min-w-0 max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-6 border-b border-slate-200 pb-4">
        <p className="text-[15px] font-semibold text-teal-700">Phân hệ 10 · Học qua Trải nghiệm & Thử thách</p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">
          12 Trò chơi Học tập Địa lí Tương tác
        </h1>
        <p className="mt-1 text-[15px] text-slate-600">
          Mỗi trò chơi có 3 mức độ (Dễ · Trung bình · Khó), giải thích khoa học tức thì sau mỗi câu và tự động lưu điểm cao nhất trên máy.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {GEO_GAMES.map((game) => {
          const best = highScores[game.id];
          return (
            <div
              key={game.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 transition-shadow hover:shadow-md"
            >
              <div>
                <div className="flex items-center justify-between text-[15px] font-semibold text-slate-500">
                  <span className="inline-flex items-center gap-1.5 text-teal-700">
                    <Compass className="h-4 w-4" />
                    Trò chơi {game.number} · {game.category}
                  </span>
                  {best && (
                    <span className="inline-flex items-center gap-1 font-mono text-amber-700 tabular-nums">
                      <Award className="h-4 w-4" />
                      {best.score}/{best.maxScore}
                    </span>
                  )}
                </div>
                <h2 className="mt-2 text-lg font-bold text-slate-900">{game.title}</h2>
                <p className="mt-1.5 text-[15px] leading-relaxed text-slate-600">{game.shortDesc}</p>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100">
                <button
                  onClick={() => startGame(game.id)}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#0B3B60] px-4 py-2 text-[15px] font-semibold text-white hover:bg-[#092d4a]"
                >
                  <Gamepad2 className="h-4 w-4" />
                  Bắt đầu chơi
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
