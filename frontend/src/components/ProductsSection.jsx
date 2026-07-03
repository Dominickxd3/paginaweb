import homeMock from '../data/homeMock';

const { categorias } = homeMock;

export default function ProductsSection() {
  return (
    <section id="productos" className="bg-white py-8 sm:py-12">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-[#114da4] font-black text-[34px] sm:text-[42px] uppercase mb-8 sm:mb-10">
          Nuestro Productos
        </h2>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
          {categorias.map((cat) => (
            <div key={cat.id} className="overflow-hidden bg-white">
              <img src={cat.imagenUrl} alt={cat.nombre} className="w-full h-auto block" loading="lazy" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
