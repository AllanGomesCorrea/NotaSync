"use client";

import { CalendarDays } from "lucide-react";

const BUTTON_THRESHOLD = 4;

interface YearFilterProps {
  availableYears: number[];
  year: number | null;
  onChange: (year: number | null) => void;
}

export function YearFilter({ availableYears, year, onChange }: YearFilterProps) {
  if (availableYears.length === 0) return null;

  if (availableYears.length <= BUTTON_THRESHOLD) {
    return (
      <div className="flex items-center gap-1.5">
        <CalendarDays className="size-4 text-muted-foreground" />
        <button
          onClick={() => onChange(null)}
          className={`inline-flex h-7 items-center rounded-md px-2.5 text-xs font-medium transition-colors ${
            !year ? "bg-primary text-primary-foreground" : "border border-border hover:bg-muted"
          }`}
        >
          Todos
        </button>
        {availableYears.map((y) => (
          <button
            key={y}
            onClick={() => onChange(y)}
            className={`inline-flex h-7 items-center rounded-md px-2.5 text-xs font-mono font-medium transition-colors ${
              year === y ? "bg-primary text-primary-foreground" : "border border-border hover:bg-muted"
            }`}
          >
            {y}
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <CalendarDays className="size-4 text-muted-foreground" />
      <select
        value={year ?? ""}
        onChange={(e) => onChange(e.target.value ? Number(e.target.value) : null)}
        className="h-8 rounded-lg border border-border bg-background px-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-ring"
      >
        <option value="">Todos os anos</option>
        {availableYears.map((y) => (
          <option key={y} value={y}>
            {y}
          </option>
        ))}
      </select>
    </div>
  );
}
