import { EmptyState } from "@/components/common/EmptyState";

export function HydrologyAnalysisPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold text-slate-800">วิเคราะห์อุทกวิทยา (DEM)</h1>
        <p className="text-sm text-slate-400">
          Flow Direction, Flow Accumulation และ Watershed Delineation
        </p>
      </div>
      <EmptyState
        title="อยู่ระหว่างการพัฒนา (Phase 6)"
        description="โมดูลนี้จะรองรับการนำเข้า DEM และประมวลผลทิศทาง/การสะสมของน้ำด้วย Rasterio และ GDAL ในระยะถัดไป ปัจจุบันยังไม่มีข้อมูลหรือฟังก์ชันการประมวลผลจริง"
      />
    </div>
  );
}
