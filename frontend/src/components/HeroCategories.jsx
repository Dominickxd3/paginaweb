import homeMock from '../data/homeMock';

const { hero } = homeMock;

export default function HeroCategories() {
  return (
    <section id="hero" className="relative bg-white">
      <div className="grid grid-cols-2 lg:grid-cols-4 min-h-[430px] sm:min-h-[520px] lg:min-h-[620px]">
        {hero.map((item) => (
          <div key={item.id} className="relative overflow-hidden">
            <img src={item.imagenUrl} alt={item.highlight} className="absolute inset-0 h-full w-full object-cover" />
            <div className="absolute inset-0 bg-black/10" />
            <div className="absolute inset-x-0 top-0 bg-black/55 px-4 py-3 sm:px-5 sm:py-4">
              <span className="block text-white font-black text-xl sm:text-2xl lg:text-[26px] uppercase leading-[0.95]">
                {item.prefix && (
                  <>
                    {item.prefix}
                    <br />
                  </>
                )}
                {item.highlight}
              </span>
            </div>
          </div>
        ))}
      </div>

      <button
        className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 z-10 h-10 w-10 sm:h-12 sm:w-12 rounded-full bg-white shadow-md flex items-center justify-center"
        aria-label="Anterior"
        type="button"
      >
        <svg className="w-5 h-5 text-[#2c59b1]" fill="currentColor" viewBox="0 0 20 20">
          <path d="M12.7 15.7a1 1 0 0 1-1.4 0l-5-5a1 1 0 0 1 0-1.4l5-5a1 1 0 1 1 1.4 1.4L8.41 10l4.3 4.3a1 1 0 0 1 0 1.4Z" />
        </svg>
      </button>
      <button
        className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 z-10 h-10 w-10 sm:h-12 sm:w-12 rounded-full bg-white shadow-md flex items-center justify-center"
        aria-label="Siguiente"
        type="button"
      >
        <svg className="w-5 h-5 text-[#2c59b1]" fill="currentColor" viewBox="0 0 20 20">
          <path d="M7.3 4.3a1 1 0 0 1 1.4 0l5 5a1 1 0 0 1 0 1.4l-5 5a1 1 0 0 1-1.4-1.4l4.29-4.3-4.3-4.3a1 1 0 0 1 0-1.4Z" />
        </svg>
      </button>

      <div className="absolute bottom-4 sm:bottom-8 left-1/2 -translate-x-1/2 z-10">
        <a
          href="https://wa.me/51970630528"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-block bg-[#1d5ac8] hover:bg-[#194ba8] text-white font-black text-base sm:text-2xl px-6 sm:px-10 py-3 sm:py-4 rounded-full border-[3px] border-white transition-colors uppercase shadow-xl whitespace-nowrap"
        >
          REALIZA TU PEDIDO
        </a>
      </div>
    </section>
  );
}
