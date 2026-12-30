type SelectInputProps = {
  id: string;
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  options: Array<[value: string, label: string]>;
};

export function SelectInput({ id, label, value, onValueChange, options }: SelectInputProps) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-medium">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(event) => onValueChange(event.target.value)}
        className="h-12 w-full rounded-md border-2 border-input bg-card px-3 text-card-foreground"
      >
        {options.map(([optionValue, optionLabel]) => (
          <option key={optionValue} value={optionValue}>
            {optionLabel}
          </option>
        ))}
      </select>
    </div>
  );
}
