import { ImageResponse } from "next/og";

import { formatCurrency } from "@/lib/formatters";
import {
  cpiPeriods,
  cpiValues,
  formatPeriod,
  getPurchasingPower,
  getYearSuffix,
} from "@/lib/purchasing-power";

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";

const last = cpiValues.length - 1;
const start = last - 120;
const CURVE_HEIGHT = 300;
const points = cpiValues.map(
  (value, index) =>
    `L${((index / last) * size.width).toFixed(1)} ${(CURVE_HEIGHT * (1 - value / cpiValues[last])).toFixed(1)}`,
);

export default function OpenGraphImage() {
  const period = cpiPeriods[start];
  const x = (start / last) * size.width;
  const y = CURVE_HEIGHT * (1 - cpiValues[start] / cpiValues[last]);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          padding: "52px 64px",
          background: "#dfece6",
          color: "#0d2f28",
        }}
      >
        <svg
          width={size.width}
          height={CURVE_HEIGHT}
          viewBox={`0 0 ${size.width} ${CURVE_HEIGHT}`}
          style={{ position: "absolute", left: 0, bottom: 0 }}
        >
          <path d={`M0 ${CURVE_HEIGHT}${points.join("")}V${CURVE_HEIGHT}Z`} fill="#0d3f35" />
          <circle cx={x} cy={y - 4} r="15" fill="#0d3f35" stroke="#ffd42e" strokeWidth="7" />
        </svg>
        <div style={{ fontSize: 30 }}>Enflasyon Karnesi</div>
        <div style={{ marginTop: 34, fontSize: 38 }}>
          {`${formatPeriod(period)}${getYearSuffix(Number(period.slice(0, 4)))} kenara konan 10.000 TL,`}
        </div>
        <div style={{ fontSize: 38 }}>bugün o günün parasıyla</div>
        <div style={{ fontSize: 170, lineHeight: 1.15, letterSpacing: -6 }}>
          {formatCurrency(getPurchasingPower(10_000, start).value)}
        </div>
      </div>
    ),
    size,
  );
}
