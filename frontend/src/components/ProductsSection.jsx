import homeMock from '../data/homeMock';

const { categorias } = homeMock;

const splitNombre = (nombre) => {
  const map = {
    'Cortes Argentinos': ['CORTES', 'ARGENTINOS'],
    'Costillas Americanas': ['COSTILLAS', 'AMERICANAS'],
    'Productos Procesados': ['PRODUCTOS', 'PROCESADOS'],
    'Ver mas productos': ['VER MÁS', 'PRODUCTOS'],
  };
  return map[nombre] || [nombre.toUpperCase(), ''];
};

export default function ProductsSection() {
  return (
    <section id="productos" className="w-full bg-white py-16 scroll-mt-24">
      <div className="max-w-7xl mx-auto px-8">
        <h2 className="text-blue-800 text-[clamp(36px,4vw,60px)] font-black uppercase tracking-wide mb-12">
          NUESTROS PRODUCTOS
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {categorias.map((cat, index) => {
            const [linea1, linea2] = splitNombre(cat.nombre);
            return (
              <article
                key={cat.id}
                className="relative h-[430px] overflow-hidden bg-gray-100 shadow-md group"
              >
                <img
                  src={cat.imagenUrl}
                  alt={cat.nombre}
                  className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
                  loading="lazy"
                />

                <div className="absolute left-6 right-6 top-1/2 -translate-y-1/2 bg-black/60 px-5 py-4 text-center">
                  <h3 className="text-white text-[clamp(24px,2vw,34px)] font-black uppercase leading-[0.95] tracking-wide">
                    {linea1}
                    <br />
                    <span className="text-yellow-300">{linea2}</span>
                  </h3>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
