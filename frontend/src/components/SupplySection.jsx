import homeMock from '../data/homeMock';

const { abastecemos } = homeMock;

const icons = ['🏪', '🏬', '🚚', '🏨'];

export default function SupplySection() {
  return (
    <section className="bg-gray-50 py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-14">
          <h2 className="text-[#1B3A6B] font-black text-4xl sm:text-5xl uppercase">
            <span className="text-yellow-400">Abastecemos</span> a
          </h2>
          <p className="text-gray-500 text-lg mt-4">
            Distribuimos proteína animal a los principales canales del país
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 md:gap-12">
          {abastecemos.map((item, i) => (
            <div key={item.id} className="text-center group">
              <div className="w-36 h-36 sm:w-44 sm:h-44 mx-auto rounded-full bg-gradient-to-br from-[#1B3A6B] to-[#0056A8] flex items-center justify-center shadow-xl transition-transform duration-300 group-hover:scale-105 group-hover:shadow-2xl">
                <span className="text-5xl sm:text-6xl">{icons[i]}</span>
              </div>
              <h3 className="text-[#1B3A6B] font-bold text-xl sm:text-2xl mt-6 uppercase tracking-wider">
                {item.titulo}
              </h3>
              <p className="text-gray-500 text-sm mt-2">
                {i === 0 && 'Cortes premium para tu menú'}
                {i === 1 && 'Productos frescos diariamente'}
                {i === 2 && 'Distribución mayorista'}
                {i === 3 && 'Abastecimiento corporativo'}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
