import homeMock from '../data/homeMock';

const { trayectoria } = homeMock;

export default function ImportBanner() {
  return (
    <section className="relative bg-[#0D1F3C] py-20 overflow-hidden">
      <div className="absolute inset-0 opacity-10">
        <div className="absolute top-10 left-10 w-72 h-72 border-2 border-yellow-400/30 rounded-full" />
        <div className="absolute bottom-10 right-10 w-96 h-96 border-2 border-yellow-400/20 rounded-full" />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          <div>
            <div className="inline-block bg-yellow-400 text-[#0D1F3C] font-black text-6xl sm:text-7xl md:text-8xl px-6 py-2 rounded-2xl mb-6">
              +{trayectoria.anios}
            </div>
            <h2 className="text-white font-black text-3xl sm:text-4xl md:text-5xl uppercase leading-tight mt-4">
              {trayectoria.titulo}
              <br />
              <span className="text-yellow-400">{trayectoria.descripcion}</span>
            </h2>
            <p className="text-white/70 text-lg mt-6 leading-relaxed">
              Desde el año 2005, nos dedicamos a la importación y distribución de proteína animal de primera calidad. 
              Hemos construido relaciones sólidas con proveedores internacionales y clientes en todo el Perú, 
              garantizando frescura, trazabilidad y el mejor precio del mercado.
            </p>
            <a
              href="#nosotros"
              className="inline-block mt-8 bg-yellow-400 hover:bg-yellow-500 text-[#0D1F3C] font-bold px-8 py-3 rounded-full transition-all uppercase tracking-wider"
            >
              CONÓCE MÁS
            </a>
          </div>

          <div className="hidden md:flex justify-center">
            <div className="relative w-full max-w-md">
              <svg viewBox="0 0 400 500" className="w-full h-auto" fill="none">
                <path d="M200 50 L320 150 L280 400 L120 400 L80 150 Z" fill="#1B3A6B" stroke="#F5C518" strokeWidth="2" opacity="0.8" />
                <circle cx="200" cy="180" r="60" fill="#F5C518" opacity="0.3" />
                <text x="200" y="190" textAnchor="middle" fill="#F5C518" fontSize="14" fontWeight="bold">AMÉRICA</text>
                <text x="200" y="210" textAnchor="middle" fill="white" fontSize="10">Importación directa</text>
                <circle cx="140" cy="350" r="8" fill="#F5C518" />
                <text x="140" y="375" textAnchor="middle" fill="white" fontSize="10">Perú</text>
                <line x1="140" y1="350" x2="200" y2="180" stroke="#F5C518" strokeWidth="1" strokeDasharray="4" />
                <circle cx="300" cy="200" r="6" fill="#F5C518" />
                <text x="300" y="220" textAnchor="middle" fill="white" fontSize="8">USA</text>
                <circle cx="250" cy="300" r="6" fill="#F5C518" />
                <text x="250" y="320" textAnchor="middle" fill="white" fontSize="8">Brasil</text>
                <circle cx="310" cy="280" r="6" fill="#F5C518" />
                <text x="310" y="300" textAnchor="middle" fill="white" fontSize="8">Argentina</text>
              </svg>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
