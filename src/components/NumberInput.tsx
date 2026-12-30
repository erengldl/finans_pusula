import type { ChangeEvent, ComponentProps } from "react";

/** "1.250,5" biçimindeki Türkçe sayıyı okur, boşsa undefined döner. */
export function parseTurkishNumber(text: string) {
  return text === "" ? undefined : Number(text.replaceAll(".", "").replace(",", "."));
}

/** Yazılanı Türkçe sayı biçimine sokar. Ondalıklı alanlarda klavyenin noktası virgül sayılır. */
export function formatNumberInput(text: string, decimals = 0) {
  if (decimals === 0) {
    const digits = text.replace(/\D/g, "").replace(/^0+(?=\d)/, "");

    return digits.replace(/\B(?=(\d{3})+$)/g, ".");
  }

  const [whole, ...rest] = text.replaceAll(".", ",").replace(/[^\d,]/g, "").split(",");
  const fraction = rest.length > 0 ? `,${rest.join("").slice(0, decimals)}` : "";

  return `${whole.replace(/^0+(?=\d)/, "") || (fraction && "0")}${fraction}`;
}

type NumberInputProps = Omit<ComponentProps<"input">, "value" | "onChange" | "type"> & {
  value: string;
  onValueChange: (value: string) => void;
  decimals?: number;
};

export function NumberInput({
  value,
  onValueChange,
  decimals = 0,
  maxLength = 13,
  ...props
}: NumberInputProps) {
  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const fromEnd = input.value.length - (input.selectionEnd ?? input.value.length);
    const next = formatNumberInput(input.value, decimals);

    onValueChange(next);
    // Binlik noktaları eklenince imleç yazılan rakamın yanında kalsın.
    requestAnimationFrame(() => {
      const caret = Math.max(0, next.length - fromEnd);
      input.setSelectionRange(caret, caret);
    });
  }

  return (
    <input
      type="text"
      inputMode={decimals > 0 ? "decimal" : "numeric"}
      autoComplete="off"
      maxLength={maxLength}
      value={value}
      onChange={handleChange}
      {...props}
    />
  );
}
