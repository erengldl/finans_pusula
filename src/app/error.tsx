"use client";

export default function ErrorPage({ retry }: { error: Error; retry: () => void }) {
  return (
    <div className="wrap pt-14 pb-10">
      <h1 className="text-[clamp(2rem,5.2vw,3.75rem)] leading-[1.08] font-bold">
        Sayfa açılırken bir hata oluştu
      </h1>
      <button
        type="button"
        onClick={() => retry()}
        className="mt-6 min-h-12 cursor-pointer rounded-md bg-primary px-6 font-semibold text-primary-foreground"
      >
        Yeniden dene
      </button>
    </div>
  );
}
