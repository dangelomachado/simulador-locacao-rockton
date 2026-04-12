"use client";

interface KPICardProps {
  label: string;
  value: string;
  sub?: string;
  positive?: boolean;
}

export function KPICard({ label, value, sub, positive }: KPICardProps) {
  const valueColor = positive === true
    ? "text-emerald-600"
    : positive === false
    ? "text-red-500"
    : "text-slate-800";

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm hover:shadow-md transition">
      <p className="text-[11px] text-gray-500 font-medium mb-1.5">{label}</p>
      <p className={`text-lg font-bold font-mono ${valueColor}`}>
        {value}
      </p>
      {sub && <p className="text-[11px] text-gray-400 mt-1 font-mono">{sub}</p>}
    </div>
  );
}
