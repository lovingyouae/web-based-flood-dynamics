const LEGEND_ITEMS: Array<{ label: string; color: string }> = [
  { label: "สถานีปกติ", color: "#16a34a" },
  { label: "สถานีเฝ้าระวัง", color: "#d97706" },
  { label: "สถานีวิกฤต", color: "#dc2626" },
  { label: "ไม่มีข้อมูล", color: "#94a3b8" },
];

export function MapLegend() {
  return (
    <div className="pointer-events-auto absolute bottom-4 left-4 z-[1000] rounded-lg bg-white/95 p-3 text-xs shadow-md">
      <p className="mb-1.5 font-semibold text-slate-600">คำอธิบายสัญลักษณ์</p>
      <ul className="space-y-1">
        {LEGEND_ITEMS.map((item) => (
          <li key={item.label} className="flex items-center gap-2">
            <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
            <span className="text-slate-600">{item.label}</span>
          </li>
        ))}
        <li className="flex items-center gap-2">
          <span className="inline-block h-2.5 w-4 rounded-sm bg-sky-500/50" />
          <span className="text-slate-600">ขอบเขตพื้นที่น้ำท่วม</span>
        </li>
      </ul>
    </div>
  );
}
