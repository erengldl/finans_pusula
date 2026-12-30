import Link from "next/link";

export default function NotFound() {
  return (
    <div className="wrap pt-14 pb-10">
      <h1 className="text-[clamp(2rem,5.2vw,3.75rem)] leading-[1.08] font-bold">
        Bu adreste bir sayfa yok
      </h1>
      <p className="mt-4 text-lg">
        Adres değişmiş olabilir.{" "}
        <Link href="/" className="font-medium underline underline-offset-4">
          Paranın değeri sayfasına dön
        </Link>
      </p>
    </div>
  );
}
