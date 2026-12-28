export interface CoverPreset {
  id: string;
  label: string;
  labelEn: string;
  subtitle: string;
  subtitleEn: string;
  url: string;
  imageClass: string;
  thumbClass: string;
}

export const COVER_PRESETS: CoverPreset[] = [
  {
    id: 'morning-coffee-river',
    label: 'จิบกาแฟริมแม่น้ำยามเช้า',
    labelEn: 'Riverside Morning Coffee',
    subtitle: 'แสงแดดอุ่นและแก้วกาแฟสีเหลืองริมสะพาน',
    subtitleEn: 'Warm sunrise with yellow coffee mugs by the bridge',
    url: '/assets/aistudio/20250102_072313_fe6e15e5.jpg',
    imageClass: 'object-cover object-center',
    thumbClass: 'object-cover object-center',
  },
  {
    id: 'misty-resort',
    label: 'รีสอร์ทกลางทะเลหมอก',
    labelEn: 'Misty Mountain Villas',
    subtitle: 'บ้านพักสีขาวท่ามกลางสายหมอกและขุนเขา',
    subtitleEn: 'White minimalist villas nestled in morning fog',
    url: '/assets/aistudio/20241231_065001_d5576bc4.jpg',
    imageClass: 'object-cover object-[50%_45%]',
    thumbClass: 'object-cover object-[50%_45%]',
  },
  {
    id: 'bamboo-drip',
    label: 'ดริปกาแฟไม้ไผ่วิวหมอก',
    labelEn: 'Bamboo Drip Coffee',
    subtitle: 'ชุดดริปกาแฟไม้ไผ่รับลมหนาวบนดอย',
    subtitleEn: 'Handcrafted bamboo dripper overlooking misty hills',
    url: '/assets/aistudio/Screenshot_20241231_085238_Gallery_ef0cd722.jpg',
    // ซูมเล็กน้อยเพื่อตัดขอบดำบน-ล่างของภาพแคปหน้าจอออกให้เต็มกรอบสวยงาม
    imageClass: 'object-cover object-[50%_52%] scale-[1.22]',
    thumbClass: 'object-cover object-[50%_52%] scale-[1.25]',
  },
  {
    id: 'morning-blossom',
    label: 'ดอกไม้ขาวรับลมเช้า',
    labelEn: 'Morning White Blossom',
    subtitle: 'กลีบดอกไม้สีขาวกับใบไม้เขียวชุ่มน้ำค้าง',
    subtitleEn: 'Fresh white petals with morning dew',
    url: '/assets/aistudio/20241231_065131_d5ce69bc.jpg',
    imageClass: 'object-cover object-[50%_58%]',
    thumbClass: 'object-cover object-[50%_58%]',
  },
];

export const DEFAULT_COVER_IMAGE = COVER_PRESETS[0].url;

export function getCoverImageClass(url?: string, isThumbnail = false): string {
  const matched = COVER_PRESETS.find((preset) => preset.url === url);
  if (matched) {
    return isThumbnail ? matched.thumbClass : matched.imageClass;
  }
  return 'object-cover object-center';
}
