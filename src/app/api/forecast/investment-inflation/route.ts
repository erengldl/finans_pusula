import { investmentInflationForecastRequestSchema } from "@/lib/forecast-contracts";
import { toGrowthInput } from "@/lib/form-utils";
import {
  buildRegularInflationForecast,
  buildTargetInflationForecast,
} from "@/lib/scenario-engine";

export async function POST(request: Request) {
  const payload = await request.json().catch(() => null);
  const parsed = investmentInflationForecastRequestSchema.safeParse(payload);

  if (!parsed.success) {
    return Response.json(
      {
        error: "Geçersiz enflasyon senaryosu isteği.",
        issues: parsed.error.issues,
      },
      { status: 400 },
    );
  }

  if (parsed.data.mode === "regular") {
    const { kind, values } = parsed.data;

    return Response.json(
      buildRegularInflationForecast(kind, {
        ...toGrowthInput(values),
        inflation: { enabled: true, annualRate: values.inflationRate },
      }),
    );
  }

  const { kind, values } = parsed.data;

  return Response.json(
    buildTargetInflationForecast(kind, {
      ...toGrowthInput(values),
      inflation: { enabled: true, annualRate: values.inflationRate },
    }),
  );
}
