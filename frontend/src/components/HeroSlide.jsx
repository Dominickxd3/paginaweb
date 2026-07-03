import { useState } from 'react';
import homeMock from '../data/homeMock';

const { heroSlides } = homeMock;

export default function HeroSlide() {
  const [current, setCurrent] = useState(0);
  const slide = heroSlides[current];

  function prev() {
    setCurrent((c) => (c === 0 ? heroSlides.length - 1 : c - 1));
  }

  function next() {
    setCurrent((c) => (c === heroSlides.length - 1 ? 0 : c + 1));
  }

  return (
    <section className="relative h-[75vh] min-h-[500px] overflow-hidden bg-[#0D1F3C]">
      {heroSlides.map((s, i) => (
        <div
          key={s.id}
          className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
            i === current ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        >
          <img
            src={s.imagenUrl}
            alt={s.titulo}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-black/50" />
        </div>
      ))}

      <div className="absolute inset-0 flex items-center">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
          <div className="max-w-2xl">
            <h2 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-black uppercase text-white leading-tight">
              {slide.titulo}
              <br />
              <span className="text-yellow-400">{slide.subtitulo}</span>
            </h2>
            <p className="text-white/80 text-lg mt-6 max-w-xl">
              {slide.descripcion}
            </p>
            <a
              href="https://wa.me/51970630528"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block mt-8 bg-yellow-400 hover:bg-yellow-500 text-[#1B3A6B] font-black text-lg px-10 py-4 rounded-full transition-all transform hover:scale-105 uppercase tracking-wider"
            >
              REALIZA TU PEDIDO
            </a>
          </div>
        </div>
      </div>

      <button
        onClick={prev}
        className="absolute left-4 top-1/2 -translate-y-1/2 w-12 h-12 bg-white/20 hover:bg-white/40 backdrop-blur-sm rounded-full flex items-center justify-center text-white transition-all"
        aria-label="Anterior"
      >
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
      </button>
      <button
        onClick={next}
        className="absolute right-4 top-1/2 -translate-y-1/2 w-12 h-12 bg-white/20 hover:bg-white/40 backdrop-blur-sm rounded-full flex items-center justify-center text-white transition-all"
        aria-label="Siguiente"
      >
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        </svg>
      </button>

      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-2">
        {heroSlides.map((_, i) => (
          <button
            key={i}
            onClick={() => setCurrent(i)}
            className={`w-3 h-3 rounded-full transition-all ${
              i === current ? 'bg-yellow-400 w-8' : 'bg-white/50'
            }`}
            aria-label={`Ir al slide ${i + 1}`}
          />
        ))}
      </div>
    </section>
  );
}
