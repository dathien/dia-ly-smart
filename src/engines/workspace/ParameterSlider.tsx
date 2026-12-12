import React, { useEffect, useState } from 'react';

interface ParameterSliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  displayValue?: string;
  accentColor?: 'ocean' | 'teal';
  allowDirectInput?: boolean;
  theme?: 'light' | 'dark';
  minLabel?: string;
  maxLabel?: string;
  onChange: (next: number) => void;
}

/**
 * Precision ParameterSlider
 * Displays label, stable tabular-nums value, unit, range slider, min/max bounds,
 * and optional direct numeric input for exact classroom demonstrations without layout shift.
 */
export const ParameterSlider: React.FC<ParameterSliderProps> = ({
  label,
  value,
  min,
  max,
  step = 1,
  unit = '',
  displayValue,
  accentColor = 'ocean',
  allowDirectInput = true,
  theme = 'light',
  minLabel,
  maxLabel,
  onChange,
}) => {
  const [draft, setDraft] = useState<string>(String(value));
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    if (!editing) {
      setDraft(String(value));
    }
  }, [value, editing]);

  const commitDraft = () => {
    setEditing(false);
    const parsed = Number(draft.replace(',', '.'));
    if (Number.isFinite(parsed)) {
      const clamped = Math.max(min, Math.min(max, parsed));
      const decimals = step < 1 ? String(step).split('.')[1]?.length ?? 1 : 0;
      const rounded = Number(clamped.toFixed(decimals));
      onChange(rounded);
      setDraft(String(rounded));
    } else {
      setDraft(String(value));
    }
  };

  const isDark = theme === 'dark';
  const accentClass = accentColor === 'teal' ? 'accent-[#087F73]' : 'accent-[#0284C7]';
  const formattedText = displayValue ?? `${value}${unit ? ` ${unit}` : ''}`;

  return (
    <div className="min-w-0 space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span
          className={`min-w-0 flex-1 break-words text-[15px] font-semibold leading-snug ${
            isDark ? 'text-slate-100' : 'text-[#172B4D]'
          }`}
        >
          {label}
        </span>

        <div className="flex shrink-0 items-center gap-1.5">
          {allowDirectInput ? (
            <div className="flex items-center gap-1">
              <input
                type="number"
                inputMode="decimal"
                min={min}
                max={max}
                step={step}
                value={draft}
                aria-label={`Nhập trực tiếp ${label}`}
                onFocus={() => setEditing(true)}
                onChange={(e) => {
                  setDraft(e.target.value);
                  const n = Number(e.target.value);
                  if (e.target.value !== '' && Number.isFinite(n) && n >= min && n <= max) {
                    onChange(n);
                  }
                }}
                onBlur={commitDraft}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    commitDraft();
                    (e.target as HTMLInputElement).blur();
                  }
                }}
                className={`h-8 w-[74px] rounded-lg border px-2 text-right font-mono text-[15px] font-bold tabular-nums focus:outline-none ${
                  isDark
                    ? 'border-slate-600 bg-slate-800 text-sky-200 focus:border-sky-400'
                    : 'border-[#CBD5E1] bg-white text-[#0B3954] focus:border-[#0284C7]'
                }`}
              />
              {displayValue ? (
                <span
                  className={`min-w-[54px] text-right font-mono text-[15px] font-semibold tabular-nums ${
                    isDark ? 'text-teal-300' : 'text-[#087F73]'
                  }`}
                >
                  {displayValue}
                </span>
              ) : unit ? (
                <span
                  className={`min-w-[28px] font-mono text-[15px] font-semibold ${
                    isDark ? 'text-slate-300' : 'text-[#50607A]'
                  }`}
                >
                  {unit}
                </span>
              ) : null}
            </div>
          ) : (
            <span
              className={`min-w-[78px] text-right font-mono text-[15px] font-bold tabular-nums ${
                isDark ? 'text-sky-200' : 'text-[#0B3954]'
              }`}
            >
              {formattedText}
            </span>
          )}
        </div>
      </div>

      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-label={label}
        onChange={(e) => onChange(Number(e.target.value))}
        className={`h-2 w-full cursor-pointer rounded-lg ${accentClass}`}
      />

      <div
        className={`flex justify-between font-mono text-[13px] tabular-nums ${
          isDark ? 'text-slate-400' : 'text-[#64748B]'
        }`}
      >
        <span>{minLabel ?? `${min}${unit ? ` ${unit}` : ''}`}</span>
        <span>{maxLabel ?? `${max}${unit ? ` ${unit}` : ''}`}</span>
      </div>
    </div>
  );
};
