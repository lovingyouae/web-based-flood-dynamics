import { useState } from "react";

interface ParsedGeoJson {
  geometry: Record<string, unknown>;
  featureCount: number;
}

interface GeoJsonUploadFormProps {
  onSubmit: (data: { analysisDate: string; method: string; geometry: Record<string, unknown> }) => Promise<void>;
  submitting?: boolean;
}

interface RawGeoJsonInput {
  type?: string;
  features?: Array<{ geometry: Record<string, unknown> }>;
  geometry?: Record<string, unknown>;
  coordinates?: unknown;
}

function extractFirstGeometry(raw: unknown): ParsedGeoJson | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as RawGeoJsonInput;
  if (obj.type === "FeatureCollection" && Array.isArray(obj.features) && obj.features.length > 0) {
    return { geometry: obj.features[0]!.geometry, featureCount: obj.features.length };
  }
  if (obj.type === "Feature" && obj.geometry) {
    return { geometry: obj.geometry, featureCount: 1 };
  }
  if (typeof obj.type === "string" && "coordinates" in obj) {
    return { geometry: obj as unknown as Record<string, unknown>, featureCount: 1 };
  }
  return null;
}

export function GeoJsonUploadForm({ onSubmit, submitting }: GeoJsonUploadFormProps) {
  const [fileName, setFileName] = useState<string | null>(null);
  const [parsed, setParsed] = useState<ParsedGeoJson | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [analysisDate, setAnalysisDate] = useState("");
  const [method, setMethod] = useState("manual_geojson_import");

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setParseError(null);
    setParsed(null);
    try {
      const text = await file.text();
      const json = JSON.parse(text);
      const result = extractFirstGeometry(json);
      if (!result) {
        setParseError("ไม่พบข้อมูล Geometry ที่ถูกต้องในไฟล์ (รองรับเฉพาะ GeoJSON Feature/FeatureCollection)");
        return;
      }
      setParsed(result);
    } catch {
      setParseError("ไม่สามารถอ่านไฟล์ได้ กรุณาตรวจสอบว่าเป็นไฟล์ GeoJSON ที่ถูกต้อง (.geojson หรือ .json)");
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!parsed || !analysisDate) return;
    await onSubmit({ analysisDate, method, geometry: parsed.geometry });
    setParsed(null);
    setFileName(null);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div>
        <label className="mb-1 block text-sm text-slate-600">ไฟล์ GeoJSON ขอบเขตน้ำท่วม</label>
        <input
          type="file"
          accept=".json,.geojson,application/geo+json,application/json"
          onChange={handleFile}
          className="w-full text-sm"
        />
        {fileName && !parseError && (
          <p className="mt-1 text-xs text-emerald-600">
            อ่านไฟล์ {fileName} สำเร็จ ({parsed?.featureCount} feature) — จะใช้ Feature แรกในการนำเข้า
          </p>
        )}
        {parseError && <p className="mt-1 text-xs text-rose-600">{parseError}</p>}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1 block text-sm text-slate-600">วันที่ตรวจพบ</label>
          <input
            type="date"
            value={analysisDate}
            onChange={(e) => setAnalysisDate(e.target.value)}
            required
            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm text-slate-600">วิธี/แหล่งข้อมูล</label>
          <input
            value={method}
            onChange={(e) => setMethod(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
          />
        </div>
      </div>
      <button
        type="submit"
        disabled={!parsed || !analysisDate || submitting}
        className="w-full rounded-lg bg-brand-600 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
      >
        {submitting ? "กำลังนำเข้า..." : "นำเข้าขอบเขตน้ำท่วม"}
      </button>
    </form>
  );
}
