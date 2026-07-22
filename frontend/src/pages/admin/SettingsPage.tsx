import { useQuery } from "@tanstack/react-query";
import { getDamageSettings } from "@/api/admin";
import { Card } from "@/components/common/Card";
import { CardSkeleton } from "@/components/common/LoadingSkeleton";
import { formatNumber } from "@/utils/format";

export function SettingsPage() {
  const settingsQuery = useQuery({ queryKey: ["damage-settings"], queryFn: getDamageSettings });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold text-slate-800">ตั้งค่าระบบ</h1>
        <p className="text-sm text-slate-400">ค่าสัมประสิทธิ์เริ่มต้นสำหรับการประเมินมูลค่าความเสียหาย</p>
      </div>

      {settingsQuery.isLoading ? (
        <CardSkeleton />
      ) : (
        <Card title="ค่าเริ่มต้นสำหรับสูตรประเมินความเสียหาย">
          <p className="mb-3 text-xs text-slate-400">
            มูลค่าความเสียหาย = พื้นที่น้ำท่วม × มูลค่าสินทรัพย์ต่อหน่วย × ค่าสัมประสิทธิ์ความเสียหาย × ค่าสัมประสิทธิ์ความรุนแรง
            (สามารถกำหนดค่าเฉพาะเหตุการณ์ได้ที่หน้าประเมินผลกระทบ)
          </p>
          <dl className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <div className="rounded-lg bg-slate-50 p-3">
              <dt className="text-xs text-slate-400">มูลค่าสินทรัพย์ต่อไร่ (ค่าเริ่มต้น)</dt>
              <dd className="text-lg font-semibold text-slate-700">
                {formatNumber(settingsQuery.data?.default_asset_value_per_rai, 0)} บาท
              </dd>
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <dt className="text-xs text-slate-400">ค่าสัมประสิทธิ์ความเสียหาย</dt>
              <dd className="text-lg font-semibold text-slate-700">{settingsQuery.data?.default_damage_factor}</dd>
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <dt className="text-xs text-slate-400">ค่าสัมประสิทธิ์ความรุนแรง</dt>
              <dd className="text-lg font-semibold text-slate-700">{settingsQuery.data?.default_severity_factor}</dd>
            </div>
          </dl>
        </Card>
      )}

      <Card title="การเชื่อมต่อ Google Earth Engine">
        <p className="text-sm text-slate-500">
          ระบบใช้ผู้ให้บริการข้อมูลจำลอง (Mock Provider) แทน Google Earth Engine จนกว่าจะตั้งค่า GEE_ENABLED, GEE_PROJECT_ID
          และ Service Account ในไฟล์ .env ของ Back-end — ดูรายละเอียดที่หน้า README ของโปรเจกต์
        </p>
      </Card>
    </div>
  );
}
