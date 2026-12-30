import type { ChangeEvent, ComponentProps } from "react";

/** "1.250,5" biçimindeki Türkçe sayıyı okur, boşsa undefined döner. */
export function parseTurkishNumber(text: string) {
  return text === "" ? undefined : Number(text.replaceAll(".", "").replace(",", "."));
}

/**
 * Yazılanı Türkçe sayı biçimine sokar. Tutarda nokta binlik ayırır, virgülden sonrası kuruştur.
 * `decimals` verilen alanlarda klavyenin noktası virgül sayılır.
 */
export function formatNumberInput(text: string, decimals = 0) {
  const isAmount = decimals === 0;
  const [whole, ...rest] = (isAmount ? text : text.replaceAll(".", ","))
    .replace(/[^\d,]/g, "")
    .split(",");
  const digits = whole.replace(/^0+(?=\d)/, "");
  const fraction = rest.length > 0 ? `,${rest.join("").slice(0, decimals || 2)}` : "";

  return `${(isAmount ? digits.replace(/\B(?=(\d{3})+$)/g, ".") : digits) || (fraction && "0")}${fraction}`;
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
