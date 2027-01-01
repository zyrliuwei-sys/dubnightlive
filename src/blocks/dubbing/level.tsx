/** A volume slider, 0 to 150%. */
export function Level({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="grid grid-cols-[6.5rem_1fr_3rem] items-center gap-3 text-base font-bold">
      {label}
      <input
        type="range"
        min={0}
        max={1.5}
        step={0.05}
        value={value}
        className="accent-primary h-11 min-w-0"
        onChange={(e) => onChange(Number(e.target.value))}
      />
      <span className="text-muted-foreground text-right tabular-nums">
        {Math.round(value * 100)}%
      </span>
    </label>
  );
}
