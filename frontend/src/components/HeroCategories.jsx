import homeMock from '../data/homeMock';

const { hero } = homeMock;

export default function HeroCategories() {
  return (
    <section id="hero" className="relative pt-20 bg-gradient-to-b from-[#0D1F3C] to-[#1B3A6B] min-h-screen flex items-center">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full py-12">
        <div className="text-center mb-10">
          <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-black uppercase text-white leading-tight">
            LA MEJOR{' '}
            <span className="text-yellow-400">PROTEÍNA ANIMAL</span>
            <br />
            PARA TU NEGOCIO
          </h1>
          <p className="text-white/80 text-lg mt-4 max-w-2xl mx-auto">
            Importación directa de cortes premium de res, cerdo, aves y menudencias
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
          {hero.map((item) => (
            <div
              key={item.id}
              className="group relative overflow-hidden rounded-2xl shadow-2xl cursor-pointer transition-transform duration-300 hover:scale-105"
            >
              <div className="aspect-[3/5]">
                <img
                  src={item.imagenUrl}
                  alt={item.titulo}
                  className="w-full h-full object-cover"
                  loading="lazy"
                />
              </div>
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-4 pb-6">
                <h3 className="text-white font-bold text-sm sm:text-base md:text-lg uppercase tracking-wider">
                  {item.titulo}
                </h3>
              </div>
            </div>
          ))}
        </div>

        <div className="flex justify-center mt-10">
          <a
            href="https://wa.me/51970630528"
            target="_blank"
            rel="noopener noreferrer"
            className="bg-yellow-400 hover:bg-yellow-500 text-[#1B3A6B] font-black text-lg px-10 py-4 rounded-full transition-all transform hover:scale-105 shadow-2xl uppercase tracking-wider"
          >
            REALIZA TU PEDIDO
          </a>
        </div>
      </div>
    </section>
  );
}
