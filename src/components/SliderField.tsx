"use client";

interface SliderFieldProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  suffix?: string;
  onChange: (val: number) => void;
}

export function SliderField({ label, value, min, max, step, suffix = "%", onChange }: SliderFieldProps) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-sm text-slate-300 whitespace-nowrap">{label}</span>
      <div className="flex items-center gap-1">
        <input
          type="number"
          value={value}
          min={min}
          max={max}
          step={step}
          onChange={(e) => {
            const v = parseFloat(e.target.value);
            if (!isNaN(v)) onChange(Math.max(min, Math.min(max, v)));
          }}
          className="w-24 text-right font-mono font-semibold text-sm bg-slate-700 border border-slate-600 rounded-lg px-2 py-1.5 text-white focus:border-blue-400 focus:outline-none focus:ring-1 focus:ring-blue-400/30 transition"
        />
        <span className="text-xs text-slate-400 w-6">{suffix === "R$" ? "R$" : suffix}</span>
      </div>
    </div>
  );
}
