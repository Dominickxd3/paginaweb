import { useEffect, useState } from 'react';
import homeMock from '../data/homeMock';

const logos = homeMock.marcas.map((m) => ({
  nombre: m.nombre,
  logo: m.logoUrl,
}));

export default function BrandsSection() {
  const [index, setIndex] = useState(0);

  const next = () => {
    setIndex((prev) => (prev + 1) % logos.length);
  };

  const prev = () => {
    setIndex((prev) => (prev - 1 + logos.length) % logos.length);
  };

  useEffect(() => {
    const interval = setInterval(next, 3000);
    return () => clearInterval(interval);
  }, []);

  const visible = [...logos.slice(index), ...logos.slice(0, index)];

  return (
    <section className="w-full bg-white py-16">
      <div className="max-w-7xl mx-auto px-8">
        <h2 className="text-blue-800 text-[clamp(36px,4vw,60px)] font-black uppercase tracking-wide mb-12">
          MARCAS ALIADAS
        </h2>

        <div className="relative">
          <button
            type="button"
            onClick={prev}
            aria-label="Marca anterior"
            className="absolute left-0 top-1/2 -translate-y-1/2 z-10 text-blue-800 text-5xl font-bold hover:scale-110 transition leading-none"
          >
            ‹
          </button>

          <div className="overflow-hidden px-14">
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-8 items-center">
              {visible.slice(0, 5).map((m, i) => (
                <div
                  key={`${m.nombre}-${i}`}
                  className="h-28 flex items-center justify-center bg-white rounded-xl hover:shadow-md transition px-6"
                >
                  <img
                    src={m.logo}
                    alt={m.nombre}
                    className="max-h-16 max-w-full object-contain"
                  />
                </div>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={next}
            aria-label="Marca siguiente"
            className="absolute right-0 top-1/2 -translate-y-1/2 z-10 text-blue-800 text-5xl font-bold hover:scale-110 transition leading-none"
          >
            ›
          </button>
        </div>
      </div>
    </section>
  );
}
