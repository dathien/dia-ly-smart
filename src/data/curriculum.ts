import { ChapterGroup, GradeLevel, LessonData } from '../core/types';

/**
 * CurriculumManager & LessonManager
 * Danh mục chương, bài và chuyên đề học tập môn Địa lí 10, 11, 12
 * Đối chiếu Chương trình GDPT 2018 và SGK bộ Kết nối tri thức với cuộc sống (NXB Giáo dục Việt Nam).
 * Nội dung tóm lược sư phạm phục vụ học tập, không sao chép nguyên văn SGK có bản quyền.
 */

const createLesson = (
  partial: Omit<
    LessonData,
    'textbookSeries' | 'verificationStatus' | 'sourceReference'
  > & {
    verificationStatus?: LessonData['verificationStatus'];
    sourceReference?: string;
  }
): LessonData => ({
  textbookSeries: 'Kết nối tri thức với cuộc sống (GDPT 2018)',
  verificationStatus: partial.verificationStatus ?? 'Đã xác minh theo CT GDPT 2018',
  sourceReference:
    partial.sourceReference ??
    'Chương trình GDPT môn Địa lí (ban hành kèm Thông tư 32/2018/TT-BGDĐT) và danh mục bài học SGK Địa lí – bộ Kết nối tri thức với cuộc sống.',
  ...partial,
});

export const CURRICULUM_LESSONS: LessonData[] = [
  // ===================== ĐỊA LÍ 10 =====================
  createLesson({
    id: 'dl10-b1',
    code: 'Bài 1',
    grade: 10,
    chapterNumber: 1,
    chapterTitle: 'Chương 1. Sử dụng bản đồ',
    title: 'Môn Địa lí với định hướng nghề nghiệp cho học sinh',
    objectives: [
      'Hiểu khái quát đặc điểm môn Địa lí ở cấp THPT và vai trò trong thực tiễn.',
      'Nhận diện các nhóm ngành nghề liên quan đến kiến thức Địa lí.',
    ],
    requiredOutcomes: [
      'Khái quát được đặc điểm cơ bản của môn Địa lí (tính tổng hợp, không gian, thực tiễn).',
      'Xác định được vai trò của môn Địa lí đối với đời sống và các ngành nghề liên quan.',
    ],
    coreKnowledge: [
      {
        heading: 'Đặc điểm môn Địa lí THPT',
        points: [
          'Thuộc nhóm môn Khoa học xã hội nhưng mang tính liên ngành sâu sắc giữa tự nhiên và kinh tế – xã hội.',
          'Gắn liền với kĩ năng bản đồ, xử lí số liệu, GIS, viễn thám và phân tích không gian.',
        ],
      },
      {
        heading: 'Định hướng nghề nghiệp',
        points: [
          'Địa lí tự nhiên: Khí tượng thủy văn, địa chất, quản lí tài nguyên, môi trường, nông – lâm nghiệp.',
          'Địa lí kinh tế – xã hội: Quy hoạch đô thị, du lịch, logistics, thương mại, quản lí đất đai, GIS và bản đồ số.',
        ],
      },
    ],
    visualSummary: 'Sơ đồ liên kết giữa Địa lí tự nhiên – Địa lí kinh tế – xã hội và các nhóm nghề nghiệp hiện đại.',
    mapFocus: 'Bản đồ phân bố các trung tâm kinh tế – nghiên cứu địa lí.',
    simulationIds: ['socio-economic'],
    discoveryActivity: 'Kể tên 3 công việc tại địa phương em có sử dụng kiến thức về thời tiết, đất đai hoặc bản đồ.',
    practiceActivity: 'Lập sơ đồ tư duy kết nối 2 phân ngành địa lí với 6 ngành nghề cụ thể.',
    reinforcement: [
      {
        id: 'q10-1-1',
        question: 'Nhóm ngành nghề nào sau đây gắn trực tiếp với phân ngành Địa lí tự nhiên?',
        options: [
          'Khí tượng thủy văn, quản lí tài nguyên và môi trường',
          'Kế toán doanh nghiệp và kiểm toán tài chính',
          'Thiết kế thời trang và truyền thông quảng cáo',
          'Luật thương mại quốc tế và ngoại giao',
        ],
        correctIndex: 0,
        explanation: 'Khí tượng thủy văn và quản lí tài nguyên, môi trường ứng dụng trực tiếp kiến thức khí quyển, thủy quyển, thạch quyển và sinh quyển.',
      },
    ],
    applicationExercise: 'Tìm hiểu một nghề nghiệp liên quan đến bản đồ số (GIS) hoặc quy hoạch đô thị và viết đoạn giới thiệu ngắn 150 chữ.',
  }),
  createLesson({
    id: 'dl10-b2',
    code: 'Bài 2',
    grade: 10,
    chapterNumber: 1,
    chapterTitle: 'Chương 1. Sử dụng bản đồ',
    title: 'Phương pháp biểu hiện các đối tượng địa lí trên bản đồ',
    objectives: [
      'Phân biệt các phương pháp biểu hiện đối tượng địa lí trên bản đồ.',
      'Đọc và phân tích được thông tin từ bản đồ chuyên đề.',
    ],
    requiredOutcomes: [
      'Phân biệt được phương pháp kí hiệu, kí hiệu đường chuyển động, bản đồ – biểu đồ và chấm điểm.',
      'Vận dụng được các phương pháp để đọc bản đồ địa lí tự nhiên và kinh tế – xã hội.',
    ],
    coreKnowledge: [
      {
        heading: 'Bốn phương pháp cơ bản',
        points: [
          'Phương pháp kí hiệu: biểu hiện đối tượng phân bố theo điểm cụ thể (mỏ khoáng sản, nhà máy điện, cảng biển).',
          'Phương pháp đường chuyển động: thể hiện sự di chuyển (hướng gió, dòng biển, luồng di cư, tuyến giao thông).',
          'Phương pháp chấm điểm: biểu hiện đối tượng phân bố phân tán (dân cư nông thôn, cây trồng, vật nuôi).',
          'Phương pháp bản đồ – biểu đồ: thể hiện tổng giá trị và cơ cấu của đối tượng theo đơn vị lãnh thổ.',
        ],
      },
    ],
    visualSummary: 'So sánh trực quan 4 phương pháp biểu hiện bản đồ trên cùng nền lãnh thổ.',
    mapFocus: 'Atlat số: lớp Khoáng sản (kí hiệu), Gió và bão (đường chuyển động), Dân cư (chấm điểm).',
    simulationIds: ['ocean-currents', 'socio-economic'],
    discoveryActivity: 'Mở Atlat số, bật lần lượt lớp Dân cư và lớp Giao thông để nhận xét sự khác nhau trong cách kí hiệu.',
    practiceActivity: 'Chọn phương pháp bản đồ phù hợp để biểu hiện: sản lượng lúa các tỉnh, hướng bão vào Biển Đông, các nhà máy thủy điện.',
    reinforcement: [
      {
        id: 'q10-2-1',
        question: 'Để biểu hiện hướng di chuyển và tần suất của các cơn bão trên Biển Đông, phương pháp nào thích hợp nhất?',
        options: [
          'Phương pháp kí hiệu đường chuyển động',
          'Phương pháp chấm điểm',
          'Phương pháp bản đồ – biểu đồ',
          'Phương pháp khoanh vùng',
        ],
        correctIndex: 0,
        explanation: 'Phương pháp kí hiệu đường chuyển động thể hiện hướng đi, tốc độ và cường độ/tần suất (qua độ dày mũi tên) của bão.',
      },
    ],
    applicationExercise: 'Sử dụng phân hệ Atlat số, đo khoảng cách chim bay từ Hà Nội đến TP. Hồ Chí Minh và đối chiếu với tỉ lệ bản đồ.',
  }),
  createLesson({
    id: 'dl10-b3',
    code: 'Bài 3',
    grade: 10,
    chapterNumber: 1,
    chapterTitle: 'Chương 1. Sử dụng bản đồ',
    title: 'Sử dụng bản đồ trong học tập và đời sống, một số ứng dụng của GPS và bản đồ số trong đời sống',
    objectives: [
      'Nắm vững quy trình chọn và đọc bản đồ trong học tập.',
      'Hiểu nguyên lí và ứng dụng thực tiễn của GPS và bản đồ số.',
    ],
    requiredOutcomes: [
      'Sử dụng được bản đồ trong học tập Địa lí và đời sống hằng ngày.',
      'Xác định và trình bày được một số ứng dụng của GPS và bản đồ số.',
    ],
    coreKnowledge: [
      {
        heading: 'Kĩ năng đọc bản đồ',
        points: [
          'Xác định tên bản đồ, tỉ lệ bản đồ, hệ thống kinh – vĩ tuyến, phương hướng và bảng chú giải.',
          'Đo khoảng cách thực tế theo công thức: Khoảng cách thực tế = Khoảng cách trên bản đồ × Mẫu số tỉ lệ.',
        ],
      },
      {
        heading: 'GPS và bản đồ số',
        points: [
          'GPS (Hệ thống định vị toàn cầu) sử dụng mạng lưới vệ tinh để xác định tọa độ (kinh độ, vĩ độ, độ cao) của đối tượng.',
          'Ứng dụng: dẫn đường giao thông, tìm kiếm cứu nạn, quản lí phương tiện vận tải, nông nghiệp thông minh và du lịch.',
        ],
      },
    ],
    visualSummary: 'Minh họa tọa độ kinh tuyến – vĩ tuyến, tỉ lệ bản đồ và tín hiệu vệ tinh GPS.',
    mapFocus: 'Công cụ đo khoảng cách, xác định tọa độ trên Atlat số & GIS.',
    simulationIds: ['earth-motion'],
    discoveryActivity: 'Dùng công cụ Atlat số để xác định tọa độ địa lí gần đúng của Thủ đô Hà Nội và mũi Cà Mau.',
    practiceActivity: 'Tính khoảng cách thực tế giữa hai điểm cách nhau 4,5 cm trên bản đồ tỉ lệ 1 : 2 000 000 bằng Công cụ tính toán.',
    reinforcement: [
      {
        id: 'q10-3-1',
        question: 'Trên bản đồ tỉ lệ 1 : 1 000 000, khoảng cách đo được giữa hai thành phố là 6,5 cm. Khoảng cách thực tế là bao nhiêu?',
        options: ['65 km', '6,5 km', '650 km', '0,65 km'],
        correctIndex: 0,
        explanation: '1 cm trên bản đồ ứng với 1 000 000 cm = 10 km ngoài thực tế. Vậy 6,5 cm ứng với 65 km.',
      },
    ],
    applicationExercise: 'Mô tả cách sử dụng bản đồ số để lập lộ trình tối ưu khi đi thực địa địa lí tại địa phương.',
  }),
  createLesson({
    id: 'dl10-b4',
    code: 'Bài 4',
    grade: 10,
    chapterNumber: 2,
    chapterTitle: 'Chương 2. Trái Đất',
    title: 'Trái Đất, thuyết kiến tạo mảng',
    objectives: [
      'Trình bày được nguồn gốc hình thành và cấu tạo các lớp bên trong Trái Đất.',
      'Giải thích được nguyên nhân hình thành các vùng núi trẻ, động đất và núi lửa theo thuyết kiến tạo mảng.',
    ],
    requiredOutcomes: [
      'Trình bày được khái quát nguồn gốc hình thành Trái Đất, đặc điểm của vỏ Trái Đất, vật liệu cấu tạo vỏ Trái Đất.',
      'Trình bày được khái quát thuyết kiến tạo mảng và vận dụng giải thích hình thành các vùng núi trẻ, vành đai động đất, núi lửa.',
    ],
    coreKnowledge: [
      {
        heading: 'Cấu trúc bên trong Trái Đất',
        points: [
          'Phân chia theo thành phần vật chất: Vỏ Trái Đất (vỏ lục địa dày 35–70 km, vỏ đại dương dày 5–10 km), Manti (đến 2 900 km), Nhân Trái Đất (nhân ngoài lỏng, nhân trong rắn).',
          'Phân biệt với phân chia theo tính chất cơ học: Thạch quyển (gồm vỏ Trái Đất và phần trên cùng cứng của manti) nằm trên Quyển mềm (Asthenosphere).',
        ],
      },
      {
        heading: 'Thuyết kiến tạo mảng',
        points: [
          'Thạch quyển được chia thành 7 mảng kiến tạo lớn (Âu – Á, Thái Bình Dương, Ấn Độ – Ô-xtrây-li-a, Phi, Bắc Mĩ, Nam Mĩ, Nam Cực) và nhiều mảng nhỏ.',
          'Tiếp xúc phân kì: tách giãn tạo sống núi ngầm giữa đại dương, khe nứt sâu và núi lửa ngầm.',
          'Tiếp xúc hội tụ (xô vào nhau): mảng đại dương hút chìm tạo vực biển sâu, vòng cung đảo, núi lửa hoặc hai mảng lục địa xô vào tạo dãy núi uốn nếp cao (Hi-ma-lay-a).',
          'Tiếp xúc trượt ngang: tạo đứt gãy lớn và động đất mạnh (như đứt gãy San Andreas).',
        ],
      },
    ],
    visualSummary: 'Mô hình 3D cắt lớp Trái Đất kết hợp mô phỏng 3 kiểu ranh giới mảng kiến tạo.',
    mapFocus: 'Vành đai lửa Thái Bình Dương và 7 mảng kiến tạo lớn.',
    simulationIds: ['earth-interior', 'plate-tectonics'],
    discoveryActivity: 'Mở mô phỏng Cấu trúc Trái Đất, kéo thanh Tách lớp 3D để quan sát độ dày tương đối của Vỏ, Manti và Nhân.',
    practiceActivity: 'Chuyển đổi giữa 3 kiểu chuyển động (Hội tụ, Phân kì, Trượt ngang) trong mô phỏng Kiến tạo mảng và ghi lại dạng địa hình hình thành.',
    reinforcement: [
      {
        id: 'q10-4-1',
        question: 'Dãy núi Hi-ma-lay-a hình thành do kiểu tiếp xúc nào giữa mảng Ấn Độ – Ô-xtrây-li-a và mảng Âu – Á?',
        options: [
          'Tiếp xúc hội tụ giữa hai mảng lục địa',
          'Tiếp xúc phân kì giữa hai mảng đại dương',
          'Tiếp xúc trượt ngang dọc theo đứt gãy chuyển dạng',
          'Quá trình bồi tụ phù sa của hệ thống sông lớn',
        ],
        correctIndex: 0,
        explanation: 'Khi hai mảng lục địa Ấn Độ – Ô-xtrây-li-a và Âu – Á xô vào nhau (hội tụ), các lớp đá trầm tích bị ép uốn nếp và nâng cao tạo nên dãy Hi-ma-lay-a.',
      },
    ],
    applicationExercise: 'Giải thích vì sao Nhật Bản và In-đô-nê-xi-a thường xuyên xảy ra động đất và núi lửa.',
  }),
  createLesson({
    id: 'dl10-b5',
    code: 'Bài 5',
    grade: 10,
    chapterNumber: 2,
    chapterTitle: 'Chương 2. Trái Đất',
    title: 'Hệ quả địa lí các chuyển động chính của Trái Đất',
    objectives: [
      'Phân tích được hệ quả tự quay quanh trục của Trái Đất.',
      'Phân tích được hệ quả chuyển động quanh Mặt Trời của Trái Đất.',
    ],
    requiredOutcomes: [
      'Phân tích được hệ quả địa lí của chuyển động tự quay quanh trục: sự luân phiên ngày đêm, giờ trên Trái Đất.',
      'Phân tích được hệ quả địa lí của chuyển động quanh Mặt Trời: các mùa trong năm, ngày đêm dài ngắn theo vĩ độ.',
      'Liên hệ thực tế việc tính giờ, đổi ngày và sự thay đổi mùa tại Việt Nam.',
    ],
    coreKnowledge: [
      {
        heading: 'Chuyển động tự quay quanh trục (từ Tây sang Đông)',
        points: [
          'Trục Trái Đất nghiêng khoảng 23°27′ so với pháp tuyến mặt phẳng quỹ đạo (tức hợp góc khoảng 66°33′ với mặt phẳng quỹ đạo) và không đổi phương trong không gian.',
          'Hệ quả: Luân phiên ngày và đêm; Giờ địa phương và 24 múi giờ (mỗi múi rộng 15° kinh tuyến); Đường chuyển ngày quốc tế (kinh tuyến 180°).',
        ],
      },
      {
        heading: 'Chuyển động quanh Mặt Trời',
        points: [
          'Sinh ra 4 mùa rõ rệt nhất ở vùng ôn đới; hai bán cầu có mùa trái ngược nhau.',
          'Ngày đêm dài ngắn theo mùa và theo vĩ độ: tại Xích đạo quanh năm ngày đêm bằng nhau; càng xa Xích đạo chênh lệch càng lớn; từ vòng cực (66°33′) về cực có hiện tượng ngày hoặc đêm dài 24 giờ.',
        ],
      },
    ],
    visualSummary: 'Mô phỏng đồng bộ 2D & 3D quỹ đạo Trái Đất quanh Mặt Trời, đường phân chia sáng tối và đồng hồ múi giờ.',
    mapFocus: 'Bản đồ 24 múi giờ trên Trái Đất và các đường chí tuyến, vòng cực.',
    simulationIds: ['earth-motion'],
    discoveryActivity: 'Chọn ngày 22/6 (Hạ chí) và 22/12 (Đông chí) trong mô phỏng Trái Đất để so sánh độ dài ban ngày tại Hà Nội (21°B) và Xích đạo (0°).',
    practiceActivity: 'Tính giờ tại Hà Nội (múi +7) khi ở Luân Đôn (múi 0) là 10 giờ ngày 15/10 và ở Tô-ky-ô (múi +9) là mấy giờ?',
    reinforcement: [
      {
        id: 'q10-5-1',
        question: 'Góc nghiêng của trục Trái Đất so với mặt phẳng quỹ đạo (mặt phẳng hoàng đạo) xấp xỉ bao nhiêu độ?',
        options: ['66°33′', '23°27′', '45°00′', '90°00′'],
        correctIndex: 0,
        explanation: 'Trục Trái Đất nghiêng 23°27′ so với pháp tuyến của mặt phẳng quỹ đạo, tương đương tạo góc 66°33′ so với chính mặt phẳng quỹ đạo.',
      },
    ],
    applicationExercise: 'Giải thích vì sao tại Việt Nam trong một năm có 2 lần Mặt Trời lên thiên đỉnh.',
  }),
  createLesson({
    id: 'dl10-b6',
    code: 'Bài 6',
    grade: 10,
    chapterNumber: 3,
    chapterTitle: 'Chương 3. Thạch quyển',
    title: 'Thạch quyển, nội lực',
    objectives: [
      'Trình bày được khái niệm thạch quyển, nội lực và nguyên nhân sinh ra nội lực.',
      'Phân tích được tác động của nội lực đến địa hình bề mặt Trái Đất.',
    ],
    requiredOutcomes: [
      'Trình bày được khái niệm thạch quyển; phân biệt thạch quyển với vỏ Trái Đất.',
      'Trình bày được khái niệm nội lực, nguyên nhân và tác động của vận động kiến tạo (uốn nếp, đứt gãy) đến địa hình.',
    ],
    coreKnowledge: [
      {
        heading: 'Khái niệm và nguyên nhân nội lực',
        points: [
          'Nội lực là lực phát sinh từ bên trong Trái Đất, nguồn năng lượng chủ yếu từ sự phân hủy các chất phóng xạ, dịch chuyển vật chất theo trọng lực và phản ứng hóa học.',
          'Tác động làm bề mặt Trái Đất thêm gồ ghề, nâng lên hạ xuống, tạo núi uốn nếp, địa lũy, địa hào, động đất và núi lửa.',
        ],
      },
    ],
    visualSummary: 'Sơ đồ uốn nếp, đứt gãy (địa lũy – địa hào), cấu tạo núi lửa và lan truyền sóng địa chấn.',
    mapFocus: 'Các hệ thống núi trẻ và thung lũng tách giãn lớn trên thế giới.',
    simulationIds: ['endo-exo', 'volcano', 'earthquake'],
    discoveryActivity: 'Chạy mô phỏng Nội lực – Ngoại lực ở chế độ Uốn nếp và Đứt gãy để so sánh địa hình trước và sau vận động.',
    practiceActivity: 'Quan sát mô phỏng Núi lửa và Động đất để phân biệt chấn tiêu với tâm chấn.',
    reinforcement: [
      {
        id: 'q10-6-1',
        question: 'Hiện tượng địa lũy và địa hào là kết quả chủ yếu của vận động nào sau đây?',
        options: [
          'Vận động đứt gãy ở vùng đá cứng',
          'Vận động uốn nếp ở vùng đá dẻo',
          'Quá trình phong hóa hóa học ở vùng đá vôi',
          'Quá trình bồi tụ phù sa ở hạ lưu sông',
        ],
        correctIndex: 0,
        explanation: 'Ở các vùng đá cứng, lực nén ép hoặc tách giãn theo phương nằm ngang làm đá gãy vỡ, dịch chuyển tạo thành địa lũy (nâng lên) và địa hào (sụt xuống).',
      },
    ],
    applicationExercise: 'Lấy ví dụ một dạng địa hình ở Việt Nam chịu tác động rõ rệt của vận động nâng lên hoặc sụt lún kiến tạo.',
  }),
  createLesson({
    id: 'dl10-b7',
    code: 'Bài 7',
    grade: 10,
    chapterNumber: 3,
    chapterTitle: 'Chương 3. Thạch quyển',
    title: 'Ngoại lực',
    objectives: [
      'Trình bày được khái niệm, nguyên nhân và 4 quá trình ngoại lực.',
      'Phân tích được mối quan hệ giữa nội lực và ngoại lực trong hình thành địa hình.',
    ],
    requiredOutcomes: [
      'Trình bày được khái niệm ngoại lực, nguyên nhân và tác động của phong hóa, bóc mòn, vận chuyển, bồi tụ.',
      'Phân tích được tác động đồng thời, đối nghịch nhau của nội lực và ngoại lực.',
    ],
    coreKnowledge: [
      {
        heading: 'Các quá trình ngoại lực',
        points: [
          'Nguồn năng lượng chủ yếu của ngoại lực là bức xạ Mặt Trời.',
          'Phong hóa: lí học (nhiệt độ, đóng băng), hóa học (nước, CO₂, tạo địa hình cacxtơ), sinh học (rễ cây, vi sinh vật).',
          'Bóc mòn (xâm thực, mài mòn, thổi mòn), Vận chuyển và Bồi tụ (tạo đồng bằng châu thổ, bãi biển, cồn cát).',
        ],
      },
    ],
    visualSummary: 'Chuỗi quá trình phong hóa → bóc mòn → vận chuyển → bồi tụ và chế độ so sánh trước–sau.',
    mapFocus: 'Các đồng bằng châu thổ lớn và vùng địa hình cacxtơ (Vịnh Hạ Long, Phong Nha – Kẻ Bàng).',
    simulationIds: ['endo-exo', 'river-basin'],
    discoveryActivity: 'Tăng độ dốc và giảm độ che phủ thực vật trong mô phỏng Sông ngòi – Lưu vực để thấy tốc độ xói mòn thay đổi ra sao.',
    practiceActivity: 'Phân loại các dạng địa hình: hẻm vực, nấm đá, hang động cacxtơ, tam giác châu thổ theo quá trình ngoại lực tạo thành.',
    reinforcement: [
      {
        id: 'q10-7-1',
        question: 'Địa hình cacxtơ (hang động, tháp đá vôi) ở Phong Nha – Kẻ Bàng hình thành chủ yếu do quá trình nào?',
        options: [
          'Phong hóa hóa học kết hợp hòa tan của nước',
          'Thổi mòn do gió ở vùng hoang mạc',
          'Mài mòn do băng hà vùng cực',
          'Vận động phun trào núi lửa bazan',
        ],
        correctIndex: 0,
        explanation: 'Nước mưa chứa CO₂ hòa tan đá vôi (CaCO₃) theo cơ chế phong hóa hóa học tạo nên hệ thống hang động và địa hình cacxtơ đặc sắc.',
      },
    ],
    applicationExercise: 'Đề xuất 3 biện pháp hạn chế xói mòn đất ở vùng đồi núi nước ta dựa trên kiến thức ngoại lực.',
  }),
  createLesson({
    id: 'dl10-b8',
    code: 'Bài 8',
    grade: 10,
    chapterNumber: 4,
    chapterTitle: 'Chương 4. Khí quyển',
    title: 'Khí quyển, sự phân bố nhiệt độ không khí trên Trái Đất',
    objectives: [
      'Nêu được khái niệm khí quyển và các tầng khí quyển.',
      'Phân tích được sự phân bố nhiệt độ không khí theo vĩ độ, lục địa – đại dương và địa hình.',
    ],
    requiredOutcomes: [
      'Nêu được khái niệm khí quyển và trình bày được sự phân bố nhiệt độ không khí trên Trái Đất theo vĩ độ, lục địa – đại dương, địa hình.',
      'Đọc được biểu đồ nhiệt độ và tính được nhiệt độ trung bình, biên độ nhiệt năm.',
    ],
    coreKnowledge: [
      {
        heading: 'Quy luật phân bố nhiệt độ',
        points: [
          'Theo vĩ độ: nhiệt độ trung bình năm giảm dần từ vùng vĩ độ thấp lên vĩ độ cao; biên độ nhiệt năm tăng dần từ Xích đạo về cực.',
          'Theo lục địa và đại dương: đại dương có biên độ nhiệt nhỏ hơn lục địa do đất hấp thụ và tỏa nhiệt nhanh hơn nước.',
          'Theo địa hình: ở tầng đối lưu, lên cao 100 m nhiệt độ không khí giảm trung bình 0,6 °C; sườn đón nắng ấm hơn sườn khuất nắng.',
        ],
      },
    ],
    visualSummary: 'Biểu đồ phân tầng khí quyển và quy luật giảm nhiệt độ theo độ cao, vĩ độ.',
    mapFocus: 'Bản đồ phân bố nhiệt độ trung bình năm trên Trái Đất.',
    simulationIds: ['atmosphere-wind'],
    discoveryActivity: 'Thay đổi vĩ độ và độ cao trong mô phỏng Khí áp – Gió để quan sát nhiệt độ thay đổi.',
    practiceActivity: 'Dùng Công cụ tính toán để tính nhiệt độ ở đỉnh núi cao 2 500 m biết chân núi 0 m là 26 °C.',
    reinforcement: [
      {
        id: 'q10-8-1',
        question: 'Ở sườn đón gió ẩm (giả sử chưa vượt đỉnh), khi lên cao 1 000 m trong tầng đối lưu, nhiệt độ không khí giảm trung bình khoảng bao nhiêu?',
        options: ['6 °C', '10 °C', '1 °C', '0,6 °C'],
        correctIndex: 0,
        explanation: 'Trong tầng đối lưu, trung bình lên cao 100 m nhiệt độ giảm 0,6 °C, do đó lên cao 1 000 m giảm 6 °C.',
      },
    ],
    applicationExercise: 'Giải thích vì sao Sa Pa (Lào Cai) có khí hậu mát mẻ quanh năm dù nằm trong vùng nội chí tuyến.',
  }),
  createLesson({
    id: 'dl10-b9',
    code: 'Bài 9',
    grade: 10,
    chapterNumber: 4,
    chapterTitle: 'Chương 4. Khí quyển',
    title: 'Khí áp và gió',
    objectives: [
      'Trình bày được sự hình thành các đai khí áp trên Trái Đất.',
      'Phân tích được đặc điểm các loại gió chính và gió địa phương.',
    ],
    requiredOutcomes: [
      'Trình bày được sự hình thành các đai khí áp và nguyên nhân thay đổi khí áp.',
      'Trình bày được đặc điểm của gió Tín phong, gió Tây ôn đới, gió Đông cực, gió mùa và gió địa phương (gió đất – biển, gió phơn).',
    ],
    coreKnowledge: [
      {
        heading: 'Khí áp và hoàn lưu gió',
        points: [
          'Gió thổi từ nơi áp cao về nơi áp thấp và bị lệch hướng do lực Cô-ri-ô-lít (lệch phải ở Bắc bán cầu, lệch trái ở Nam bán cầu).',
          'Các loại gió hành tinh: Tín phong (áp cao cận nhiệt về áp thấp Xích đạo), Tây ôn đới (áp cao cận nhiệt về áp thấp ôn đới), Đông cực.',
          'Gió mùa: thổi theo mùa, hướng ngược nhau giữa mùa hạ và mùa đông. Gió địa phương: gió biển (ban ngày), gió đất (ban đêm), gió phơn (khô nóng ở sườn khuất gió).',
        ],
      },
    ],
    visualSummary: 'Mô phỏng 2D & 3D các đai khí áp, hoàn lưu hành tinh, gió mùa, gió biển–đất và hiệu ứng phơn vượt núi.',
    mapFocus: 'Các trung tâm áp cao, áp thấp và hướng gió chính trên toàn cầu.',
    simulationIds: ['atmosphere-wind'],
    discoveryActivity: 'Chuyển giữa chế độ Gió hành tinh, Gió mùa, Gió biển–đất và Gió phơn trong mô phỏng Khí áp – Gió.',
    practiceActivity: 'Tính nhiệt độ ở chân núi sườn khuất gió (độ cao 0 m) khi gió phơn vượt đỉnh cao 2 000 m biết chân núi đón gió là 25 °C (ẩm lên cao giảm 0,6 °C/100m, xuống núi khô tăng 1 °C/100m).',
    reinforcement: [
      {
        id: 'q10-9-1',
        question: 'Gió biển thổi vào thời điểm nào và theo hướng nào?',
        options: [
          'Ban ngày, thổi từ biển vào đất liền',
          'Ban đêm, thổi từ biển vào đất liền',
          'Ban ngày, thổi từ đất liền ra biển',
          'Quanh năm thổi song song với đường bờ biển',
        ],
        correctIndex: 0,
        explanation: 'Ban ngày đất liền nóng nhanh hơn mặt biển nên hình thành áp thấp trên đất liền, áp cao trên biển; gió thổi từ biển vào đất liền.',
      },
    ],
    applicationExercise: 'Giải thích cơ chế hình thành hiệu ứng gió phơn Tây Nam khô nóng ở Bắc Trung Bộ Việt Nam.',
  }),
  createLesson({
    id: 'dl10-b10',
    code: 'Bài 10',
    grade: 10,
    chapterNumber: 4,
    chapterTitle: 'Chương 4. Khí quyển',
    title: 'Mưa',
    objectives: [
      'Phân tích được các nhân tố ảnh hưởng đến lượng mưa.',
      'Trình bày được sự phân bố lượng mưa trên Trái Đất.',
    ],
    requiredOutcomes: [
      'Phân tích được 5 nhân tố ảnh hưởng tới lượng mưa: khí áp, frông, gió, dòng biển, địa hình.',
      'Đọc bản đồ phân bố lượng mưa thế giới và phân tích biểu đồ nhiệt độ – lượng mưa.',
    ],
    coreKnowledge: [
      {
        heading: 'Nhân tố ảnh hưởng và phân bố mưa',
        points: [
          'Khí áp thấp (Xích đạo, ôn đới) mưa nhiều; khí áp cao (cận nhiệt đới, cực) mưa ít.',
          'Vùng có dòng biển nóng đi qua mưa nhiều; vùng có dòng biển lạnh đi qua khô hạn, dễ hình thành hoang mạc ven biển.',
          'Sườn đón gió mưa nhiều (tăng đến một độ cao nhất định rồi giảm); sườn khuất gió ít mưa.',
        ],
      },
    ],
    visualSummary: 'Quan hệ giữa hoàn lưu khí áp, dòng biển, địa hình và sự phân bố mưa theo vĩ độ.',
    mapFocus: 'Bản đồ phân bố lượng mưa trung bình năm thế giới.',
    simulationIds: ['water-cycle', 'atmosphere-wind', 'ocean-currents'],
    discoveryActivity: 'Quan sát mô phỏng Vòng tuần hoàn nước và điều chỉnh nhiệt độ mặt biển để theo dõi mức độ bốc hơi và lượng mưa.',
    practiceActivity: 'Vẽ biểu đồ kết hợp nhiệt độ – lượng mưa cho trạm Hà Nội bằng công cụ Biểu đồ địa lí.',
    reinforcement: [
      {
        id: 'q10-10-1',
        question: 'Khu vực nào trên Trái Đất có lượng mưa trung bình năm lớn nhất?',
        options: ['Vùng Xích đạo', 'Vùng chí tuyến', 'Vùng cực', 'Nội địa sâu ôn đới'],
        correctIndex: 0,
        explanation: 'Vùng Xích đạo có nhiệt độ cao, bốc hơi mạnh, áp thấp thường xuyên và dải hội tụ nhiệt đới nên mưa nhiều nhất Trái Đất.',
      },
    ],
    applicationExercise: 'Giải thích vì sao hoang mạc A-ta-ca-ma nằm ngay sát bờ Thái Bình Dương nhưng lại cực kì khô hạn.',
  }),
  createLesson({
    id: 'dl10-b11',
    code: 'Bài 11',
    grade: 10,
    chapterNumber: 5,
    chapterTitle: 'Chương 5. Thủy quyển',
    title: 'Thủy quyển, nước trên lục địa',
    objectives: [
      'Trình bày được khái niệm thủy quyển và vòng tuần hoàn nước.',
      'Phân tích được các nhân tố ảnh hưởng đến chế độ nước sông và vai trò của hồ, nước ngầm, băng tuyết.',
    ],
    requiredOutcomes: [
      'Trình bày được vòng tuần hoàn nước trên Trái Đất.',
      'Phân tích được nhân tố ảnh hưởng đến chế độ nước sông (chế độ mưa, băng tuyết tan, địa hình, thực vật, hồ đầm).',
      'Nêu được vai trò và giải pháp bảo vệ nguồn nước ngọt.',
    ],
    coreKnowledge: [
      {
        heading: 'Vòng tuần hoàn nước và sông ngòi',
        points: [
          'Vòng tuần hoàn lớn gồm: bốc hơi → ngưng tụ tạo mây → gió đưa vào lục địa → mưa/tuyết → dòng chảy mặt & thấm tạo nước ngầm → chảy ra biển.',
          'Chế độ nước sông phụ thuộc chặt chẽ vào nguồn cung cấp nước (mưa, băng tuyết, nước ngầm) và đặc điểm bề mặt lưu vực (địa hình, hồ đầm, lớp phủ thực vật).',
        ],
      },
    ],
    visualSummary: 'Mô phỏng 2D/3D Vòng tuần hoàn nước và Lưu vực sông với thanh điều chỉnh lượng mưa, độ dốc, độ che phủ rừng.',
    mapFocus: 'Các hệ thống sông lớn trên thế giới và Việt Nam.',
    simulationIds: ['water-cycle', 'river-basin'],
    discoveryActivity: 'Chạy mô phỏng Sông ngòi – Lưu vực với 2 kịch bản: rừng che phủ 85% và rừng suy giảm còn 15% để so sánh đỉnh lũ.',
    practiceActivity: 'Sắp xếp đúng các khâu của vòng tuần hoàn nước trong trò chơi Sắp xếp vòng tuần hoàn nước.',
    reinforcement: [
      {
        id: 'q10-11-1',
        question: 'Lớp phủ thực vật dày đặc trong lưu vực sông có tác dụng chủ yếu nào sau đây?',
        options: [
          'Điều hòa dòng chảy, tăng lượng nước thấm xuống đất và giảm lũ lụt',
          'Làm tăng tốc độ dòng chảy mặt và tăng mạnh xói mòn',
          'Ngăn hoàn toàn quá trình bốc hơi và ngưng tụ',
          'Làm giảm lượng nước ngầm trong tầng đất đá',
        ],
        correctIndex: 0,
        explanation: 'Tán cây và thảm mục giữ lại một phần nước mưa, giúp nước thấm từ từ xuống đất, làm chậm đỉnh lũ và bổ sung nguồn nước ngầm mùa cạn.',
      },
    ],
    applicationExercise: 'Phân tích vai trò của hồ điều hòa và rừng đầu nguồn đối với chế độ nước sông Hồng.',
  }),
  createLesson({
    id: 'dl10-b12',
    code: 'Bài 12',
    grade: 10,
    chapterNumber: 5,
    chapterTitle: 'Chương 5. Thủy quyển',
    title: 'Nước biển và đại dương',
    objectives: [
      'Nêu được tính chất nhiệt độ và độ muối của nước biển và đại dương.',
      'Phân tích được nguyên nhân và biểu hiện của sóng biển, thủy triều và dòng biển.',
    ],
    requiredOutcomes: [
      'Trình bày được tính chất của nước biển và đại dương (nhiệt độ, độ muối).',
      'Giải thích được nguyên nhân hình thành sóng biển, thủy triều (triều cường, triều kém) và quy luật phân bố các dòng biển nóng, lạnh.',
    ],
    coreKnowledge: [
      {
        heading: 'Tính chất và vận động nước biển',
        points: [
          'Độ muối trung bình của đại dương thế giới khoảng 35‰, lớn nhất ở vùng chí tuyến (khoảng 36,8‰).',
          'Sóng biển chủ yếu do gió gây ra; sóng thần do động đất hoặc núi lửa ngầm dưới đáy biển.',
          'Thủy triều do sức hút của Mặt Trăng và Mặt Trời: triều cường khi Mặt Trời – Trái Đất – Mặt Trăng thẳng hàng (ngày trăng tròn, không trăng); triều kém khi vuông góc.',
          'Dòng biển nóng xuất phát từ hai bên Xích đạo chảy về hướng Tây, gặp lục địa chuyển hướng về cực; dòng biển lạnh chảy từ vĩ độ cao về Xích đạo.',
        ],
      },
    ],
    visualSummary: 'Mô phỏng 2D/3D Thủy triều (lí tưởng hóa) và hệ thống Dòng biển nóng – lạnh trên địa cầu 3D.',
    mapFocus: 'Bản đồ các dòng biển nóng và dòng biển lạnh thế giới.',
    simulationIds: ['tides-waves', 'ocean-currents'],
    discoveryActivity: 'Xoay vị trí Mặt Trăng trong mô phỏng Thủy triều để quan sát khi nào xuất hiện triều cường và triều kém.',
    practiceActivity: 'Quan sát dòng biển nóng Gơn-xtrim và dòng biển lạnh Pê-ru trên mô phỏng Dòng biển để nêu ảnh hưởng tới khí hậu.',
    reinforcement: [
      {
        id: 'q10-12-1',
        question: 'Dao động thủy triều lớn nhất (triều cường) xảy ra khi Mặt Trăng, Trái Đất và Mặt Trời ở vị trí nào?',
        options: [
          'Nằm thẳng hàng với nhau (ngày không trăng và trăng tròn)',
          'Tạo thành góc vuông 90° (ngày trăng khuyết)',
          'Chỉ xảy ra vào ngày Hạ chí 22/6',
          'Khi Mặt Trăng ở điểm xa Trái Đất nhất và vuông góc Mặt Trời',
        ],
        correctIndex: 0,
        explanation: 'Khi Mặt Trăng, Trái Đất và Mặt Trời thẳng hàng, lực hấp dẫn của Mặt Trăng và Mặt Trời cộng hưởng cùng phương tạo biên độ triều lớn nhất (triều cường).',
      },
    ],
    applicationExercise: 'Liên hệ cách người dân ven biển Việt Nam vận dụng quy luật thủy triều trong đánh bắt thủy sản và làm muối.',
  }),
  createLesson({
    id: 'dl10-b13',
    code: 'Bài 13',
    grade: 10,
    chapterNumber: 6,
    chapterTitle: 'Chương 6. Sinh quyển',
    title: 'Đất và sinh quyển',
    objectives: [
      'Phân tích được các nhân tố hình thành đất và cấu tạo phẫu diện đất.',
      'Trình bày được khái niệm sinh quyển và các nhân tố ảnh hưởng đến sự phát triển, phân bố sinh vật.',
    ],
    requiredOutcomes: [
      'Trình bày được khái niệm đất, lớp vỏ phong hóa và 6 nhân tố hình thành đất.',
      'Trình bày được khái niệm sinh quyển, đặc điểm và các nhân tố ảnh hưởng đến phân bố sinh vật.',
    ],
    coreKnowledge: [
      {
        heading: 'Đất và sinh quyển',
        points: [
          '6 nhân tố hình thành đất: đá mẹ, khí hậu, sinh vật, địa hình, thời gian và con người.',
          'Phẫu diện đất điển hình gồm các tầng: tầng thảm mục (O), tầng mùn (A), tầng tích tụ (B), tầng đá mẹ phong hóa (C) và đá gốc (R).',
          'Sự phân bố sinh vật chịu tác động mạnh của khí hậu (nhiệt, ẩm, ánh sáng), đất, địa hình, sinh vật và con người.',
        ],
      },
    ],
    visualSummary: 'Mô phỏng 2D/3D phẫu diện các tầng đất và sự phân hóa thảm thực vật theo độ cao và vĩ độ.',
    mapFocus: 'Bản đồ các nhóm đất và kiểu thảm thực vật chính trên Trái Đất.',
    simulationIds: ['soil-biosphere'],
    discoveryActivity: 'Tách từng tầng trong mô phỏng Đất và Sinh quyển để xem vai trò của rễ cây, vi sinh vật và đá mẹ.',
    practiceActivity: 'Thay đổi độ cao từ 0 m lên 3 000 m trong mô phỏng để quan sát sự chuyển tiếp các vành đai thực vật.',
    reinforcement: [
      {
        id: 'q10-13-1',
        question: 'Nhân tố nào đóng vai trò chủ đạo trong việc cung cấp chất hữu cơ và hình thành độ phì của đất?',
        options: ['Sinh vật', 'Đá mẹ', 'Địa hình', 'Thời gian'],
        correctIndex: 0,
        explanation: 'Sinh vật (thực vật cung cấp xác hữu cơ, vi sinh vật phân giải tạo mùn, động vật làm tơi xốp đất) giữ vai trò chủ đạo trong hình thành độ phì.',
      },
    ],
    applicationExercise: 'Phân tích ảnh hưởng của độ cao địa hình đến sự phân bố đất và thực vật ở dãy Hoàng Liên Sơn.',
  }),
  createLesson({
    id: 'dl10-b14',
    code: 'Bài 14',
    grade: 10,
    chapterNumber: 7,
    chapterTitle: 'Chương 7. Một số quy luật của vỏ địa lí',
    title: 'Vỏ địa lí, quy luật thống nhất và hoàn chỉnh, quy luật địa đới và phi địa đới',
    objectives: [
      'Hiểu bản chất lớp vỏ địa lí và 3 quy luật cơ bản: thống nhất và hoàn chỉnh, địa đới, phi địa đới.',
      'Vận dụng giải thích các hiện tượng tự nhiên và ý nghĩa thực tiễn bảo vệ môi trường.',
    ],
    requiredOutcomes: [
      'Trình bày được khái niệm vỏ địa lí và quy luật thống nhất và hoàn chỉnh.',
      'Trình bày được biểu hiện và nguyên nhân của quy luật địa đới, quy luật phi địa đới (đai cao và địa ô).',
    ],
    coreKnowledge: [
      {
        heading: 'Ba quy luật tự nhiên lớn',
        points: [
          'Quy luật thống nhất và hoàn chỉnh: các thành phần tự nhiên tác động qua lại mật thiết; một thành phần thay đổi kéo theo các thành phần khác biến đổi.',
          'Quy luật địa đới: sự thay đổi có quy luật của tất cả các thành phần địa lí theo vĩ độ (nguyên nhân: Trái Đất hình cầu và góc chiếu bức xạ Mặt Trời giảm từ Xích đạo về cực).',
          'Quy luật phi địa đới: phân bố không phụ thuộc vào tính chất phân bố theo địa đới, gồm quy luật đai cao (do giảm nhiệt theo độ cao) và quy luật địa ô (do phân bố đất liền – biển và dãy núi kinh tuyến).',
        ],
      },
    ],
    visualSummary: 'Sơ đồ tương tác 5 quyển tự nhiên và so sánh phân hóa theo vĩ độ (địa đới) vs độ cao (đai cao).',
    mapFocus: 'Các đới thiên nhiên theo vĩ độ và các đai cao trên núi.',
    simulationIds: ['soil-biosphere', 'earth-motion'],
    discoveryActivity: 'Điều chỉnh đồng thời vĩ độ và độ cao trong mô phỏng Đất & Sinh quyển để đối chiếu quy luật địa đới và đai cao.',
    practiceActivity: 'Lấy một ví dụ cho thấy khi con người chặt phá rừng đầu nguồn sẽ gây biến đổi dây chuyền đến đất, sông ngòi và khí hậu địa phương.',
    reinforcement: [
      {
        id: 'q10-14-1',
        question: 'Nguyên nhân chủ yếu tạo nên quy luật đai cao là gì?',
        options: [
          'Sự giảm nhanh của nhiệt độ theo độ cao cùng sự thay đổi độ ẩm và lượng mưa ở miền núi',
          'Hình dạng khối cầu của Trái Đất làm góc nhập xạ giảm từ Xích đạo về cực',
          'Sự phân bố đất liền và biển đại dương theo chiều kinh tuyến',
          'Chuyển động tự quay quanh trục từ Tây sang Đông của Trái Đất',
        ],
        correctIndex: 0,
        explanation: 'Quy luật đai cao thuộc nhóm phi địa đới, nguyên nhân trực tiếp do nhiệt độ giảm theo độ cao và sự thay đổi ẩm – mưa theo sườn núi.',
      },
    ],
    applicationExercise: 'Giải thích vì sao trước khi xây dựng một công trình thủy điện lớn cần đánh giá tác động môi trường toàn diện theo quy luật thống nhất và hoàn chỉnh.',
  }),
  createLesson({
    id: 'dl10-b15',
    code: 'Bài 15',
    grade: 10,
    chapterNumber: 8,
    chapterTitle: 'Chương 8. Địa lí dân cư',
    title: 'Dân số, gia tăng dân số, cơ cấu dân số, phân bố dân cư và đô thị hóa',
    objectives: [
      'Nắm được các chỉ số gia tăng dân số, các loại cơ cấu dân số và tháp dân số.',
      'Phân tích được các nhân tố ảnh hưởng đến phân bố dân cư và đô thị hóa.',
    ],
    requiredOutcomes: [
      'Phân biệt được gia tăng tự nhiên và gia tăng cơ học; đọc và phân tích tháp dân số.',
      'Tính được tỉ suất sinh, tử, gia tăng tự nhiên, mật độ dân số và tỉ lệ dân thành thị.',
      'Phân tích được tác động tích cực và hạn chế của đô thị hóa.',
    ],
    coreKnowledge: [
      {
        heading: 'Dân số và đô thị hóa',
        points: [
          'Tỉ suất gia tăng tự nhiên Tg (%) = (S − T) / 10 (với S, T tính bằng ‰).',
          'Ba kiểu tháp dân số cơ bản: kiểu mở rộng (dân số trẻ), kiểu ổn định và kiểu thu hẹp (dân số già).',
          'Mật độ dân số = Dân số / Diện tích (người/km²); phân bố dân cư không đều, tập trung đông ở đồng bằng châu thổ, ven biển, đô thị lớn.',
        ],
      },
    ],
    visualSummary: 'Biểu đồ tháp dân số động và bản đồ phân bố dân cư – luồng đô thị hóa.',
    mapFocus: 'Bản đồ mật độ dân số và các siêu đô thị trên thế giới.',
    simulationIds: ['socio-economic'],
    discoveryActivity: 'Dùng Công cụ Biểu đồ địa lí chọn dạng Tháp dân số để quan sát cấu trúc nhóm tuổi 0–14, 15–64 và ≥65.',
    practiceActivity: 'Thực hành tính mật độ dân số, tỉ suất gia tăng tự nhiên và tỉ lệ dân thành thị trong Công cụ tính toán địa lí.',
    reinforcement: [
      {
        id: 'q10-15-1',
        question: 'Một quốc gia có tỉ suất sinh thô 15,2‰ và tỉ suất tử thô 6,2‰. Tỉ suất gia tăng dân số tự nhiên của quốc gia đó là bao nhiêu?',
        options: ['0,90%', '9,0%', '2,14%', '0,09%'],
        correctIndex: 0,
        explanation: 'Tg = (15,2 − 6,2) / 10 = 9,0 / 10 = 0,90%.',
      },
    ],
    applicationExercise: 'Phân tích những thách thức của quá trình già hóa dân số ở các nước phát triển và đô thị hóa tự phát ở các nước đang phát triển.',
  }),
  createLesson({
    id: 'dl10-b16',
    code: 'Bài 16',
    grade: 10,
    chapterNumber: 9,
    chapterTitle: 'Chương 9. Nguồn lực, cơ cấu kinh tế và các ngành kinh tế',
    title: 'Nguồn lực phát triển kinh tế, cơ cấu nền kinh tế và các ngành nông nghiệp, công nghiệp, dịch vụ, phát triển bền vững',
    objectives: [
      'Phân loại được các nguồn lực và cơ cấu nền kinh tế.',
      'Hiểu vai trò, đặc điểm phân bố nông – lâm – thủy sản, công nghiệp, dịch vụ và mục tiêu phát triển bền vững.',
    ],
    requiredOutcomes: [
      'Phân loại nguồn lực (vị trí địa lí, tự nhiên, kinh tế – xã hội; trong nước – ngoài nước).',
      'Trình bày được vai trò, đặc điểm của nông nghiệp, công nghiệp, dịch vụ (GTVT, thương mại, du lịch) và ý nghĩa của tăng trưởng xanh, phát triển bền vững.',
    ],
    coreKnowledge: [
      {
        heading: 'Cơ cấu kinh tế và các ngành sản xuất',
        points: [
          'Cơ cấu nền kinh tế gồm: cơ cấu ngành (Nông – lâm – thủy sản; Công nghiệp – xây dựng; Dịch vụ), cơ cấu thành phần kinh tế và cơ cấu lãnh thổ.',
          'Nông nghiệp phụ thuộc đất trồng và điều kiện tự nhiên, có tính mùa vụ; Công nghiệp gồm hai giai đoạn, tập trung cao về không gian; Dịch vụ ngày càng chiếm tỉ trọng lớn trong GDP toàn cầu.',
          'Phát triển bền vững bảo đảm hài hòa 3 trụ cột: tăng trưởng kinh tế, tiến bộ công bằng xã hội và bảo vệ tài nguyên môi trường.',
        ],
      },
    ],
    visualSummary: 'Mô phỏng dòng chảy sản xuất, giao thông, thương mại và biểu đồ chuyển dịch cơ cấu GDP.',
    mapFocus: 'Các trung tâm công nghiệp, tuyến giao thông biển và luồng thương mại quốc tế.',
    simulationIds: ['socio-economic'],
    discoveryActivity: 'Mở mô phỏng Địa lí kinh tế – xã hội để quan sát sự phân bố nông nghiệp, công nghiệp và các tuyến hàng hải.',
    practiceActivity: 'Vẽ biểu đồ miền hoặc biểu đồ tròn thể hiện cơ cấu GDP theo ngành bằng Công cụ Biểu đồ địa lí.',
    reinforcement: [
      {
        id: 'q10-16-1',
        question: 'Trong nền kinh tế hiện đại, xu hướng chuyển dịch cơ cấu ngành kinh tế trên thế giới là gì?',
        options: [
          'Giảm tỉ trọng nông – lâm – thủy sản, tăng tỉ trọng ngành dịch vụ',
          'Tăng tỉ trọng nông nghiệp, giảm nhanh tỉ trọng dịch vụ',
          'Giảm cả công nghiệp và dịch vụ để tập trung khai khoáng',
          'Giữ nguyên tỉ trọng các ngành không thay đổi theo thời gian',
        ],
        correctIndex: 0,
        explanation: 'Cùng với công nghiệp hóa và kinh tế tri thức, tỉ trọng nông – lâm – thủy sản giảm dần trong khi tỉ trọng khu vực dịch vụ tăng lên chiếm ưu thế.',
      },
    ],
    applicationExercise: 'Đề xuất 3 giải pháp phát triển tăng trưởng xanh tại địa phương em.',
  }),
  createLesson({
    id: 'dl10-cd1',
    code: 'Chuyên đề 10',
    grade: 10,
    chapterNumber: 10,
    chapterTitle: 'Chuyên đề học tập Địa lí 10',
    title: 'Biến đổi khí hậu · Đô thị hóa · Phương pháp viết báo cáo địa lí',
    isElectiveTopic: true,
    objectives: [
      'Phân tích biểu hiện, nguyên nhân, hậu quả và giải pháp ứng phó biến đổi khí hậu.',
      'Rèn luyện kĩ năng thu thập, xử lí số liệu và viết báo cáo địa lí khoa học.',
    ],
    requiredOutcomes: [
      'Trình bày được biểu hiện và giải pháp thích ứng, giảm nhẹ biến đổi khí hậu.',
      'Viết được báo cáo địa lí có cấu trúc chuẩn, trích dẫn nguồn số liệu minh bạch.',
    ],
    coreKnowledge: [
      {
        heading: 'Ba chuyên đề lựa chọn lớp 10',
        points: [
          'Chuyên đề 10.1: Biến đổi khí hậu (nóng lên toàn cầu, nước biển dâng, thời tiết cực đoan, năng lượng tái tạo).',
          'Chuyên đề 10.2: Đô thị hóa (siêu đô thị, đô thị thông minh, giải quyết ùn tắc và ô nhiễm).',
          'Chuyên đề 10.3: Phương pháp viết báo cáo địa lí (đặt vấn đề, xử lí số liệu, biểu đồ, kết luận, nguồn).',
        ],
      },
    ],
    visualSummary: 'Mô phỏng tác động biến đổi khí hậu (xâm nhập mặn, bão, mực nước biển) và đô thị hóa.',
    mapFocus: 'Các khu vực chịu rủi ro cao trước biến đổi khí hậu.',
    simulationIds: ['vietnam-disasters', 'socio-economic'],
    discoveryActivity: 'So sánh tác động trước và sau khi có biện pháp thích ứng trong mô phỏng Thiên tai Việt Nam.',
    practiceActivity: 'Lập dàn ý một báo cáo địa lí ngắn về biến đổi khí hậu tại tỉnh/thành phố em sinh sống.',
    reinforcement: [
      {
        id: 'q10-cd-1',
        question: 'Nhóm giải pháp nào thuộc chiến lược "giảm nhẹ" biến đổi khí hậu?',
        options: [
          'Chuyển đổi sang năng lượng tái tạo và trồng rừng hấp thụ CO₂',
          'Xây dựng đê biển kiên cố chống triều cường',
          'Chuyển đổi cơ cấu cây trồng chịu mặn ở vùng ven biển',
          'Di dời dân cư khỏi vùng sạt lở bờ sông',
        ],
        correctIndex: 0,
        explanation: 'Giảm nhẹ biến đổi khí hậu tập trung vào giảm phát thải khí nhà kính và tăng bể hấp thụ carbon (trồng rừng, năng lượng sạch).',
      },
    ],
    applicationExercise: 'Thu thập số liệu nhiệt độ trung bình tại địa phương trong 5 năm gần đây và vẽ biểu đồ đường nhận xét.',
  }),

  // ===================== ĐỊA LÍ 11 =====================
  createLesson({
    id: 'dl11-b1',
    code: 'Bài 1–4',
    grade: 11,
    chapterNumber: 1,
    chapterTitle: 'Phần I. Một số vấn đề về kinh tế – xã hội thế giới',
    title: 'Sự khác biệt về trình độ phát triển · Toàn cầu hóa, khu vực hóa · Các tổ chức quốc tế và an ninh toàn cầu',
    objectives: [
      'Phân biệt nhóm nước phát triển và đang phát triển theo các chỉ tiêu kinh tế – xã hội.',
      'Phân tích biểu hiện, hệ quả của toàn cầu hóa, khu vực hóa và các vấn đề an ninh toàn cầu.',
    ],
    requiredOutcomes: [
      'Phân biệt được nhóm nước phát triển và đang phát triển qua GNI/người, cơ cấu kinh tế và chỉ số HDI.',
      'Trình bày được biểu hiện và tác động của toàn cầu hóa, khu vực hóa; vai trò của LHQ, WTO, IMF, APEC.',
      'Nêu được các vấn đề an ninh toàn cầu: lương thực, năng lượng, nguồn nước, an ninh mạng và bảo vệ hòa bình.',
    ],
    coreKnowledge: [
      {
        heading: 'Phân hóa trình độ phát triển',
        points: [
          'Nhóm nước phát triển: GNI/người cao, dịch vụ chiếm tỉ trọng rất cao trong GDP, chỉ số phát triển con người (HDI) ở mức rất cao.',
          'Nhóm nước đang phát triển: GNI/người trung bình hoặc thấp, đang đẩy mạnh công nghiệp hóa, cơ cấu dân số trẻ hơn nhưng phân hóa giàu nghèo còn lớn.',
        ],
      },
      {
        heading: 'Toàn cầu hóa, khu vực hóa và an ninh toàn cầu',
        points: [
          'Toàn cầu hóa thể hiện qua thương mại thế giới tăng nhanh, đầu tư nước ngoài (FDI) mở rộng, thị trường tài chính quốc tế và vai trò các công ty đa quốc gia.',
          'An ninh phi truyền thống (lương thực, năng lượng, nguồn nước, biến đổi khí hậu, an ninh mạng) đòi hỏi hợp tác đa phương toàn cầu.',
        ],
      },
    ],
    visualSummary: 'Bản đồ luồng thương mại, FDI toàn cầu và bảng so sánh nhóm nước phát triển – đang phát triển.',
    mapFocus: 'Các tuyến thương mại hàng hải và trung tâm tài chính lớn trên thế giới.',
    simulationIds: ['socio-economic'],
    discoveryActivity: 'Sử dụng Công cụ so sánh quốc gia ngay trong phân hệ Học tập để đối chiếu Hoa Kỳ, Nhật Bản với Trung Quốc và ASEAN.',
    practiceActivity: 'Tính cán cân xuất nhập khẩu và tỉ trọng xuất khẩu của một nền kinh tế bằng Công cụ tính toán.',
    reinforcement: [
      {
        id: 'q11-1-1',
        question: 'Chỉ số HDI (Chỉ số phát triển con người) được tổng hợp từ ba tiêu chí nào?',
        options: [
          'Thu nhập (GNI/người), tuổi thọ trung bình và trình độ giáo dục',
          'Diện tích lãnh thổ, quy mô dân số và sản lượng công nghiệp',
          'Tổng kim ngạch xuất khẩu, vốn FDI và tỉ lệ đô thị hóa',
          'Mật độ đường giao thông, số trường đại học và tỉ suất sinh',
        ],
        correctIndex: 0,
        explanation: 'Theo UNDP, HDI đánh giá phát triển con người dựa trên 3 phương diện: sức khỏe (tuổi thọ), tri thức (số năm đi học) và mức sống (GNI/người theo PPP).',
      },
    ],
    applicationExercise: 'Phân tích cơ hội và thách thức của Việt Nam khi tham gia sâu vào chuỗi cung ứng toàn cầu.',
  }),
  createLesson({
    id: 'dl11-b5',
    code: 'Khu vực 1',
    grade: 11,
    chapterNumber: 2,
    chapterTitle: 'Phần II. Địa lí khu vực',
    title: 'Khu vực Mĩ La-tinh · Liên minh châu Âu (EU)',
    objectives: [
      'Phân tích điều kiện tự nhiên, dân cư và kinh tế khu vực Mĩ La-tinh.',
      'Trình bày vị thế, thị trường chung và hợp tác của Liên minh châu Âu (EU).',
    ],
    requiredOutcomes: [
      'Phân tích được thuận lợi và thách thức của tự nhiên, dân cư, đô thị hóa đối với kinh tế Mĩ La-tinh.',
      'Chứng minh được EU là một trung tâm kinh tế hàng đầu thế giới với 4 quyền tự do lưu thông và đồng tiền chung Ơ-rô.',
    ],
    coreKnowledge: [
      {
        heading: 'Mĩ La-tinh',
        points: [
          'Tài nguyên thiên nhiên phong phú (rừng A-ma-dôn, khoáng sản đồng, sắt, dầu mỏ, đất màu mỡ); tốc độ đô thị hóa cao nhưng còn tự phát.',
          'Kinh tế tăng trưởng không đồng đều, phụ thuộc nhiều vào xuất khẩu nông sản, khoáng sản và vốn đầu tư nước ngoài.',
        ],
      },
      {
        heading: 'Liên minh châu Âu (EU)',
        points: [
          '27 quốc gia thành viên (sau khi Anh rời EU năm 2020), là thị trường chung duy nhất với 4 tự do lưu thông: hàng hóa, dịch vụ, vốn và con người.',
          'Trung tâm kinh tế, thương mại và khoa học – công nghệ hàng đầu thế giới, dẫn đầu xu hướng kinh tế tuần hoàn và chuyển đổi năng lượng xanh.',
        ],
      },
    ],
    visualSummary: 'So sánh cấu trúc kinh tế, GDP và dân cư giữa EU và Mĩ La-tinh.',
    mapFocus: 'Bản đồ các quốc gia EU và khu vực Mĩ La-tinh.',
    simulationIds: ['socio-economic', 'ocean-currents'],
    discoveryActivity: 'Dùng Công cụ so sánh khu vực để đối chiếu quy mô GDP và GDP bình quân đầu người giữa EU và Mĩ La-tinh.',
    practiceActivity: 'Vẽ biểu đồ cột ghép so sánh GDP của EU, Hoa Kỳ và Trung Quốc.',
    reinforcement: [
      {
        id: 'q11-5-1',
        question: 'Bốn quyền tự do lưu thông cơ bản trong thị trường chung Liên minh châu Âu (EU) bao gồm những gì?',
        options: [
          'Tự do di chuyển con người, hàng hóa, dịch vụ và tiền vốn',
          'Tự do khai thác khoáng sản, đánh bắt cá, quân sự và thuế quan',
          'Tự do cư trú, bầu cử tổng thống, phát hành tiền riêng và ngoại giao',
          'Tự do xuất khẩu nông sản, giáo dục, y tế và hàng không vũ trụ',
        ],
        correctIndex: 0,
        explanation: 'Thị trường chung châu Âu (Single Market) dựa trên 4 trụ cột tự do lưu thông: hàng hóa, dịch vụ, vốn và lao động/con người.',
      },
    ],
    applicationExercise: 'Trình bày ý nghĩa của Hiệp định Thương mại Tự do Việt Nam – EU (EVFTA) đối với xuất khẩu nông sản Việt Nam.',
  }),
  createLesson({
    id: 'dl11-b6',
    code: 'Khu vực 2',
    grade: 11,
    chapterNumber: 2,
    chapterTitle: 'Phần II. Địa lí khu vực',
    title: 'Khu vực Đông Nam Á, ASEAN và khu vực Tây Nam Á',
    objectives: [
      'Phân tích điều kiện tự nhiên, dân cư, kinh tế Đông Nam Á và vai trò của ASEAN.',
      'Phân tích vị trí địa chính trị, tài nguyên dầu mỏ và đặc điểm kinh tế – xã hội Tây Nam Á.',
    ],
    requiredOutcomes: [
      'Phân biệt được tự nhiên Đông Nam Á lục địa và Đông Nam Á hải đảo; phân tích thành tựu và thách thức của ASEAN.',
      'Trình bày được vị trí địa lí chiến lược, nguồn tài nguyên dầu mỏ và các vấn đề phát triển của Tây Nam Á.',
    ],
    coreKnowledge: [
      {
        heading: 'Đông Nam Á và ASEAN',
        points: [
          'Vị trí cầu nối giữa lục địa Á – Âu và Ô-xtrây-li-a, án ngữ tuyến hàng hải quốc tế Ấn Độ Dương – Thái Bình Dương.',
          'ASEAN hướng tới xây dựng Cộng đồng với 3 trụ cột: Chính trị – An ninh, Kinh tế và Văn hóa – Xã hội.',
        ],
      },
      {
        heading: 'Tây Nam Á',
        points: [
          'Nằm ở ngã ba ba châu lục Á – Âu – Phi, kiểm soát kênh đào Xuy-ê và eo biển Hoóc-mút.',
          'Khí hậu nhiệt đới khô và cận nhiệt đới khô; sở hữu trữ lượng dầu mỏ và khí tự nhiên lớn nhất thế giới (tập trung quanh vịnh Péc-xích).',
        ],
      },
    ],
    visualSummary: 'Bản đồ so sánh vị trí chiến lược của Đông Nam Á và Tây Nam Á cùng biểu đồ xuất nhập khẩu.',
    mapFocus: 'Các tuyến hàng hải qua eo biển Ma-lắc-ca, Biển Đông và eo biển Hoóc-mút.',
    simulationIds: ['socio-economic', 'atmosphere-wind'],
    discoveryActivity: 'Tra cứu vị trí Đông Nam Á và Tây Nam Á trên quả địa cầu 3D và Atlat số.',
    practiceActivity: 'So sánh tiềm năng tự nhiên phát triển nông nghiệp của Đông Nam Á với Tây Nam Á.',
    reinforcement: [
      {
        id: 'q11-6-1',
        question: 'Tài nguyên khoáng sản nổi bật nhất, giữ vai trò chi phối nền kinh tế nhiều nước Tây Nam Á là gì?',
        options: ['Dầu mỏ và khí tự nhiên', 'Than đá và quặng sắt', 'Thiếc và bô-xít', 'Vàng và kim cương'],
        correctIndex: 0,
        explanation: 'Khu vực Tây Nam Á (đặc biệt quanh vịnh Péc-xích) nắm giữ tỉ trọng trữ lượng dầu mỏ và khí tự nhiên hàng đầu thế giới.',
      },
    ],
    applicationExercise: 'Phân tích vai trò và đóng góp nổi bật của Việt Nam từ khi gia nhập ASEAN năm 1995 đến nay.',
  }),
  createLesson({
    id: 'dl11-b7',
    code: 'Quốc gia 1–2',
    grade: 11,
    chapterNumber: 3,
    chapterTitle: 'Phần III. Địa lí quốc gia',
    title: 'Hợp chúng quốc Hoa Kỳ · Liên bang Nga',
    objectives: [
      'Phân tích điều kiện tự nhiên, dân cư và sức mạnh kinh tế của Hoa Kỳ.',
      'Phân tích đặc điểm tự nhiên (phần Tây – phần Đông), dân cư và kinh tế của Liên bang Nga.',
    ],
    requiredOutcomes: [
      'Giải thích được nguyên nhân Hoa Kỳ có nền kinh tế đứng đầu thế giới và sự dịch chuyển công nghiệp về phía Nam, ven Thái Bình Dương.',
      'Phân tích được sự phân hóa tự nhiên giữa phần phía Tây và phía Đông sông Ê-ni-xây của Liên bang Nga và tiềm năng phát triển kinh tế.',
    ],
    coreKnowledge: [
      {
        heading: 'Hợp chúng quốc Hoa Kỳ',
        points: [
          'Lãnh thổ rộng lớn (gồm phần trung tâm Bắc Mĩ, A-la-xca và Ha-oai), giàu tài nguyên khoáng sản, đất nông nghiệp phì nhiêu.',
          'Kinh tế hàng đầu thế giới về quy mô GDP, khoa học – công nghệ, tài chính, dịch vụ (chiếm ~80% GDP) và nông nghiệp hàng hóa hiện đại.',
        ],
      },
      {
        heading: 'Liên bang Nga',
        points: [
          'Quốc gia có diện tích lớn nhất thế giới (>17 triệu km²), nằm trên hai châu lục Á – Âu; sông Ê-ni-xây chia địa hình thành phần phía Tây (đồng bằng Đông Âu, Tây Xi-bia) và phần phía Đông (cao nguyên Trung Xi-bia, miền núi).',
          'Giàu tài nguyên năng lượng (dầu mỏ, khí tự nhiên, than đá), rừng taiga lớn nhất thế giới; công nghiệp năng lượng, luyện kim, vũ trụ và quốc phòng phát triển mạnh.',
        ],
      },
    ],
    visualSummary: 'Bảng đối chiếu diện tích, dân số, GDP, cơ cấu kinh tế và lát cắt địa hình Hoa Kỳ – Liên bang Nga.',
    mapFocus: 'Phân bố công nghiệp và nông nghiệp Hoa Kỳ; ranh giới sông Ê-ni-xây ở Liên bang Nga.',
    simulationIds: ['socio-economic', 'earth-motion'],
    discoveryActivity: 'Dùng Công cụ so sánh quốc gia để so sánh Hoa Kỳ và Liên bang Nga về diện tích, dân số, mật độ và GDP.',
    practiceActivity: 'Vẽ biểu đồ cơ cấu GDP theo ngành của Hoa Kỳ và Liên bang Nga rồi nhận xét.',
    reinforcement: [
      {
        id: 'q11-7-1',
        question: 'Ranh giới tự nhiên chia lãnh thổ Liên bang Nga thành hai phần địa hình rõ rệt phía Tây và phía Đông là con sông nào?',
        options: ['Sông Ê-ni-xây', 'Sông Von-ga', 'Sông Ô-bi', 'Sông Lê-na'],
        correctIndex: 0,
        explanation: 'Sông Ê-ni-xây là ranh giới phân chia phần phía Tây chủ yếu là đồng bằng, vùng trũng với phần phía Đông chủ yếu là cao nguyên và núi.',
      },
    ],
    applicationExercise: 'Giải thích vì sao sản xuất công nghiệp Hoa Kỳ có xu hướng dịch chuyển từ vùng Đông Bắc sang vùng phía Nam và ven Thái Bình Dương (Vành đai Mặt Trời).',
  }),
  createLesson({
    id: 'dl11-b8',
    code: 'Quốc gia 3–5',
    grade: 11,
    chapterNumber: 3,
    chapterTitle: 'Phần III. Địa lí quốc gia',
    title: 'Nhật Bản · Cộng hòa Nhân dân Trung Hoa · Ô-xtrây-li-a',
    objectives: [
      'Phân tích đặc điểm quần đảo, tài nguyên hạn chế nhưng kinh tế công nghệ cao của Nhật Bản.',
      'Phân tích sự phân hóa miền Đông – miền Tây và quy mô kinh tế của Trung Quốc.',
      'Phân tích điều kiện tự nhiên đặc thù và thế mạnh khoáng sản, nông nghiệp, dịch vụ của Ô-xtrây-li-a.',
    ],
    requiredOutcomes: [
      'Giải thích được cách Nhật Bản khắc phục hạn chế tự nhiên (động đất, núi lửa, nghèo khoáng sản) và già hóa dân số để phát triển kinh tế hàng đầu.',
      'Phân biệt được tự nhiên, dân cư và kinh tế giữa miền Đông và miền Tây Trung Quốc.',
      'Trình bày được đặc điểm tự nhiên và các ngành kinh tế thế mạnh của Ô-xtrây-li-a.',
    ],
    coreKnowledge: [
      {
        heading: 'Nhật Bản',
        points: [
          'Quốc đảo ở Đông Á (4 đảo chính: Hô-cai-đô, Hôn-su, Xi-cô-cư, Kiu-xiu), nhiều động đất và núi lửa do nằm trên vành đai lửa Thái Bình Dương; ngư trường phong phú nơi gặp gỡ dòng biển nóng Cư-rô-si-ô và lạnh Ô-i-a-si-ô.',
          'Dân số già hóa mạnh; nền kinh tế tri thức, dẫn đầu về rô-bốt, điện tử, ô tô, đóng tàu và giao thông vận tải biển.',
        ],
      },
      {
        heading: 'Trung Quốc',
        points: [
          'Kinh tuyến 105°Đ chia lãnh thổ thành miền Đông (đồng bằng châu thổ màu mỡ, khí hậu gió mùa, tập trung >90% dân số và các trung tâm kinh tế lớn) và miền Tây (núi cao, sơn nguyên, hoang mạc, giàu khoáng sản và thủy năng).',
          'Nền kinh tế lớn thứ hai thế giới, công xưởng sản xuất và thương mại toàn cầu.',
        ],
      },
      {
        heading: 'Ô-xtrây-li-a',
        points: [
          'Quốc gia chiếm trọn một lục địa ở Nam bán cầu; khí hậu khô hạn ở trung tâm, sinh vật đặc hữu phong phú; giàu khoáng sản (quặng sắt, than đá, bô-xít, uranium).',
          'Kinh tế phát triển cao, thế mạnh nổi bật về dịch vụ (giáo dục, tài chính, du lịch), công nghiệp khai khoáng và nông nghiệp xuất khẩu (lúa mì, len cừu, thịt bò).',
        ],
      },
    ],
    visualSummary: 'So sánh đa chiều Nhật Bản – Trung Quốc – Ô-xtrây-li-a bằng biểu đồ tương tác.',
    mapFocus: 'Vành đai công nghiệp Thái Bình Dương (Nhật Bản), miền Đông – Tây Trung Quốc và phân bố khoáng sản Ô-xtrây-li-a.',
    simulationIds: ['plate-tectonics', 'ocean-currents', 'socio-economic'],
    discoveryActivity: 'So sánh Nhật Bản, Trung Quốc và Ô-xtrây-li-a trong Công cụ so sánh quốc gia về mật độ dân số và GDP/người.',
    practiceActivity: 'Giải thích hiện tượng gặp gỡ dòng biển nóng – lạnh quanh quần đảo Nhật Bản trong mô phỏng Dòng biển.',
    reinforcement: [
      {
        id: 'q11-8-1',
        question: 'Nguyên nhân tự nhiên quan trọng giúp vùng biển Nhật Bản hình thành nhiều ngư trường lớn là gì?',
        options: [
          'Nơi gặp gỡ giữa dòng biển nóng Cư-rô-si-ô và dòng biển lạnh Ô-i-a-si-ô',
          'Vùng biển nằm hoàn toàn trong đới khí hậu xích đạo nóng quanh năm',
          'Thềm lục địa Nhật Bản bằng phẳng và hoàn toàn không có bão',
          'Không có hoạt động kiến tạo mảng và núi lửa ngầm',
        ],
        correctIndex: 0,
        explanation: 'Nơi giao nhau của dòng biển nóng và dòng biển lạnh giàu sinh vật phù du tạo điều kiện lí tưởng cho nhiều loài cá sinh sống.',
      },
    ],
    applicationExercise: 'Phân tích bài học kinh nghiệm từ sự phát triển kinh tế tri thức của Nhật Bản đối với quá trình chuyển đổi số tại Việt Nam.',
  }),
  createLesson({
    id: 'dl11-cd1',
    code: 'Chuyên đề 11',
    grade: 11,
    chapterNumber: 4,
    chapterTitle: 'Chuyên đề học tập Địa lí 11',
    title: 'Một số vấn đề về khu vực Đông Nam Á · Du lịch thế giới · Cuộc cách mạng công nghiệp lần thứ tư (4.0)',
    isElectiveTopic: true,
    objectives: [
      'Phân tích sâu về liên kết kinh tế ASEAN, ngành du lịch toàn cầu và tác động của Cách mạng công nghiệp 4.0.',
    ],
    requiredOutcomes: [
      'Trình bày được vai trò của công nghệ số, trí tuệ nhân tạo, IoT trong chuyển dịch cơ cấu kinh tế toàn cầu.',
      'Phân tích được xu hướng phát triển du lịch bền vững trên thế giới.',
    ],
    coreKnowledge: [
      {
        heading: 'Ba chuyên đề lựa chọn lớp 11',
        points: [
          'Chuyên đề 11.1: Một số vấn đề về khu vực Đông Nam Á (du lịch, liên kết kinh tế, bảo vệ Biển Đông).',
          'Chuyên đề 11.2: Một số vấn đề về du lịch thế giới (tài nguyên, trung tâm du lịch, du lịch xanh).',
          'Chuyên đề 11.3: Cuộc cách mạng công nghiệp 4.0 (tác động đến sản xuất, lao động và phân công lao động quốc tế).',
        ],
      },
    ],
    visualSummary: 'Sơ đồ tác động của kinh tế số và du lịch bền vững toàn cầu.',
    mapFocus: 'Các trung tâm du lịch lớn và trung tâm công nghệ cao toàn cầu.',
    simulationIds: ['socio-economic'],
    discoveryActivity: 'Tra cứu dữ liệu so sánh tỉ trọng dịch vụ trong GDP của các nền kinh tế lớn.',
    practiceActivity: 'Phân tích số liệu khách du lịch quốc tế và đề xuất giải pháp phát triển du lịch bền vững.',
    reinforcement: [
      {
        id: 'q11-cd-1',
        question: 'Đặc trưng cốt lõi của Cuộc cách mạng công nghiệp lần thứ tư (4.0) là gì?',
        options: [
          'Sự kết hợp giữa công nghệ số, vật lí và sinh học (AI, IoT, dữ liệu lớn, tự động hóa)',
          'Cơ khí hóa sản xuất bằng máy hơi nước và than đá',
          'Điện khí hóa dây chuyền sản xuất hàng loạt',
          'Mở rộng diện tích đất nông nghiệp truyền thống',
        ],
        correctIndex: 0,
        explanation: 'CMCN 4.0 xây dựng trên nền tảng số hóa, AI, Internet vạn vật (IoT), điện toán đám mây, dữ liệu lớn và công nghệ sinh học.',
      },
    ],
    applicationExercise: 'Viết bài phân tích ngắn về ứng dụng GIS và bản đồ số trong ngành du lịch thông minh.',
  }),

  // ===================== ĐỊA LÍ 12 =====================
  createLesson({
    id: 'dl12-b1',
    code: 'Bài 1–2',
    grade: 12,
    chapterNumber: 1,
    chapterTitle: 'Chương 1. Địa lí tự nhiên Việt Nam',
    title: 'Vị trí địa lí và phạm vi lãnh thổ · Thiên nhiên nhiệt đới ẩm gió mùa',
    objectives: [
      'Xác định chính xác vị trí địa lí, phạm vi lãnh thổ (vùng đất, vùng biển, vùng trời) và chủ quyền biển đảo Việt Nam.',
      'Phân tích biểu hiện và ảnh hưởng của thiên nhiên nhiệt đới ẩm gió mùa.',
    ],
    requiredOutcomes: [
      'Trình bày được đặc điểm vị trí địa lí, phạm vi lãnh thổ, hệ tọa độ cực Bắc – Nam – Đông – Tây, quần đảo Hoàng Sa (Đà Nẵng) và Trường Sa (Khánh Hòa).',
      'Phân tích được tính chất nhiệt đới ẩm gió mùa qua khí hậu (gió mùa mùa đông, gió mùa mùa hạ) và biểu hiện qua địa hình, sông ngòi, đất, sinh vật.',
    ],
    coreKnowledge: [
      {
        heading: 'Vị trí địa lí và phạm vi lãnh thổ',
        points: [
          'Nằm ở rìa phía đông bán đảo Đông Dương, gần trung tâm khu vực Đông Nam Á, gắn với Biển Đông rộng lớn.',
          'Hệ tọa độ trên đất liền: Bắc 23°23′B (Hà Giang), Nam 8°34′B (Cà Mau), Tây 102°09′Đ (Điện Biên), Đông 109°28′Đ (Khánh Hòa); hoàn toàn thuộc múi giờ số +7.',
          'Vùng biển Việt Nam thuộc Biển Đông gồm 5 bộ phận (nội thủy, lãnh hải, vùng tiếp giáp lãnh hải, vùng đặc quyền kinh tế, thềm lục địa) với hàng nghìn đảo và hai quần đảo Hoàng Sa, Trường Sa.',
        ],
      },
      {
        heading: 'Thiên nhiên nhiệt đới ẩm gió mùa',
        points: [
          'Tính nhiệt đới: tổng bức xạ lớn, nhiệt độ trung bình năm trên 20 °C (trừ vùng núi cao), số giờ nắng 1 400–3 000 giờ/năm.',
          'Tính ẩm: lượng mưa trung bình 1 500–2 000 mm/năm, độ ẩm không khí trên 80%.',
          'Gió mùa: Gió mùa mùa đông (Đông Bắc, lạnh khô đầu mùa, lạnh ẩm cuối mùa ở miền Bắc) và Gió mùa mùa hạ (Tây Nam, gây mưa lớn cả nước và hiệu ứng phơn ở Trung Bộ).',
        ],
      },
    ],
    visualSummary: 'Bản đồ hành chính – chủ quyền biển đảo Việt Nam và mô phỏng gió mùa mùa đông – mùa hạ.',
    mapFocus: 'Atlat số Việt Nam: Biên giới, Vùng biển, Quần đảo Hoàng Sa và Trường Sa, Hướng gió mùa.',
    simulationIds: ['atmosphere-wind', 'vietnam-disasters'],
    discoveryActivity: 'Mở Atlat số Việt Nam, bật lớp Biển đảo và Khí hậu để quan sát vị trí quần đảo Hoàng Sa, Trường Sa và hướng gió mùa.',
    practiceActivity: 'Tính độ dài kinh tuyến từ cực Bắc (23°23′B) đến cực Nam (8°34′B) đất liền Việt Nam.',
    reinforcement: [
      {
        id: 'q12-1-1',
        question: 'Nguyên nhân chính làm cho miền Bắc nước ta có một mùa đông lạnh là do tác động của loại gió nào?',
        options: [
          'Gió mùa Đông Bắc xuất phát từ áp cao Xi-bia',
          'Gió Tín phong bán cầu Bắc hoạt động quanh năm',
          'Gió mùa Tây Nam xuất phát từ áp cao cận chí tuyến Nam bán cầu',
          'Gió phơn Tây Nam vượt dãy Trường Sơn',
        ],
        correctIndex: 0,
        explanation: 'Vào mùa đông (tháng 11 đến tháng 4), khối không khí lạnh từ áp cao Xi-bia di chuyển theo hướng Đông Bắc tràn xuống miền Bắc tạo nên mùa đông lạnh.',
      },
    ],
    applicationExercise: 'Phân tích ý nghĩa của vị trí địa lí đối với phát triển kinh tế biển và an ninh quốc phòng nước ta.',
  }),
  createLesson({
    id: 'dl12-b3',
    code: 'Bài 3–5',
    grade: 12,
    chapterNumber: 1,
    chapterTitle: 'Chương 1. Địa lí tự nhiên Việt Nam',
    title: 'Sự phân hóa đa dạng của thiên nhiên · Vấn đề sử dụng hợp lí tài nguyên và bảo vệ môi trường · Thiên tai Việt Nam',
    objectives: [
      'Phân tích sự phân hóa thiên nhiên theo Bắc – Nam, Đông – Tây và độ cao.',
      'Nhận diện các loại thiên tai chủ yếu ở Việt Nam và giải pháp phòng chống, bảo vệ môi trường.',
    ],
    requiredOutcomes: [
      'Chứng minh được sự phân hóa thiên nhiên theo Bắc – Nam (ranh giới dãy Bạch Mã), Đông – Tây (biển – đồng bằng – đồi núi) và 3 đai cao.',
      'Trình bày được đặc điểm, vùng phân bố và giải pháp phòng chống bão, lũ lụt, lũ quét, sạt lở đất, hạn hán, xâm nhập mặn.',
    ],
    coreKnowledge: [
      {
        heading: 'Phân hóa thiên nhiên Việt Nam',
        points: [
          'Bắc – Nam: phần lãnh thổ phía Bắc (từ dãy Bạch Mã trở ra) có mùa đông lạnh; phần phía Nam (từ Bạch Mã trở vào) mang khí hậu cận xích đạo gió mùa, nóng quanh năm, hai mùa mưa – khô rõ rệt.',
          'Ba đai cao: Đai nhiệt đới gió mùa (dưới 600–700 m ở miền Bắc, 900–1 000 m ở miền Nam); Đai cận nhiệt đới gió mùa trên núi; Đai ôn đới gió mùa trên núi (từ 2 600 m trở lên, chỉ có ở Hoàng Liên Sơn).',
        ],
      },
      {
        heading: 'Thiên tai và bảo vệ môi trường',
        points: [
          'Bão tập trung nhiều nhất từ tháng 6 đến tháng 11, di chuyển chậm dần từ Bắc vào Nam; lũ quét và sạt lở đất xảy ra mạnh ở miền núi có độ dốc lớn; xâm nhập mặn nghiêm trọng ở Đồng bằng sông Cửu Long mùa khô.',
          'Giải pháp trọng tâm: bảo vệ và trồng rừng đầu nguồn, rừng ngập mặn ven biển, nâng cấp đê điều, hệ thống cảnh báo sớm và chuyển đổi sinh kế thích ứng biến đổi khí hậu.',
        ],
      },
    ],
    visualSummary: 'Mô phỏng tương tác 7 loại thiên tai Việt Nam (có so sánh trước và sau biện pháp giảm thiểu) và mô hình 3 đai cao.',
    mapFocus: 'Atlat số: Địa hình, Đất, Sinh vật và Vùng chịu ảnh hưởng thiên tai Việt Nam.',
    simulationIds: ['vietnam-disasters', 'soil-biosphere'],
    discoveryActivity: 'Mở mô phỏng Thiên tai Việt Nam, chọn Xâm nhập mặn và Lũ quét rồi bật/tắt Biện pháp giảm thiểu để so sánh thiệt hại.',
    practiceActivity: 'Vẽ lát cắt địa hình qua khu vực đồi núi và đồng bằng trong phân hệ Thực hành địa hình.',
    reinforcement: [
      {
        id: 'q12-3-1',
        question: 'Đai ôn đới gió mùa trên núi ở nước ta (từ độ cao 2 600 m trở lên) chỉ xuất hiện ở khu vực nào?',
        options: [
          'Dãy Hoàng Liên Sơn',
          'Dãy Trường Sơn Nam',
          'Vùng núi Đông Bắc',
          'Cao nguyên Tây Nguyên',
        ],
        correctIndex: 0,
        explanation: 'Chỉ có dãy Hoàng Liên Sơn (với đỉnh Phan-xi-păng 3 143 m và các đỉnh trên 2 600 m) mới đạt tới độ cao hình thành đai ôn đới gió mùa trên núi.',
      },
    ],
    applicationExercise: 'Đề xuất các biện pháp phòng chống ngập lụt đô thị và xâm nhập mặn phù hợp với điều kiện địa phương.',
  }),
  createLesson({
    id: 'dl12-b6',
    code: 'Bài 6–8',
    grade: 12,
    chapterNumber: 2,
    chapterTitle: 'Chương 2. Địa lí dân cư Việt Nam',
    title: 'Dân số, lao động và việc làm · Đô thị hóa ở Việt Nam',
    objectives: [
      'Phân tích quy mô, cơ cấu, phân bố dân số Việt Nam.',
      'Phân tích đặc điểm nguồn lao động, vấn đề việc làm và quá trình đô thị hóa.',
    ],
    requiredOutcomes: [
      'Trình bày được đặc điểm dân số đông (vượt 100 triệu người từ năm 2023), nhiều thành phần dân tộc, cơ cấu dân số vàng đang chuyển sang già hóa.',
      'Phân tích được thế mạnh, hạn chế của nguồn lao động, giải pháp giải quyết việc làm và đặc điểm đô thị hóa nước ta.',
    ],
    coreKnowledge: [
      {
        heading: 'Dân số, lao động và đô thị hóa',
        points: [
          'Việt Nam có quy mô dân số đứng thứ 3 Đông Nam Á (sau In-đô-nê-xi-a và Phi-líp-pin), mật độ dân số cao, phân bố không đều giữa đồng bằng – trung du miền núi và giữa thành thị – nông thôn.',
          'Nguồn lao động dồi dào, chất lượng ngày càng tăng nhưng tỉ lệ lao động qua đào tạo có bằng cấp, chứng chỉ cần tiếp tục nâng cao.',
          'Tỉ lệ dân thành thị tăng liên tục (đạt khoảng 38% theo Niên giám thống kê gần đây), mạng lưới đô thị phân bố rộng với hai cực lớn là Hà Nội và TP. Hồ Chí Minh.',
        ],
      },
    ],
    visualSummary: 'Biểu đồ cơ cấu dân số, mật độ dân cư các vùng và xu hướng đô thị hóa Việt Nam.',
    mapFocus: 'Atlat số: lớp Dân cư và Đô thị Việt Nam.',
    simulationIds: ['socio-economic'],
    discoveryActivity: 'Bật lớp Dân cư & Đô thị trên Atlat số để nhận xét sự tập trung dân cư ở Đồng bằng sông Hồng và Đông Nam Bộ.',
    practiceActivity: 'Tính mật độ dân số và tỉ lệ dân thành thị Việt Nam từ bảng số liệu thực tế bằng Công cụ tính toán.',
    reinforcement: [
      {
        id: 'q12-6-1',
        question: 'Vùng nào ở nước ta có mật độ dân số cao nhất cả nước?',
        options: [
          'Đồng bằng sông Hồng',
          'Đồng bằng sông Cửu Long',
          'Tây Nguyên',
          'Trung du và miền núi Bắc Bộ',
        ],
        correctIndex: 0,
        explanation: 'Đồng bằng sông Hồng có lịch sử khai thác lâu đời, đất đai màu mỡ, tập trung nhiều đô thị và khu công nghiệp nên có mật độ dân số cao nhất cả nước (>1 000 người/km²).',
      },
    ],
    applicationExercise: 'Phân tích giải pháp nâng cao chất lượng nguồn lao động đáp ứng yêu cầu chuyển đổi số ở Việt Nam.',
  }),
  createLesson({
    id: 'dl12-b9',
    code: 'Bài 9–18',
    grade: 12,
    chapterNumber: 3,
    chapterTitle: 'Chương 3. Địa lí các ngành kinh tế Việt Nam',
    title: 'Chuyển dịch cơ cấu kinh tế · Nông – lâm – thủy sản · Công nghiệp · Giao thông, thương mại, du lịch',
    objectives: [
      'Phân tích xu hướng chuyển dịch cơ cấu kinh tế Việt Nam theo ngành, thành phần và lãnh thổ.',
      'Trình bày tình hình phát triển và phân bố các ngành nông nghiệp, công nghiệp và dịch vụ chủ chốt.',
    ],
    requiredOutcomes: [
      'Chứng minh được sự chuyển dịch cơ cấu ngành theo hướng công nghiệp hóa, hiện đại hóa.',
      'Phân tích được thế mạnh và phân bố trồng trọt, chăn nuôi, lâm nghiệp, thủy sản; công nghiệp điện lực, chế biến – chế tạo; giao thông vận tải, thương mại và du lịch.',
    ],
    coreKnowledge: [
      {
        heading: 'Nông – lâm – thủy sản',
        points: [
          'Phát triển nền nông nghiệp hàng hóa, ứng dụng công nghệ cao, thích ứng biến đổi khí hậu; hai vùng trọng điểm lương thực lớn nhất là Đồng bằng sông Cửu Long và Đồng bằng sông Hồng.',
          'Thủy sản (đặc biệt nuôi trồng tôm, cá tra ở ĐBSCL) và cây công nghiệp lâu năm (cà phê, cao su, hồ tiêu, chè) là những mặt hàng xuất khẩu chủ lực.',
        ],
      },
      {
        heading: 'Công nghiệp và Dịch vụ',
        points: [
          'Công nghiệp chế biến, chế tạo và điện tử giữ vai trò động lực tăng trưởng; cơ cấu nguồn điện chuyển dịch mạnh theo hướng tăng năng lượng tái tạo (điện mặt trời, điện gió).',
          'Mạng lưới giao thông đa dạng (đường bộ cao tốc Bắc – Nam, cảng biển nước sâu, sân bay quốc tế); kim ngạch xuất nhập khẩu mở rộng mạnh, cán cân thương mại duy trì xuất siêu nhiều năm liên tiếp.',
        ],
      },
    ],
    visualSummary: 'Bản đồ phân bố ngành kinh tế Việt Nam và bộ biểu đồ tăng trưởng nông nghiệp – công nghiệp – xuất nhập khẩu.',
    mapFocus: 'Atlat số: Nông nghiệp, Công nghiệp, Giao thông, Du lịch Việt Nam.',
    simulationIds: ['socio-economic'],
    discoveryActivity: 'Mở Atlat số, đối chiếu lớp Công nghiệp và Giao thông để nhận xét vai trò của hành lang kinh tế Bắc – Nam.',
    practiceActivity: 'Dùng Công cụ Biểu đồ địa lí vẽ biểu đồ cơ cấu sản lượng thủy sản (khai thác và nuôi trồng) giai đoạn 2015–2023.',
    reinforcement: [
      {
        id: 'q12-9-1',
        question: 'Vùng sản xuất lương thực và nuôi trồng thủy sản lớn nhất nước ta hiện nay là vùng nào?',
        options: [
          'Đồng bằng sông Cửu Long',
          'Đồng bằng sông Hồng',
          'Đông Nam Bộ',
          'Bắc Trung Bộ',
        ],
        correctIndex: 0,
        explanation: 'Đồng bằng sông Cửu Long chiếm trên 50% sản lượng lúa và khoảng 70% sản lượng thủy sản nuôi trồng của cả nước.',
      },
    ],
    applicationExercise: 'Tính tốc độ tăng trưởng và cán cân xuất nhập khẩu của Việt Nam qua bảng số liệu Niên giám thống kê.',
  }),
  createLesson({
    id: 'dl12-b19',
    code: 'Bài 19–22',
    grade: 12,
    chapterNumber: 4,
    chapterTitle: 'Chương 4. Địa lí các vùng kinh tế Việt Nam',
    title: 'Trung du và miền núi Bắc Bộ · Đồng bằng sông Hồng · Bắc Trung Bộ · Duyên hải Nam Trung Bộ',
    objectives: [
      'Phân tích thế mạnh, hạn chế và định hướng phát triển của 4 vùng kinh tế phía Bắc và miền Trung.',
    ],
    requiredOutcomes: [
      'Phân tích được thế mạnh khai thác khoáng sản, thủy điện, cây công nghiệp cận nhiệt và chăn nuôi gia súc lớn ở Trung du và miền núi Bắc Bộ.',
      'Phân tích được vị thế trung tâm kinh tế, khoa học, dịch vụ và vấn đề chuyển dịch cơ cấu ở Đồng bằng sông Hồng.',
      'Phân tích được thế mạnh kinh tế biển, du lịch, nông – lâm – ngư kết hợp ở Bắc Trung Bộ và Duyên hải Nam Trung Bộ.',
    ],
    coreKnowledge: [
      {
        heading: 'Trung du và miền núi Bắc Bộ & Đồng bằng sông Hồng',
        points: [
          'Trung du và miền núi Bắc Bộ: giàu tiềm năng thủy điện (sông Đà: Sơn La, Hòa Bình, Lai Châu), khoáng sản phong phú, khí hậu có mùa đông lạnh thuận lợi cho chè, cây ăn quả và dược liệu.',
          'Đồng bằng sông Hồng: vị trí chiến lược, nguồn lao động chất lượng cao, kết cấu hạ tầng hiện đại, trung tâm công nghiệp công nghệ cao và dịch vụ của miền Bắc.',
        ],
      },
      {
        heading: 'Bắc Trung Bộ & Duyên hải Nam Trung Bộ',
        points: [
          'Bắc Trung Bộ: hình thành cơ cấu kinh tế nông – lâm – thủy sản liên hoàn từ Tây sang Đông; phát triển kinh tế biển, du lịch di sản và hành lang Đông – Tây.',
          'Duyên hải Nam Trung Bộ: bờ biển nhiều vũng vịnh sâu thuận lợi xây dựng cảng biển nước sâu (Vân Phong, Dung Quất, Quy Nhơn), phát triển du lịch biển đảo, đánh bắt xa bờ và năng lượng tái tạo (điện gió, điện mặt trời).',
        ],
      },
    ],
    visualSummary: 'Bản đồ vùng kinh tế Việt Nam kết hợp địa hình 3D và bảng so sánh thế mạnh các vùng.',
    mapFocus: 'Atlat số: Hành chính, Địa hình, Kinh tế các vùng Bắc Bộ và Trung Bộ.',
    simulationIds: ['vietnam-disasters', 'socio-economic'],
    discoveryActivity: 'Xem thẻ Địa lí các vùng Việt Nam trong mục Nội dung lớp 12 để so sánh dữ liệu theo SGK và ghi chú cập nhật hành chính 2026.',
    practiceActivity: 'Lập bảng so sánh thế mạnh tự nhiên phát triển kinh tế biển của Bắc Trung Bộ và Duyên hải Nam Trung Bộ.',
    reinforcement: [
      {
        id: 'q12-19-1',
        question: 'Hệ thống sông nào tập trung trữ năng thủy điện lớn nhất ở Trung du và miền núi Bắc Bộ?',
        options: ['Hệ thống sông Hồng (chủ yếu trên sông Đà)', 'Sông Thái Bình', 'Sông Mã', 'Sông Cả'],
        correctIndex: 0,
        explanation: 'Sông Đà thuộc hệ thống sông Hồng có độ dốc lớn và lưu lượng nước dồi dào, tập trung các nhà máy thủy điện lớn nhất cả nước (Sơn La, Hòa Bình, Lai Châu).',
      },
    ],
    applicationExercise: 'Giải thích vì sao phát triển cơ cấu nông – lâm – thủy sản liên hoàn có ý nghĩa quan trọng đối với Bắc Trung Bộ.',
  }),
  createLesson({
    id: 'dl12-b23',
    code: 'Bài 23–26',
    grade: 12,
    chapterNumber: 4,
    chapterTitle: 'Chương 4. Địa lí các vùng kinh tế Việt Nam',
    title: 'Tây Nguyên · Đông Nam Bộ · Đồng bằng sông Cửu Long · Phát triển kinh tế và bảo vệ chủ quyền biển đảo',
    objectives: [
      'Phân tích thế mạnh, hạn chế và giải pháp phát triển bền vững của Tây Nguyên, Đông Nam Bộ và Đồng bằng sông Cửu Long.',
      'Hiểu ý nghĩa chiến lược của phát triển kinh tế biển gắn với bảo vệ chủ quyền biển đảo Việt Nam.',
    ],
    requiredOutcomes: [
      'Phân tích được thế mạnh đất đỏ badan, cây công nghiệp lâu năm, thủy điện, lâm nghiệp và khai thác bô-xít ở Tây Nguyên.',
      'Chứng minh được Đông Nam Bộ là vùng kinh tế phát triển năng động hàng đầu cả nước.',
      'Phân tích được vấn đề sử dụng hợp lí tự nhiên (nước ngọt, đất phèn – mặn, thích ứng biến đổi khí hậu) ở Đồng bằng sông Cửu Long.',
      'Trình bày được vai trò của biển đảo và phương hướng phát triển tổng hợp kinh tế biển gắn với bảo vệ chủ quyền Hoàng Sa, Trường Sa.',
    ],
    coreKnowledge: [
      {
        heading: 'Tây Nguyên, Đông Nam Bộ và Đồng bằng sông Cửu Long',
        points: [
          'Tây Nguyên: đất badan màu mỡ phân bố trên các cao nguyên xếp tầng, vùng chuyên canh cà phê, hồ tiêu, cao su hàng đầu; cần bảo vệ rừng và nguồn nước mùa khô.',
          'Đông Nam Bộ: đóng góp tỉ trọng lớn nhất vào GDP và ngân sách quốc gia, trung tâm công nghiệp – dịch vụ – tài chính – logistics lớn nhất cả nước gắn với TP. Hồ Chí Minh.',
          'Đồng bằng sông Cửu Long: vựa lúa, trái cây và thủy sản số một Việt Nam; thách thức lớn nhất hiện nay là hạn hán, xâm nhập mặn, sạt lở bờ sông – bờ biển và sụt lún đất.',
        ],
      },
      {
        heading: 'Phát triển kinh tế biển và bảo vệ chủ quyền',
        points: [
          'Phát triển tổng hợp: kinh tế hàng hải, du lịch biển đảo, khai thác nuôi trồng thủy sản bền vững, năng lượng tái tạo ngoài khơi và dầu khí.',
          'Gắn phát triển kinh tế với bảo vệ môi trường biển và khẳng định vững chắc chủ quyền quốc gia đối với hai quần đảo Hoàng Sa, Trường Sa và các vùng biển thuộc chủ quyền, quyền chủ quyền Việt Nam.',
        ],
      },
    ],
    visualSummary: 'Bản đồ vùng kinh tế phía Nam, mô phỏng xâm nhập mặn ĐBSCL và lớp Biển đảo Việt Nam trên Atlat số.',
    mapFocus: 'Atlat số: Tây Nguyên, Đông Nam Bộ, ĐBSCL và lớp Biển đảo (Hoàng Sa, Trường Sa).',
    simulationIds: ['vietnam-disasters', 'socio-economic'],
    discoveryActivity: 'Mở mô phỏng Thiên tai Việt Nam chế độ Xâm nhập mặn ĐBSCL và thử bật hệ thống cống ngăn mặn + chuyển đổi cây trồng.',
    practiceActivity: 'Tính năng suất lúa (tạ/ha) của Đồng bằng sông Cửu Long bằng Công cụ tính toán địa lí.',
    reinforcement: [
      {
        id: 'q12-23-1',
        question: 'Biện pháp quan trọng hàng đầu để sử dụng hợp lí và cải tạo tự nhiên vùng đất phèn, đất mặn ở Đồng bằng sông Cửu Long là gì?',
        options: [
          'Phát triển hệ thống thủy lợi, giữ nước ngọt thau chua rửa mặn kết hợp chuyển đổi cơ cấu sản xuất thích ứng',
          'Chặt bỏ toàn bộ rừng ngập mặn ven biển để mở rộng đất trồng lúa',
          'Khai thác tối đa nước ngầm phục vụ tưới tiêu mùa khô',
          'Chuyển toàn bộ diện tích trồng lúa sang phát triển công nghiệp nặng',
        ],
        correctIndex: 0,
        explanation: 'Nước ngọt và hệ thống thủy lợi giữ vai trò then chốt để thau chua, rửa mặn, kết hợp bảo vệ rừng ngập mặn và chuyển đổi mô hình lúa – tôm thích ứng biến đổi khí hậu.',
      },
    ],
    applicationExercise: 'Phân tích mối liên kết kinh tế giữa Đông Nam Bộ và Đồng bằng sông Cửu Long trong phát triển nông sản xuất khẩu.',
  }),
  createLesson({
    id: 'dl12-cd1',
    code: 'Chuyên đề 12',
    grade: 12,
    chapterNumber: 5,
    chapterTitle: 'Chuyên đề học tập Địa lí 12',
    title: 'Thiên tai và biện pháp phòng chống · Phát triển vùng · Phát triển làng nghề',
    isElectiveTopic: true,
    objectives: [
      'Vận dụng kiến thức địa lí Việt Nam vào nghiên cứu thiên tai, phát triển vùng và bảo tồn phát triển làng nghề địa phương.',
    ],
    requiredOutcomes: [
      'Phân tích được quy trình ứng phó thiên tai tại địa phương.',
      'Trình bày được vai trò của liên kết vùng và phát triển làng nghề gắn với du lịch bền vững.',
    ],
    coreKnowledge: [
      {
        heading: 'Ba chuyên đề lựa chọn lớp 12',
        points: [
          'Chuyên đề 12.1: Thiên tai và biện pháp phòng chống (phân loại, cảnh báo sớm, kỹ năng sinh tồn).',
          'Chuyên đề 12.2: Phát triển vùng (vùng kinh tế trọng điểm, vùng động lực quốc gia, liên kết vùng).',
          'Chuyên đề 12.3: Phát triển làng nghề (giá trị văn hóa – kinh tế, xử lí ô nhiễm môi trường làng nghề).',
        ],
      },
    ],
    visualSummary: 'Bản đồ vùng động lực quốc gia và mô phỏng phòng chống thiên tai.',
    mapFocus: 'Các vùng động lực kinh tế Việt Nam và điểm phân bố làng nghề tiêu biểu.',
    simulationIds: ['vietnam-disasters'],
    discoveryActivity: 'Khảo sát 1 làng nghề hoặc 1 dạng thiên tai thường gặp tại địa phương em.',
    practiceActivity: 'Lập kế hoạch phòng chống bão/ngập lụt cho trường học hoặc khu dân cư.',
    reinforcement: [
      {
        id: 'q12-cd-1',
        question: 'Giải pháp bền vững giúp các làng nghề truyền thống phát triển gắn với bảo vệ môi trường là gì?',
        options: [
          'Quy hoạch cụm công nghiệp làng nghề, xử lí chất thải tập trung và gắn với du lịch văn hóa',
          'Mở rộng sản xuất tự phát trong khu dân cư đông đúc',
          'Xả thải trực tiếp ra hệ thống sông kênh để giảm chi phí',
          'Ngừng hoàn toàn hoạt động của các làng nghề truyền thống',
        ],
        correctIndex: 0,
        explanation: 'Tổ chức cụm sản xuất tập trung có hệ thống xử lí nước thải, đổi mới công nghệ sạch và gắn với du lịch trải nghiệm giúp làng nghề phát triển bền vững.',
      },
    ],
    applicationExercise: 'Xây dựng hồ sơ ngắn giới thiệu một làng nghề tiêu biểu ở tỉnh/thành phố của em.',
  }),
];

export const CurriculumManager = {
  getAllLessons(): LessonData[] {
    return CURRICULUM_LESSONS;
  },

  getLessonsByGrade(grade: GradeLevel): LessonData[] {
    return CURRICULUM_LESSONS.filter((l) => l.grade === grade);
  },

  getChaptersByGrade(grade: GradeLevel): ChapterGroup[] {
    const lessons = this.getLessonsByGrade(grade);
    const map = new Map<number, ChapterGroup>();
    for (const lesson of lessons) {
      if (!map.has(lesson.chapterNumber)) {
        map.set(lesson.chapterNumber, {
          chapterNumber: lesson.chapterNumber,
          chapterTitle: lesson.chapterTitle,
          grade,
          isElective: !!lesson.isElectiveTopic,
          lessons: [],
        });
      }
      map.get(lesson.chapterNumber)!.lessons.push(lesson);
    }
    return Array.from(map.values()).sort((a, b) => a.chapterNumber - b.chapterNumber);
  },

  getLessonById(id: string): LessonData | undefined {
    return CURRICULUM_LESSONS.find((l) => l.id === id);
  },

  getStatsByGrade(grade: GradeLevel) {
    const chapters = this.getChaptersByGrade(grade);
    const lessons = this.getLessonsByGrade(grade);
    const simSet = new Set<string>();
    lessons.forEach((l) => l.simulationIds.forEach((s) => simSet.add(s)));
    return {
      chapterCount: chapters.length,
      lessonCount: lessons.length,
      simulationCount: simSet.size,
    };
  },
};
