import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="wrap mt-16 flex flex-wrap justify-between gap-x-10 gap-y-2 border-t border-border py-6 text-base text-muted-foreground">
      <p>Hesaplar tahmindir, yatırım veya kredi tavsiyesi değildir.</p>
      <p>
        <Link href="/yontem" className="underline underline-offset-4 hover:text-foreground">
          Veri ve yöntem
        </Link>
      </p>
    </footer>
  );
}
