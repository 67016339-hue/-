export type ZoneId =
  | 'overview'
  | 'building1'
  | 'building2'
  | 'building3'
  | 'dome'
  | 'field'
  | 'hall'
  | 'topdown';

export type LightingPreset = 'day' | 'golden' | 'dusk';

export interface CampusZone {
  id: ZoneId;
  shortLabel: string;
  name: string;
  subtitle: string;
  floorsLabel?: string;
  footprintLabel?: string;
  description: string;
  cameraPos: [number, number, number];
  targetPos: [number, number, number];
  labelAnchor?: [number, number, number];
  inspectable: boolean;
  swatch: string;
}

export const CAMPUS_ZONES: CampusZone[] = [
  {
    id: 'overview',
    shortLabel: 'มุมมองรวม',
    name: 'โรงเรียนสามพรานวิทยา',
    subtitle: 'มุมมองรวมทั้งบริเวณ',
    description:
      'ผังโรงเรียนแบบ 3 มิติ ครบทั้งอาคารเรียนหมายเลข 1 (4 ชั้น), อาคารหมายเลข 2 (3 ชั้น), อาคารหมายเลข 3 (3 ชั้น), โดมหลังคาโค้งสีส้มอิฐ และสนามฟุตบอลกลางแจ้ง',
    cameraPos: [92, 68, 96],
    targetPos: [2, 3, 6],
    inspectable: false,
    swatch: '#3B6F8F',
  },
  {
    id: 'building1',
    shortLabel: 'อาคาร 1',
    name: 'อาคารหมายเลข 1',
    subtitle: 'อาคารยาวหลังคาสีเทา ฝั่งเหนือ-ขวา',
    floorsLabel: '4 ชั้น',
    footprintLabel: '56 × 11.5 ม.',
    description:
      'อาคารเรียนหลักทรงยาวแนวนอนด้านเหนือฝั่งขวา หลังคาสีเทาเข้ม สูง 4 ชั้น โครงสร้างคอนกรีตสีครีมพร้อมระเบียงทางเดินยาวหันหน้าสู่ถนนด้านเหนือและสนามฟุตบอล',
    cameraPos: [48, 28, -14],
    targetPos: [23, 8, -60],
    labelAnchor: [23, 21.5, -60],
    inspectable: true,
    swatch: '#4A525A',
  },
  {
    id: 'building2',
    shortLabel: 'อาคาร 2',
    name: 'อาคารหมายเลข 2',
    subtitle: 'แนวนอนฝั่งใต้',
    floorsLabel: '3 ชั้น',
    footprintLabel: '52 × 10 ม.',
    description:
      'อาคารเรียนแนวนอนทิศใต้ สูง 3 ชั้น วางขนานขอบด้านใต้ของพื้นที่โรงเรียน เชื่อมต่อแนวทางเดินกับอาคาร 3 และหันหน้าสู่ลานหน้าโดมอเนกประสงค์',
    cameraPos: [14, 22, 102],
    targetPos: [10, 5.5, 59],
    labelAnchor: [10, 16.5, 59],
    inspectable: true,
    swatch: '#C25B3E',
  },
  {
    id: 'building3',
    shortLabel: 'อาคาร 3',
    name: 'อาคารหมายเลข 3',
    subtitle: 'แนวเหนือ-ใต้ ฝั่งตะวันตก',
    floorsLabel: '3 ชั้น',
    footprintLabel: '54 × 11 ม.',
    description:
      'อาคารเรียนแนวยาวต่อเนื่องในแนวเหนือ-ใต้ฝั่งตะวันตก (ปรับจากอาคาร 1 เดิม) สูง 3 ชั้น หลังคากระเบื้องสีส้มอิฐ เชื่อมต่อทางเดินกับอาคารหมายเลข 2 ทางด้านใต้',
    cameraPos: [26, 24, 24],
    targetPos: [-15, 6, 19],
    labelAnchor: [-15, 17.5, 19],
    inspectable: true,
    swatch: '#B95439',
  },
  {
    id: 'dome',
    shortLabel: 'โดมสีส้มอิฐ',
    name: 'โดมอเนกประสงค์หลังคาโค้ง',
    subtitle: 'มุมตะวันออกเฉียงใต้',
    floorsLabel: 'โครงเหล็กช่วงกว้าง',
    footprintLabel: '40 × 23 ม.',
    description:
      'จุดเด่นสำคัญทางด้านขวาล่าง โครงหลังคาโค้งเมทัลชีทโทนสีส้มอิฐคลุมพื้นที่อเนกประสงค์และสนามกีฬาในร่ม พร้อมโครงถักเหล็กโค้ง เสาคอนกรีตเสริมเหล็ก และอาคารเวทีด้านใต้',
    cameraPos: [68, 25, 44],
    targetPos: [18, 5, 33],
    labelAnchor: [18, 16.5, 33],
    inspectable: true,
    swatch: '#C9684E',
  },
  {
    id: 'field',
    shortLabel: 'สนามฟุตบอล',
    name: 'สนามฟุตบอลหญ้าเขียว',
    subtitle: 'พื้นที่กลางโรงเรียน',
    floorsLabel: 'สนามกลางแจ้ง',
    footprintLabel: '36 × 56 ม.',
    description:
      'สนามฟุตบอลหญ้าสีเขียวตีเส้นมาตรฐานตรงกลางโรงเรียน พร้อมเสาประตูตาข่าย ซุ้มที่นั่งริมสนาม เสาธงชาติ และแนวต้นไม้ร่มรื่นล้อมรอบ',
    cameraPos: [58, 34, -8],
    targetPos: [19, 1, -10],
    labelAnchor: [19, 5, -10],
    inspectable: true,
    swatch: '#4C8B40',
  },
  {
    id: 'hall',
    shortLabel: 'หอประชุม',
    name: 'หอประชุมฝั่งตะวันตกเฉียงเหนือ',
    subtitle: 'ฝั่งตะวันตกเฉียงเหนือ',
    floorsLabel: '1–2 ชั้น',
    footprintLabel: '30 × 17 ม.',
    description:
      'อาคารหอประชุมหลังคาจั่วสีเทาเข้มและกันสาดสีเขียวน้ำทะเลทางตะวันตกเฉียงเหนือ เชื่อมต่อกับลานกิจกรรมและอาคารด้านตะวันตกเฉียงเหนือ',
    cameraPos: [-6, 32, -8],
    targetPos: [-28, 5, -28],
    labelAnchor: [-28, 14, -28],
    inspectable: true,
    swatch: '#4A525A',
  },
  {
    id: 'topdown',
    shortLabel: 'มุมสูง 90°',
    name: 'มุมมองผังบน 90°',
    subtitle: 'เทียบตรงกับภาพแผนที่ดาวเทียม',
    description:
      'มุมมองตรงจากด้านบนเพื่อเปรียบเทียบตำแหน่งอาคาร ถนน โดม และสนามฟุตบอลกับภาพแผนที่อ้างอิงได้อย่างแม่นยำ',
    cameraPos: [2, 168, 8],
    targetPos: [2, 0, 4],
    inspectable: false,
    swatch: '#5B6770',
  },
];

export const ZONE_MAP = new Map<ZoneId, CampusZone>(
  CAMPUS_ZONES.map((z) => [z.id, z]),
);
