import homeMock from '../data/homeMock';

const { banner } = homeMock;

export default function DistributionBanner() {
  return (
    <section className="bg-[#13238b] py-6 sm:py-8">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <h2 className="text-white font-black text-[28px] sm:text-[38px] lg:text-[54px] uppercase leading-tight">
          {banner.titulo}
          <br />
          {banner.descripcion}
        </h2>
      </div>
    </section>
  );
}
