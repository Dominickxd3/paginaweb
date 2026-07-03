import homeMock from '../data/homeMock';

const { categorias } = homeMock;

export default function ProductsSection() {
  return (
    <section id="productos" className="bg-white py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-[#1B3A6B] font-black text-4xl sm:text-5xl uppercase">
            Nuestro{' '}
            <span className="text-yellow-400">Productos</span>
          </h2>
          <p className="text-gray-500 text-lg mt-4">
            Cortes premium importados para los paladares más exigentes
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {categorias.map((cat) => (
            <div
              key={cat.id}
              className="group relative overflow-hidden rounded-2xl shadow-lg cursor-pointer transition-all duration-300 hover:shadow-2xl hover:-translate-y-1"
            >
              <div className="aspect-[3/4]">
                <img
                  src={cat.imagenUrl}
                  alt={cat.nombre}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                  loading="lazy"
                />
              </div>
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-5">
                <h3 className="text-white font-bold text-lg uppercase tracking-wider">
                  {cat.nombre}
                </h3>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
