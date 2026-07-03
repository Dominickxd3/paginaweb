import homeMock from '../data/homeMock';

const { banner } = homeMock;

export default function DistributionBanner() {
  return (
    <section className="relative bg-gradient-to-r from-[#0D1F3C] to-[#1B3A6B] py-16 md:py-20 overflow-hidden">
      <div className="absolute inset-0">
        <div className="absolute top-0 right-0 w-1/2 h-full bg-[#0056A8]/20" />
        <div className="absolute -top-20 -right-20 w-64 h-64 rounded-full border-[20px] border-yellow-400/10" />
        <div className="absolute -bottom-10 -left-10 w-48 h-48 rounded-full border-[20px] border-yellow-400/10" />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="text-center max-w-4xl mx-auto">
          <h2 className="text-white font-black text-3xl sm:text-4xl md:text-5xl lg:text-6xl uppercase leading-tight">
            {banner.titulo}
          </h2>
          <p className="text-yellow-400 font-bold text-xl sm:text-2xl md:text-3xl mt-4 uppercase tracking-wider">
            {banner.descripcion}
          </p>
          <div className="flex items-center justify-center gap-2 mt-6 text-white/60 text-sm">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
            </svg>
            <span>Distribución a nivel nacional</span>
            <span className="mx-2">•</span>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>Entrega en 24 horas</span>
            <span className="mx-2">•</span>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>
            <span>Cadena de frío garantizada</span>
          </div>
          <a
            href="https://wa.me/51970630528"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block mt-8 bg-yellow-400 hover:bg-yellow-500 text-[#0D1F3C] font-black text-lg px-10 py-4 rounded-full transition-all transform hover:scale-105 uppercase tracking-wider shadow-2xl"
          >
            REALIZA TU PEDIDO
          </a>
        </div>
      </div>
    </section>
  );
}
