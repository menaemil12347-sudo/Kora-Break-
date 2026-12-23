export type Position = 'حارس مرمى' | 'مدافع' | 'خط وسط' | 'مهاجم';

export interface FamousPlayer {
  id: number;
  name: string;
  nationality: string;
  league: string;
  club: string;
  position: Position;
  age: number;
  ballonDor: number;
}

export type QuestionCategory = 'position' | 'league' | 'nationality' | 'club' | 'age' | 'ballonDor';

export interface DeductiveQuestion {
  id: string;
  category: QuestionCategory;
  label: string;
  test: (p: FamousPlayer) => boolean;
}

export interface QAEntry {
  questionId: string;
  label: string;
  answer: boolean;
}

export const POSITIONS: Position[] = ['حارس مرمى', 'مدافع', 'خط وسط', 'مهاجم'];

export const CATEGORY_LABELS: Record<QuestionCategory, string> = {
  position: 'المركز',
  league: 'الدوري',
  nationality: 'الجنسية',
  club: 'النادي',
  age: 'العمر',
  ballonDor: 'الكرة الذهبية',
};

const NATIONALITY_ADJECTIVES: Record<string, string> = {
  'الأرجنتين': 'أرجنتينية',
  'البرتغال': 'برتغالية',
  'البرازيل': 'برازيلية',
  'فرنسا': 'فرنسية',
  'إنجلترا': 'إنجليزية',
  'إسبانيا': 'إسبانية',
  'ألمانيا': 'ألمانية',
  'إيطاليا': 'إيطالية',
  'هولندا': 'هولندية',
  'بلجيكا': 'بلجيكية',
  'مصر': 'مصرية',
  'المغرب': 'مغربية',
  'الجزائر': 'جزائرية',
  'السنغال': 'سنغالية',
  'نيجيريا': 'نيجيرية',
  'غانا': 'غانية',
  'ساحل العاج': 'إيفوارية',
  'الكاميرون': 'كاميرونية',
  'كرواتيا': 'كرواتية',
  'النرويج': 'نرويجية',
  'السويد': 'سويدية',
  'الدنمارك': 'دنماركية',
  'بولندا': 'بولندية',
  'أوروغواي': 'أوروغويانية',
  'كولومبيا': 'كولومبية',
  'تشيلي': 'تشيلية',
  'الإكوادور': 'إكوادورية',
  'كوريا الجنوبية': 'كورية جنوبية',
  'اليابان': 'يابانية',
  'كندا': 'كندية',
  'الولايات المتحدة': 'أمريكية',
  'المكسيك': 'مكسيكية',
  'تركيا': 'تركية',
  'جورجيا': 'جورجية',
  'المجر': 'مجرية',
  'سلوفينيا': 'سلوفينية',
  'صربيا': 'صربية',
  'سويسرا': 'سويسرية',
  'النمسا': 'نمساوية',
  'اسكتلندا': 'اسكتلندية',
  'ويلز': 'ويلزية',
  'أوكرانيا': 'أوكرانية',
  'إيران': 'إيرانية',
  'تونس': 'تونسية',
  'غينيا': 'غينية',
  'مالي': 'مالية',
};

export const famousPlayers: FamousPlayer[] = [
  // الدوري الإنجليزي (34)
  { id: 1, name: 'محمد صلاح', nationality: 'مصر', league: 'الدوري الإنجليزي', club: 'ليفربول', position: 'مهاجم', age: 33, ballonDor: 0 },
  { id: 2, name: 'إيرلينج هالاند', nationality: 'النرويج', league: 'الدوري الإنجليزي', club: 'مانشستر سيتي', position: 'مهاجم', age: 25, ballonDor: 0 },
  { id: 3, name: 'رودري', nationality: 'إسبانيا', league: 'الدوري الإنجليزي', club: 'مانشستر سيتي', position: 'خط وسط', age: 29, ballonDor: 1 },
  { id: 4, name: 'فيل فودين', nationality: 'إنجلترا', league: 'الدوري الإنجليزي', club: 'مانشستر سيتي', position: 'مهاجم', age: 25, ballonDor: 0 },
  { id: 5, name: 'برناردو سيلفا', nationality: 'البرتغال', league: 'الدوري الإنجليزي', club: 'مانشستر سيتي', position: 'خط وسط', age: 31, ballonDor: 0 },
  { id: 6, name: 'روبن دياز', nationality: 'البرتغال', league: 'الدوري الإنجليزي', club: 'مانشستر سيتي', position: 'مدافع', age: 28, ballonDor: 0 },
  { id: 7, name: 'إيدرسون', nationality: 'البرازيل', league: 'الدوري الإنجليزي', club: 'مانشستر سيتي', position: 'حارس مرمى', age: 32, ballonDor: 0 },
  { id: 8, name: 'يوشكو غفارديول', nationality: 'كرواتيا', league: 'الدوري الإنجليزي', club: 'مانشستر سيتي', position: 'مدافع', age: 23, ballonDor: 0 },
  { id: 9, name: 'عمر مرموش', nationality: 'مصر', league: 'الدوري الإنجليزي', club: 'مانشستر سيتي', position: 'مهاجم', age: 26, ballonDor: 0 },
  { id: 10, name: 'فيرجيل فان دايك', nationality: 'هولندا', league: 'الدوري الإنجليزي', club: 'ليفربول', position: 'مدافع', age: 34, ballonDor: 0 },
  { id: 11, name: 'أليسون بيكر', nationality: 'البرازيل', league: 'الدوري الإنجليزي', club: 'ليفربول', position: 'حارس مرمى', age: 33, ballonDor: 0 },
  { id: 12, name: 'أليكسيس ماك أليستر', nationality: 'الأرجنتين', league: 'الدوري الإنجليزي', club: 'ليفربول', position: 'خط وسط', age: 26, ballonDor: 0 },
  { id: 13, name: 'دومينيك سوبوسلاي', nationality: 'المجر', league: 'الدوري الإنجليزي', club: 'ليفربول', position: 'خط وسط', age: 25, ballonDor: 0 },
  { id: 14, name: 'كودي جاكبو', nationality: 'هولندا', league: 'الدوري الإنجليزي', club: 'ليفربول', position: 'مهاجم', age: 26, ballonDor: 0 },
  { id: 15, name: 'فلوريان فيرتز', nationality: 'ألمانيا', league: 'الدوري الإنجليزي', club: 'ليفربول', position: 'خط وسط', age: 22, ballonDor: 0 },
  { id: 16, name: 'بوكايو ساكا', nationality: 'إنجلترا', league: 'الدوري الإنجليزي', club: 'آرسنال', position: 'مهاجم', age: 24, ballonDor: 0 },
  { id: 17, name: 'مارتن أوديجارد', nationality: 'النرويج', league: 'الدوري الإنجليزي', club: 'آرسنال', position: 'خط وسط', age: 26, ballonDor: 0 },
  { id: 18, name: 'ديكلان رايس', nationality: 'إنجلترا', league: 'الدوري الإنجليزي', club: 'آرسنال', position: 'خط وسط', age: 26, ballonDor: 0 },
  { id: 19, name: 'ويليام ساليبا', nationality: 'فرنسا', league: 'الدوري الإنجليزي', club: 'آرسنال', position: 'مدافع', age: 24, ballonDor: 0 },
  { id: 20, name: 'غابرييل ماجالهايس', nationality: 'البرازيل', league: 'الدوري الإنجليزي', club: 'آرسنال', position: 'مدافع', age: 27, ballonDor: 0 },
  { id: 21, name: 'كاي هافيرتز', nationality: 'ألمانيا', league: 'الدوري الإنجليزي', club: 'آرسنال', position: 'مهاجم', age: 26, ballonDor: 0 },
  { id: 22, name: 'ديفيد رايا', nationality: 'إسبانيا', league: 'الدوري الإنجليزي', club: 'آرسنال', position: 'حارس مرمى', age: 30, ballonDor: 0 },
  { id: 23, name: 'كول بالمر', nationality: 'إنجلترا', league: 'الدوري الإنجليزي', club: 'تشيلسي', position: 'خط وسط', age: 23, ballonDor: 0 },
  { id: 24, name: 'إنزو فيرنانديز', nationality: 'الأرجنتين', league: 'الدوري الإنجليزي', club: 'تشيلسي', position: 'خط وسط', age: 24, ballonDor: 0 },
  { id: 25, name: 'مويسيس كايسيدو', nationality: 'الإكوادور', league: 'الدوري الإنجليزي', club: 'تشيلسي', position: 'خط وسط', age: 24, ballonDor: 0 },
  { id: 26, name: 'ريس جيمس', nationality: 'إنجلترا', league: 'الدوري الإنجليزي', club: 'تشيلسي', position: 'مدافع', age: 25, ballonDor: 0 },
  { id: 27, name: 'برونو فيرنانديز', nationality: 'البرتغال', league: 'الدوري الإنجليزي', club: 'مانشستر يونايتد', position: 'خط وسط', age: 31, ballonDor: 0 },
  { id: 28, name: 'ماركوس راشفورد', nationality: 'إنجلترا', league: 'الدوري الإنجليزي', club: 'مانشستر يونايتد', position: 'مهاجم', age: 28, ballonDor: 0 },
  { id: 29, name: 'كاسيميرو', nationality: 'البرازيل', league: 'الدوري الإنجليزي', club: 'مانشستر يونايتد', position: 'خط وسط', age: 33, ballonDor: 0 },
  { id: 30, name: 'أندريه أونانا', nationality: 'الكاميرون', league: 'الدوري الإنجليزي', club: 'مانشستر يونايتد', position: 'حارس مرمى', age: 29, ballonDor: 0 },
  { id: 31, name: 'ليساندرو مارتينيز', nationality: 'الأرجنتين', league: 'الدوري الإنجليزي', club: 'مانشستر يونايتد', position: 'مدافع', age: 27, ballonDor: 0 },
  { id: 32, name: 'ألكسندر إيزاك', nationality: 'السويد', league: 'الدوري الإنجليزي', club: 'نيوكاسل يونايتد', position: 'مهاجم', age: 26, ballonDor: 0 },
  { id: 33, name: 'برونو غيماريش', nationality: 'البرازيل', league: 'الدوري الإنجليزي', club: 'نيوكاسل يونايتد', position: 'خط وسط', age: 28, ballonDor: 0 },
  { id: 34, name: 'إيميليانو مارتينيز', nationality: 'الأرجنتين', league: 'الدوري الإنجليزي', club: 'أستون فيلا', position: 'حارس مرمى', age: 33, ballonDor: 0 },
  { id: 35, name: 'أولي واتكينز', nationality: 'إنجلترا', league: 'الدوري الإنجليزي', club: 'أستون فيلا', position: 'مهاجم', age: 29, ballonDor: 0 },
  { id: 36, name: 'جيمس ماديسون', nationality: 'إنجلترا', league: 'الدوري الإنجليزي', club: 'توتنهام', position: 'خط وسط', age: 29, ballonDor: 0 },
  { id: 37, name: 'كريستيان روميرو', nationality: 'الأرجنتين', league: 'الدوري الإنجليزي', club: 'توتنهام', position: 'مدافع', age: 27, ballonDor: 0 },
  { id: 38, name: 'أندرو روبرتسون', nationality: 'اسكتلندا', league: 'الدوري الإنجليزي', club: 'ليفربول', position: 'مدافع', age: 31, ballonDor: 0 },
  { id: 39, name: 'محمد قدوس', nationality: 'غانا', league: 'الدوري الإنجليزي', club: 'وست هام', position: 'مهاجم', age: 25, ballonDor: 0 },
  { id: 40, name: 'كاورو ميتوما', nationality: 'اليابان', league: 'الدوري الإنجليزي', club: 'برايتون', position: 'مهاجم', age: 28, ballonDor: 0 },

  // الدوري الإسباني (28)
  { id: 41, name: 'كيليان مبابي', nationality: 'فرنسا', league: 'الدوري الإسباني', club: 'ريال مدريد', position: 'مهاجم', age: 26, ballonDor: 0 },
  { id: 42, name: 'فينيسيوس جونيور', nationality: 'البرازيل', league: 'الدوري الإسباني', club: 'ريال مدريد', position: 'مهاجم', age: 25, ballonDor: 0 },
  { id: 43, name: 'جود بيلينجهام', nationality: 'إنجلترا', league: 'الدوري الإسباني', club: 'ريال مدريد', position: 'خط وسط', age: 22, ballonDor: 0 },
  { id: 44, name: 'رودريغو', nationality: 'البرازيل', league: 'الدوري الإسباني', club: 'ريال مدريد', position: 'مهاجم', age: 24, ballonDor: 0 },
  { id: 45, name: 'فيديريكو فالفيردي', nationality: 'أوروغواي', league: 'الدوري الإسباني', club: 'ريال مدريد', position: 'خط وسط', age: 27, ballonDor: 0 },
  { id: 46, name: 'تيبو كورتوا', nationality: 'بلجيكا', league: 'الدوري الإسباني', club: 'ريال مدريد', position: 'حارس مرمى', age: 33, ballonDor: 0 },
  { id: 47, name: 'أنطونيو روديجر', nationality: 'ألمانيا', league: 'الدوري الإسباني', club: 'ريال مدريد', position: 'مدافع', age: 32, ballonDor: 0 },
  { id: 48, name: 'إدواردو كامافينجا', nationality: 'فرنسا', league: 'الدوري الإسباني', club: 'ريال مدريد', position: 'خط وسط', age: 23, ballonDor: 0 },
  { id: 49, name: 'أوريليان تشواميني', nationality: 'فرنسا', league: 'الدوري الإسباني', club: 'ريال مدريد', position: 'خط وسط', age: 25, ballonDor: 0 },
  { id: 50, name: 'داني كارفاخال', nationality: 'إسبانيا', league: 'الدوري الإسباني', club: 'ريال مدريد', position: 'مدافع', age: 33, ballonDor: 0 },
  { id: 51, name: 'إيدر ميليتاو', nationality: 'البرازيل', league: 'الدوري الإسباني', club: 'ريال مدريد', position: 'مدافع', age: 27, ballonDor: 0 },
  { id: 52, name: 'أردا غولر', nationality: 'تركيا', league: 'الدوري الإسباني', club: 'ريال مدريد', position: 'خط وسط', age: 20, ballonDor: 0 },
  { id: 53, name: 'إبراهيم دياز', nationality: 'المغرب', league: 'الدوري الإسباني', club: 'ريال مدريد', position: 'مهاجم', age: 26, ballonDor: 0 },
  { id: 54, name: 'ترنت ألكسندر أرنولد', nationality: 'إنجلترا', league: 'الدوري الإسباني', club: 'ريال مدريد', position: 'مدافع', age: 27, ballonDor: 0 },
  { id: 55, name: 'لامين يامال', nationality: 'إسبانيا', league: 'الدوري الإسباني', club: 'برشلونة', position: 'مهاجم', age: 18, ballonDor: 0 },
  { id: 56, name: 'روبرت ليفاندوفسكي', nationality: 'بولندا', league: 'الدوري الإسباني', club: 'برشلونة', position: 'مهاجم', age: 37, ballonDor: 0 },
  { id: 57, name: 'بيدري', nationality: 'إسبانيا', league: 'الدوري الإسباني', club: 'برشلونة', position: 'خط وسط', age: 23, ballonDor: 0 },
  { id: 58, name: 'جافي', nationality: 'إسبانيا', league: 'الدوري الإسباني', club: 'برشلونة', position: 'خط وسط', age: 21, ballonDor: 0 },
  { id: 59, name: 'رافينيا', nationality: 'البرازيل', league: 'الدوري الإسباني', club: 'برشلونة', position: 'مهاجم', age: 28, ballonDor: 0 },
  { id: 60, name: 'فرينكي دي يونج', nationality: 'هولندا', league: 'الدوري الإسباني', club: 'برشلونة', position: 'خط وسط', age: 28, ballonDor: 0 },
  { id: 61, name: 'رونالد أراوخو', nationality: 'أوروغواي', league: 'الدوري الإسباني', club: 'برشلونة', position: 'مدافع', age: 26, ballonDor: 0 },
  { id: 62, name: 'جول كوندي', nationality: 'فرنسا', league: 'الدوري الإسباني', club: 'برشلونة', position: 'مدافع', age: 27, ballonDor: 0 },
  { id: 63, name: 'داني أولمو', nationality: 'إسبانيا', league: 'الدوري الإسباني', club: 'برشلونة', position: 'خط وسط', age: 27, ballonDor: 0 },
  { id: 64, name: 'مارك أندريه تير شتيغن', nationality: 'ألمانيا', league: 'الدوري الإسباني', club: 'برشلونة', position: 'حارس مرمى', age: 33, ballonDor: 0 },
  { id: 65, name: 'أنطوان غريزمان', nationality: 'فرنسا', league: 'الدوري الإسباني', club: 'أتلتيكو مدريد', position: 'مهاجم', age: 34, ballonDor: 0 },
  { id: 66, name: 'خوليان ألفاريز', nationality: 'الأرجنتين', league: 'الدوري الإسباني', club: 'أتلتيكو مدريد', position: 'مهاجم', age: 25, ballonDor: 0 },
  { id: 67, name: 'يان أوبلاك', nationality: 'سلوفينيا', league: 'الدوري الإسباني', club: 'أتلتيكو مدريد', position: 'حارس مرمى', age: 32, ballonDor: 0 },
  { id: 68, name: 'نيكو ويليامز', nationality: 'إسبانيا', league: 'الدوري الإسباني', club: 'أتلتيك بلباو', position: 'مهاجم', age: 23, ballonDor: 0 },

  // الدوري الإيطالي (20)
  { id: 69, name: 'لاوتارو مارتينيز', nationality: 'الأرجنتين', league: 'الدوري الإيطالي', club: 'إنتر ميلان', position: 'مهاجم', age: 28, ballonDor: 0 },
  { id: 70, name: 'نيكولو باريلا', nationality: 'إيطاليا', league: 'الدوري الإيطالي', club: 'إنتر ميلان', position: 'خط وسط', age: 28, ballonDor: 0 },
  { id: 71, name: 'أليساندرو باستوني', nationality: 'إيطاليا', league: 'الدوري الإيطالي', club: 'إنتر ميلان', position: 'مدافع', age: 26, ballonDor: 0 },
  { id: 72, name: 'هاكان تشالهان أوغلو', nationality: 'تركيا', league: 'الدوري الإيطالي', club: 'إنتر ميلان', position: 'خط وسط', age: 31, ballonDor: 0 },
  { id: 73, name: 'ماركوس تورام', nationality: 'فرنسا', league: 'الدوري الإيطالي', club: 'إنتر ميلان', position: 'مهاجم', age: 28, ballonDor: 0 },
  { id: 74, name: 'فيديريكو ديماركو', nationality: 'إيطاليا', league: 'الدوري الإيطالي', club: 'إنتر ميلان', position: 'مدافع', age: 28, ballonDor: 0 },
  { id: 75, name: 'يان سومر', nationality: 'سويسرا', league: 'الدوري الإيطالي', club: 'إنتر ميلان', position: 'حارس مرمى', age: 36, ballonDor: 0 },
  { id: 76, name: 'لوكا مودريتش', nationality: 'كرواتيا', league: 'الدوري الإيطالي', club: 'ميلان', position: 'خط وسط', age: 40, ballonDor: 1 },
  { id: 77, name: 'رافائيل لياو', nationality: 'البرتغال', league: 'الدوري الإيطالي', club: 'ميلان', position: 'مهاجم', age: 26, ballonDor: 0 },
  { id: 78, name: 'مايك مينيان', nationality: 'فرنسا', league: 'الدوري الإيطالي', club: 'ميلان', position: 'حارس مرمى', age: 30, ballonDor: 0 },
  { id: 79, name: 'كريستيان بوليسيتش', nationality: 'الولايات المتحدة', league: 'الدوري الإيطالي', club: 'ميلان', position: 'مهاجم', age: 27, ballonDor: 0 },
  { id: 80, name: 'كيفين دي بروين', nationality: 'بلجيكا', league: 'الدوري الإيطالي', club: 'نابولي', position: 'خط وسط', age: 34, ballonDor: 0 },
  { id: 81, name: 'روميلو لوكاكو', nationality: 'بلجيكا', league: 'الدوري الإيطالي', club: 'نابولي', position: 'مهاجم', age: 32, ballonDor: 0 },
  { id: 82, name: 'سكوت ماكتوميناي', nationality: 'اسكتلندا', league: 'الدوري الإيطالي', club: 'نابولي', position: 'خط وسط', age: 28, ballonDor: 0 },
  { id: 83, name: 'دوشان فلاهوفيتش', nationality: 'صربيا', league: 'الدوري الإيطالي', club: 'يوفنتوس', position: 'مهاجم', age: 25, ballonDor: 0 },
  { id: 84, name: 'بريمر', nationality: 'البرازيل', league: 'الدوري الإيطالي', club: 'يوفنتوس', position: 'مدافع', age: 28, ballonDor: 0 },
  { id: 85, name: 'كينان يلدز', nationality: 'تركيا', league: 'الدوري الإيطالي', club: 'يوفنتوس', position: 'مهاجم', age: 20, ballonDor: 0 },
  { id: 86, name: 'باولو ديبالا', nationality: 'الأرجنتين', league: 'الدوري الإيطالي', club: 'روما', position: 'مهاجم', age: 32, ballonDor: 0 },
  { id: 87, name: 'أديمولا لوكمان', nationality: 'نيجيريا', league: 'الدوري الإيطالي', club: 'أتالانتا', position: 'مهاجم', age: 28, ballonDor: 0 },
  { id: 88, name: 'مهدي طارمي', nationality: 'إيران', league: 'الدوري الإيطالي', club: 'إنتر ميلان', position: 'مهاجم', age: 33, ballonDor: 0 },

  // الدوري الألماني (14)
  { id: 89, name: 'هاري كين', nationality: 'إنجلترا', league: 'الدوري الألماني', club: 'بايرن ميونخ', position: 'مهاجم', age: 32, ballonDor: 0 },
  { id: 90, name: 'جمال موسيالا', nationality: 'ألمانيا', league: 'الدوري الألماني', club: 'بايرن ميونخ', position: 'خط وسط', age: 22, ballonDor: 0 },
  { id: 91, name: 'جوشوا كيميش', nationality: 'ألمانيا', league: 'الدوري الألماني', club: 'بايرن ميونخ', position: 'خط وسط', age: 30, ballonDor: 0 },
  { id: 92, name: 'مانويل نوير', nationality: 'ألمانيا', league: 'الدوري الألماني', club: 'بايرن ميونخ', position: 'حارس مرمى', age: 39, ballonDor: 0 },
  { id: 93, name: 'ألفونسو ديفيز', nationality: 'كندا', league: 'الدوري الألماني', club: 'بايرن ميونخ', position: 'مدافع', age: 25, ballonDor: 0 },
  { id: 94, name: 'مايكل أوليسيه', nationality: 'فرنسا', league: 'الدوري الألماني', club: 'بايرن ميونخ', position: 'مهاجم', age: 23, ballonDor: 0 },
  { id: 95, name: 'دايوت أوباميكانو', nationality: 'فرنسا', league: 'الدوري الألماني', club: 'بايرن ميونخ', position: 'مدافع', age: 27, ballonDor: 0 },
  { id: 96, name: 'كيم مين جاي', nationality: 'كوريا الجنوبية', league: 'الدوري الألماني', club: 'بايرن ميونخ', position: 'مدافع', age: 29, ballonDor: 0 },
  { id: 97, name: 'سيرهو غيراسي', nationality: 'غينيا', league: 'الدوري الألماني', club: 'بوروسيا دورتموند', position: 'مهاجم', age: 29, ballonDor: 0 },
  { id: 98, name: 'غريغور كوبيل', nationality: 'سويسرا', league: 'الدوري الألماني', club: 'بوروسيا دورتموند', position: 'حارس مرمى', age: 27, ballonDor: 0 },
  { id: 99, name: 'أليخاندرو غريمالدو', nationality: 'إسبانيا', league: 'الدوري الألماني', club: 'باير ليفركوزن', position: 'مدافع', age: 30, ballonDor: 0 },
  { id: 100, name: 'غرانيت تشاكا', nationality: 'سويسرا', league: 'الدوري الألماني', club: 'باير ليفركوزن', position: 'خط وسط', age: 33, ballonDor: 0 },
  { id: 101, name: 'تشافي سيمونز', nationality: 'هولندا', league: 'الدوري الألماني', club: 'لايبزيج', position: 'خط وسط', age: 22, ballonDor: 0 },
  { id: 102, name: 'كريم أديمي', nationality: 'ألمانيا', league: 'الدوري الألماني', club: 'بوروسيا دورتموند', position: 'مهاجم', age: 23, ballonDor: 0 },

  // الدوري الفرنسي (12)
  { id: 103, name: 'عثمان ديمبيلي', nationality: 'فرنسا', league: 'الدوري الفرنسي', club: 'باريس سان جيرمان', position: 'مهاجم', age: 28, ballonDor: 1 },
  { id: 104, name: 'أشرف حكيمي', nationality: 'المغرب', league: 'الدوري الفرنسي', club: 'باريس سان جيرمان', position: 'مدافع', age: 27, ballonDor: 0 },
  { id: 105, name: 'جانلويجي دوناروما', nationality: 'إيطاليا', league: 'الدوري الفرنسي', club: 'باريس سان جيرمان', position: 'حارس مرمى', age: 26, ballonDor: 0 },
  { id: 106, name: 'خفيتشا كفاراتسخيليا', nationality: 'جورجيا', league: 'الدوري الفرنسي', club: 'باريس سان جيرمان', position: 'مهاجم', age: 24, ballonDor: 0 },
  { id: 107, name: 'ماركينيوس', nationality: 'البرازيل', league: 'الدوري الفرنسي', club: 'باريس سان جيرمان', position: 'مدافع', age: 31, ballonDor: 0 },
  { id: 108, name: 'فيتينيا', nationality: 'البرتغال', league: 'الدوري الفرنسي', club: 'باريس سان جيرمان', position: 'خط وسط', age: 25, ballonDor: 0 },
  { id: 109, name: 'برادلي باركولا', nationality: 'فرنسا', league: 'الدوري الفرنسي', club: 'باريس سان جيرمان', position: 'مهاجم', age: 23, ballonDor: 0 },
  { id: 110, name: 'نونو مينديز', nationality: 'البرتغال', league: 'الدوري الفرنسي', club: 'باريس سان جيرمان', position: 'مدافع', age: 23, ballonDor: 0 },
  { id: 111, name: 'وارن زائير إيمري', nationality: 'فرنسا', league: 'الدوري الفرنسي', club: 'باريس سان جيرمان', position: 'خط وسط', age: 19, ballonDor: 0 },
  { id: 112, name: 'فابيان رويز', nationality: 'إسبانيا', league: 'الدوري الفرنسي', club: 'باريس سان جيرمان', position: 'خط وسط', age: 29, ballonDor: 0 },
  { id: 113, name: 'جوناثان ديفيد', nationality: 'كندا', league: 'الدوري الفرنسي', club: 'ليل', position: 'مهاجم', age: 25, ballonDor: 0 },
  { id: 114, name: 'ديزيري دوي', nationality: 'فرنسا', league: 'الدوري الفرنسي', club: 'باريس سان جيرمان', position: 'مهاجم', age: 20, ballonDor: 0 },

  // الدوري السعودي (15)
  { id: 115, name: 'كريستيانو رونالدو', nationality: 'البرتغال', league: 'الدوري السعودي', club: 'النصر', position: 'مهاجم', age: 40, ballonDor: 5 },
  { id: 116, name: 'ساديو ماني', nationality: 'السنغال', league: 'الدوري السعودي', club: 'النصر', position: 'مهاجم', age: 33, ballonDor: 0 },
  { id: 117, name: 'مارسيلو بروزوفيتش', nationality: 'كرواتيا', league: 'الدوري السعودي', club: 'النصر', position: 'خط وسط', age: 33, ballonDor: 0 },
  { id: 118, name: 'إيمريك لابورت', nationality: 'إسبانيا', league: 'الدوري السعودي', club: 'النصر', position: 'مدافع', age: 31, ballonDor: 0 },
  { id: 119, name: 'كريم بنزيما', nationality: 'فرنسا', league: 'الدوري السعودي', club: 'الاتحاد', position: 'مهاجم', age: 37, ballonDor: 1 },
  { id: 120, name: 'نغولو كانتي', nationality: 'فرنسا', league: 'الدوري السعودي', club: 'الاتحاد', position: 'خط وسط', age: 34, ballonDor: 0 },
  { id: 121, name: 'فابينيو', nationality: 'البرازيل', league: 'الدوري السعودي', club: 'الاتحاد', position: 'خط وسط', age: 32, ballonDor: 0 },
  { id: 122, name: 'حسام عوار', nationality: 'الجزائر', league: 'الدوري السعودي', club: 'الاتحاد', position: 'خط وسط', age: 27, ballonDor: 0 },
  { id: 123, name: 'رياض محرز', nationality: 'الجزائر', league: 'الدوري السعودي', club: 'الأهلي السعودي', position: 'مهاجم', age: 34, ballonDor: 0 },
  { id: 124, name: 'روبرتو فيرمينو', nationality: 'البرازيل', league: 'الدوري السعودي', club: 'الأهلي السعودي', position: 'مهاجم', age: 34, ballonDor: 0 },
  { id: 125, name: 'فرانك كيسييه', nationality: 'ساحل العاج', league: 'الدوري السعودي', club: 'الأهلي السعودي', position: 'خط وسط', age: 28, ballonDor: 0 },
  { id: 126, name: 'ياسين بونو', nationality: 'المغرب', league: 'الدوري السعودي', club: 'الهلال', position: 'حارس مرمى', age: 34, ballonDor: 0 },
  { id: 127, name: 'كاليدو كوليبالي', nationality: 'السنغال', league: 'الدوري السعودي', club: 'الهلال', position: 'مدافع', age: 34, ballonDor: 0 },
  { id: 128, name: 'روبن نيفيز', nationality: 'البرتغال', league: 'الدوري السعودي', club: 'الهلال', position: 'خط وسط', age: 28, ballonDor: 0 },
  { id: 129, name: 'ألكسندر ميتروفيتش', nationality: 'صربيا', league: 'الدوري السعودي', club: 'الهلال', position: 'مهاجم', age: 31, ballonDor: 0 },
  { id: 130, name: 'ثيو هيرنانديز', nationality: 'فرنسا', league: 'الدوري السعودي', club: 'الهلال', position: 'مدافع', age: 28, ballonDor: 0 },

  // الدوري الأمريكي (8)
  { id: 131, name: 'ليونيل ميسي', nationality: 'الأرجنتين', league: 'الدوري الأمريكي', club: 'إنتر ميامي', position: 'مهاجم', age: 38, ballonDor: 8 },
  { id: 132, name: 'لويس سواريز', nationality: 'أوروغواي', league: 'الدوري الأمريكي', club: 'إنتر ميامي', position: 'مهاجم', age: 38, ballonDor: 0 },
  { id: 133, name: 'سيرجيو بوسكيتس', nationality: 'إسبانيا', league: 'الدوري الأمريكي', club: 'إنتر ميامي', position: 'خط وسط', age: 37, ballonDor: 0 },
  { id: 134, name: 'جوردي ألبا', nationality: 'إسبانيا', league: 'الدوري الأمريكي', club: 'إنتر ميامي', position: 'مدافع', age: 36, ballonDor: 0 },
  { id: 135, name: 'سون هيونغ مين', nationality: 'كوريا الجنوبية', league: 'الدوري الأمريكي', club: 'لوس أنجلوس إف سي', position: 'مهاجم', age: 33, ballonDor: 0 },
  { id: 136, name: 'ماركو رويس', nationality: 'ألمانيا', league: 'الدوري الأمريكي', club: 'لوس أنجلوس غالاكسي', position: 'خط وسط', age: 36, ballonDor: 0 },
  { id: 137, name: 'أوليفييه جيرو', nationality: 'فرنسا', league: 'الدوري الأمريكي', club: 'لوس أنجلوس إف سي', position: 'مهاجم', age: 39, ballonDor: 0 },
  { id: 138, name: 'هوغو لوريس', nationality: 'فرنسا', league: 'الدوري الأمريكي', club: 'لوس أنجلوس إف سي', position: 'حارس مرمى', age: 38, ballonDor: 0 },

  // الدوري المصري (12)
  { id: 139, name: 'محمد الشناوي', nationality: 'مصر', league: 'الدوري المصري', club: 'الأهلي', position: 'حارس مرمى', age: 36, ballonDor: 0 },
  { id: 140, name: 'إمام عاشور', nationality: 'مصر', league: 'الدوري المصري', club: 'الأهلي', position: 'خط وسط', age: 27, ballonDor: 0 },
  { id: 141, name: 'أحمد سيد زيزو', nationality: 'مصر', league: 'الدوري المصري', club: 'الأهلي', position: 'مهاجم', age: 29, ballonDor: 0 },
  { id: 142, name: 'محمود تريزيجيه', nationality: 'مصر', league: 'الدوري المصري', club: 'الأهلي', position: 'مهاجم', age: 31, ballonDor: 0 },
  { id: 143, name: 'علي معلول', nationality: 'تونس', league: 'الدوري المصري', club: 'الأهلي', position: 'مدافع', age: 35, ballonDor: 0 },
  { id: 144, name: 'وسام أبو علي', nationality: 'الدنمارك', league: 'الدوري المصري', club: 'الأهلي', position: 'مهاجم', age: 26, ballonDor: 0 },
  { id: 145, name: 'حسين الشحات', nationality: 'مصر', league: 'الدوري المصري', club: 'الأهلي', position: 'مهاجم', age: 33, ballonDor: 0 },
  { id: 146, name: 'مروان عطية', nationality: 'مصر', league: 'الدوري المصري', club: 'الأهلي', position: 'خط وسط', age: 27, ballonDor: 0 },
  { id: 147, name: 'أليو ديانج', nationality: 'مالي', league: 'الدوري المصري', club: 'الأهلي', position: 'خط وسط', age: 28, ballonDor: 0 },
  { id: 148, name: 'شيكابالا', nationality: 'مصر', league: 'الدوري المصري', club: 'الزمالك', position: 'مهاجم', age: 39, ballonDor: 0 },
  { id: 149, name: 'عبدالله السعيد', nationality: 'مصر', league: 'الدوري المصري', club: 'الزمالك', position: 'خط وسط', age: 40, ballonDor: 0 },
  { id: 150, name: 'سيف الدين الجزيري', nationality: 'تونس', league: 'الدوري المصري', club: 'الزمالك', position: 'مهاجم', age: 32, ballonDor: 0 },

  // الدوري التركي + البرتغالي + البرازيلي + الهولندي (18)
  { id: 151, name: 'فيكتور أوسيمين', nationality: 'نيجيريا', league: 'الدوري التركي', club: 'غلطة سراي', position: 'مهاجم', age: 26, ballonDor: 0 },
  { id: 152, name: 'ماورو إيكاردي', nationality: 'الأرجنتين', league: 'الدوري التركي', club: 'غلطة سراي', position: 'مهاجم', age: 32, ballonDor: 0 },
  { id: 153, name: 'ليروي ساني', nationality: 'ألمانيا', league: 'الدوري التركي', club: 'غلطة سراي', position: 'مهاجم', age: 29, ballonDor: 0 },
  { id: 154, name: 'فرناندو موسليرا', nationality: 'أوروغواي', league: 'الدوري التركي', club: 'غلطة سراي', position: 'حارس مرمى', age: 39, ballonDor: 0 },
  { id: 155, name: 'يوسف النصيري', nationality: 'المغرب', league: 'الدوري التركي', club: 'فنربخشة', position: 'مهاجم', age: 28, ballonDor: 0 },
  { id: 156, name: 'إدين دجيكو', nationality: 'صربيا', league: 'الدوري التركي', club: 'فنربخشة', position: 'مهاجم', age: 39, ballonDor: 0 },
  { id: 157, name: 'مصطفى محمد', nationality: 'مصر', league: 'الدوري الفرنسي', club: 'نانت', position: 'مهاجم', age: 27, ballonDor: 0 },
  { id: 158, name: 'أنخيل دي ماريا', nationality: 'الأرجنتين', league: 'الدوري البرتغالي', club: 'بنفيكا', position: 'مهاجم', age: 37, ballonDor: 0 },
  { id: 159, name: 'نيكولاس أوتاميندي', nationality: 'الأرجنتين', league: 'الدوري البرتغالي', club: 'بنفيكا', position: 'مدافع', age: 37, ballonDor: 0 },
  { id: 160, name: 'ديوغو كوستا', nationality: 'البرتغال', league: 'الدوري البرتغالي', club: 'بورتو', position: 'حارس مرمى', age: 26, ballonDor: 0 },
  { id: 161, name: 'نيمار', nationality: 'البرازيل', league: 'الدوري البرازيلي', club: 'سانتوس', position: 'مهاجم', age: 33, ballonDor: 0 },
  { id: 162, name: 'ممفيس ديباي', nationality: 'هولندا', league: 'الدوري البرازيلي', club: 'كورينثيانز', position: 'مهاجم', age: 31, ballonDor: 0 },
  { id: 163, name: 'تياغو سيلفا', nationality: 'البرازيل', league: 'الدوري البرازيلي', club: 'فلومينينسي', position: 'مدافع', age: 41, ballonDor: 0 },
  { id: 164, name: 'فيكتور غيوكيريس', nationality: 'السويد', league: 'الدوري الإنجليزي', club: 'آرسنال', position: 'مهاجم', age: 27, ballonDor: 0 },
  { id: 165, name: 'سيرجيو راموس', nationality: 'إسبانيا', league: 'الدوري المكسيكي', club: 'مونتيري', position: 'مدافع', age: 39, ballonDor: 0 },
  { id: 166, name: 'خاميس رودريغيز', nationality: 'كولومبيا', league: 'الدوري المكسيكي', club: 'ليون', position: 'خط وسط', age: 34, ballonDor: 0 },
  { id: 167, name: 'لويس دياز', nationality: 'كولومبيا', league: 'الدوري الألماني', club: 'بايرن ميونخ', position: 'مهاجم', age: 28, ballonDor: 0 },
  { id: 168, name: 'أليكسيس سانشيز', nationality: 'تشيلي', league: 'الدوري الإيطالي', club: 'أودينيزي', position: 'مهاجم', age: 36, ballonDor: 0 },
];

export function buildDeductiveQuestions(players: FamousPlayer[]): DeductiveQuestion[] {
  const questions: DeductiveQuestion[] = [];

  // Position
  for (const pos of POSITIONS) {
    questions.push({
      id: `pos:${pos}`,
      category: 'position',
      label: `هل مركزه ${pos}؟`,
      test: (p) => p.position === pos,
    });
  }

  // Leagues
  const leagues = Array.from(new Set(players.map((p) => p.league))).sort((a, b) =>
    a.localeCompare(b, 'ar')
  );
  for (const league of leagues) {
    questions.push({
      id: `league:${league}`,
      category: 'league',
      label: `هل يلعب في ${league}؟`,
      test: (p) => p.league === league,
    });
  }

  // Nationalities
  const nationalities = Array.from(new Set(players.map((p) => p.nationality))).sort((a, b) =>
    a.localeCompare(b, 'ar')
  );
  for (const nat of nationalities) {
    const adj = NATIONALITY_ADJECTIVES[nat];
    questions.push({
      id: `nat:${nat}`,
      category: 'nationality',
      label: adj ? `هل جنسيته ${adj}؟` : `هل هو من ${nat}؟`,
      test: (p) => p.nationality === nat,
    });
  }

  // Clubs
  const clubs = Array.from(new Set(players.map((p) => p.club))).sort((a, b) =>
    a.localeCompare(b, 'ar')
  );
  for (const club of clubs) {
    questions.push({
      id: `club:${club}`,
      category: 'club',
      label: `هل يلعب لنادي ${club}؟`,
      test: (p) => p.club === club,
    });
  }

  // Age ranges
  const ageChecks: Array<{ id: string; label: string; test: (p: FamousPlayer) => boolean }> = [
    { id: 'age:lt25', label: 'هل عمره أقل من ٢٥ سنة؟', test: (p) => p.age < 25 },
    { id: 'age:gte25', label: 'هل عمره ٢٥ سنة أو أكثر؟', test: (p) => p.age >= 25 },
    { id: 'age:lt30', label: 'هل عمره أقل من ٣٠ سنة؟', test: (p) => p.age < 30 },
    { id: 'age:gte30', label: 'هل عمره ٣٠ سنة أو أكثر؟', test: (p) => p.age >= 30 },
    { id: 'age:lt35', label: 'هل عمره أقل من ٣٥ سنة؟', test: (p) => p.age < 35 },
    { id: 'age:gte35', label: 'هل عمره ٣٥ سنة أو أكثر؟', test: (p) => p.age >= 35 },
  ];
  for (const check of ageChecks) {
    questions.push({ ...check, category: 'age' });
  }

  // Ballon d'Or
  const ballonChecks: Array<{ id: string; label: string; test: (p: FamousPlayer) => boolean }> = [
    { id: 'bd:gt0', label: 'هل فاز بالكرة الذهبية من قبل؟', test: (p) => p.ballonDor > 0 },
    { id: 'bd:0', label: 'هل رصيده صفر من الكرات الذهبية؟', test: (p) => p.ballonDor === 0 },
    { id: 'bd:gt1', label: 'هل فاز بأكثر من كرة ذهبية واحدة؟', test: (p) => p.ballonDor > 1 },
    { id: 'bd:gte5', label: 'هل فاز بـ ٥ كرات ذهبية أو أكثر؟', test: (p) => p.ballonDor >= 5 },
  ];
  for (const check of ballonChecks) {
    questions.push({ ...check, category: 'ballonDor' });
  }

  return questions;
}

export function filterCandidates(
  players: FamousPlayer[],
  qaLog: QAEntry[],
  allQuestions: DeductiveQuestion[]
): FamousPlayer[] {
  if (qaLog.length === 0) return players;
  const byId = new Map(allQuestions.map((q) => [q.id, q]));
  return players.filter((p) =>
    qaLog.every((entry) => {
      const q = byId.get(entry.questionId);
      return q ? q.test(p) === entry.answer : true;
    })
  );
}

/**
 * Pure deterministic bot question selector: picks the unasked question that
 * splits the remaining candidate pool closest to 50/50.
 */
export function pickBestBotQuestion(
  candidates: FamousPlayer[],
  allQuestions: DeductiveQuestion[],
  askedIds: Set<string>
): DeductiveQuestion | null {
  if (candidates.length <= 1) return null;
  const target = candidates.length / 2;
  let best: DeductiveQuestion | null = null;
  let bestDiff = Infinity;

  for (const q of allQuestions) {
    if (askedIds.has(q.id)) continue;
    let yesCount = 0;
    for (const c of candidates) {
      if (q.test(c)) yesCount += 1;
    }
    if (yesCount === 0 || yesCount === candidates.length) continue;
    const diff = Math.abs(yesCount - target);
    if (diff < bestDiff) {
      bestDiff = diff;
      best = q;
      if (diff === 0) break;
    }
  }

  return best;
}

export function pickRandomPlayer(players: FamousPlayer[], excludeId?: number): FamousPlayer {
  const pool = excludeId !== undefined ? players.filter((p) => p.id !== excludeId) : players;
  return pool[Math.floor(Math.random() * pool.length)];
}
