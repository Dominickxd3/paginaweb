import homeMock from '../data/homeMock';

const { abastecemos } = homeMock;

export default function SupplySection() {
  return (
    <section className="bg-white py-10 sm:py-14">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-[#114da4] font-black text-[34px] sm:text-[42px] uppercase mb-8 sm:mb-10">
          Abastecemos
        </h2>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-10">
          {abastecemos.map((item) => (
            <div key={item.id} className="text-center">
              <img
                src={item.iconoUrl}
                alt={item.titulo}
                className="w-full max-w-[180px] sm:max-w-[210px] mx-auto h-auto"
                loading="lazy"
              />
              <h3 className="text-[#114da4] font-black text-lg sm:text-2xl mt-4 uppercase">
                {item.titulo}
              </h3>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
