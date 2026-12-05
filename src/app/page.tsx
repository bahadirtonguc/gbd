import Image from "next/image";
import Link from "next/link";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col">
      <section className="relative overflow-hidden bg-gradient-to-br from-gbd-navy to-gbd-navy-dark text-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-10 px-6 py-20 md:flex-row">
          <div className="flex-1 space-y-6">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-gbd-gold">Yalnızca üyeler</p>
            <h1 className="text-4xl font-light uppercase leading-tight md:text-5xl">
              GBD <span className="font-extrabold">Üye Portalı</span>
            </h1>
            <p className="max-w-xl text-lg text-white/80">
              Meslektaşlarınızı şehir, şirket ve faaliyet alanına göre bulun, kendi profilinizi güncel tutun.
            </p>
            <Link
              href="/login"
              className="inline-block rounded-md bg-white px-6 py-3 font-semibold uppercase tracking-wide text-gbd-navy hover:bg-gbd-mist"
            >
              Giriş yap
            </Link>
          </div>
          <Image src="/gbd-logo.webp" alt="GBD logo" width={260} height={274} priority className="drop-shadow-2xl" />
        </div>
      </section>
      <section className="mx-auto grid w-full max-w-6xl gap-6 px-6 py-14 md:grid-cols-3">
        {[
          ["Üye rehberi", "Üyeleri isim, şehir, şirket ve faaliyet alanına göre arayın."],
          ["Şirketler", "Şirket sayfaları ve orada çalışan üyeler."],
          ["CV bankası", "Kısa özgeçmişler ve CV'ler, yalnızca üyelere açık."],
        ].map(([title, text]) => (
          <div key={title} className="rounded-xl border border-gbd-line p-6">
            <h2 className="text-lg font-bold uppercase tracking-wide text-gbd-navy">{title}</h2>
            <p className="mt-2 text-gbd-grey">{text}</p>
          </div>
        ))}
      </section>
    </main>
  );
}
