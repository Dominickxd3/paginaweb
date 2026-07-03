import { useEffect, useRef, useState } from 'react';
import homeMock from '../data/homeMock';

const { marcas } = homeMock;

export default function BrandsSection() {
  const scrollRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  function updateScrollState() {
    const element = scrollRef.current;
    if (!element) return;
    setCanScrollLeft(element.scrollLeft > 0);
    setCanScrollRight(element.scrollLeft < element.scrollWidth - element.clientWidth - 10);
  }

  function scroll(direction) {
    const element = scrollRef.current;
    if (!element) return;
    const amount = 220;
    element.scrollBy({ left: direction === 'left' ? -amount : amount, behavior: 'smooth' });
    setTimeout(updateScrollState, 350);
  }

  useEffect(() => {
    const element = scrollRef.current;
    if (!element) return undefined;
    element.addEventListener('scroll', updateScrollState, { passive: true });
    updateScrollState();
    return () => element.removeEventListener('scroll', updateScrollState);
  }, []);

  return (
    <section className="bg-white py-8 sm:py-12">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-[#114da4] font-black text-[34px] sm:text-[42px] uppercase mb-8 sm:mb-10">
          Marcas Aliadas
        </h2>

        <div className="relative flex items-center gap-2 sm:gap-4">
          <button
            onClick={() => scroll('left')}
            className={`shrink-0 text-[#2b58af] transition-opacity ${canScrollLeft ? 'opacity-100' : 'opacity-40'}`}
            aria-label="Anterior"
            type="button"
          >
            <svg className="w-7 h-7" fill="currentColor" viewBox="0 0 20 20">
              <path d="M12.7 15.7a1 1 0 0 1-1.4 0l-5-5a1 1 0 0 1 0-1.4l5-5a1 1 0 1 1 1.4 1.4L8.41 10l4.3 4.3a1 1 0 0 1 0 1.4Z" />
            </svg>
          </button>

          <div
            ref={scrollRef}
            className="flex-1 flex gap-6 sm:gap-10 overflow-x-auto py-2 px-1 snap-x snap-mandatory"
            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          >
            {marcas.map((marca) => (
              <div
                key={marca.id}
                className="flex-shrink-0 w-[128px] sm:w-[170px] h-[62px] sm:h-[76px] flex items-center justify-center snap-start"
              >
                <img src={marca.logoUrl} alt={marca.nombre} className="w-full h-full object-contain" loading="lazy" />
              </div>
            ))}
          </div>

          <button
            onClick={() => scroll('right')}
            className={`shrink-0 text-[#2b58af] transition-opacity ${canScrollRight ? 'opacity-100' : 'opacity-40'}`}
            aria-label="Siguiente"
            type="button"
          >
            <svg className="w-7 h-7" fill="currentColor" viewBox="0 0 20 20">
              <path d="M7.3 4.3a1 1 0 0 1 1.4 0l5 5a1 1 0 0 1 0 1.4l-5 5a1 1 0 0 1-1.4-1.4l4.29-4.3-4.3-4.3a1 1 0 0 1 0-1.4Z" />
            </svg>
          </button>
        </div>
      </div>
    </section>
  );
}
