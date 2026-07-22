const THAI_MONTHS = [
  "ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.",
  "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค.",
];

export function formatThaiDate(isoDate: string | null | undefined): string {
  if (!isoDate) return "-";
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "-";
  const buddhistYear = date.getFullYear() + 543;
  return `${date.getDate()} ${THAI_MONTHS[date.getMonth()]} ${buddhistYear}`;
}

export function formatIsoDate(isoDate: string | null | undefined): string {
  if (!isoDate) return "-";
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toISOString().slice(0, 10);
}

export function formatNumber(value: number | null | undefined, digits = 0): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "-";
  return value.toLocaleString("th-TH", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

export function formatCurrency(value: number | null | undefined): string {
  if (value === null || value === undefined) return "-";
  return `${formatNumber(value, 0)} บาท`;
}

export function sqKmToRai(sqKm: number): number {
  return sqKm * 625;
}

const STATUS_LABELS_TH: Record<string, string> = {
  normal: "ปกติ",
  watch: "เฝ้าระวัง",
  critical: "วิกฤต",
  no_data: "ไม่มีข้อมูล",
  monitoring: "กำลังติดตาม",
  active: "กำลังเกิดเหตุ",
  receding: "น้ำกำลังลด",
  closed: "ปิดเคส",
  low: "ต่ำ",
  moderate: "ปานกลาง",
  high: "สูง",
  severe: "รุนแรง",
  rising: "เพิ่มขึ้น",
  falling: "ลดลง",
  stable: "คงที่",
  administrator: "ผู้ดูแลระบบ",
  analyst: "นักวิเคราะห์",
  viewer: "ผู้ใช้งานทั่วไป",
};

export function translateStatus(status: string | null | undefined): string {
  if (!status) return "-";
  return STATUS_LABELS_TH[status] ?? status;
}
