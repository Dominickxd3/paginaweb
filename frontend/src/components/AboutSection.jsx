import homeMock from '../data/homeMock';

const { nosotros } = homeMock;
const data = nosotros[0];

export default function AboutSection() {
  return (
    <section id="nosotros" className="bg-[#1B3A6B] py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          <div>
            <h2 className="text-yellow-400 font-black text-4xl sm:text-5xl uppercase mb-6">
              {data.titulo}
            </h2>
            <div className="space-y-4 text-white/90 text-base sm:text-lg leading-relaxed">
              {data.descripcion.split('\n\n').map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
            <a
              href="#contactos"
              className="inline-block mt-8 bg-yellow-400 hover:bg-yellow-500 text-[#1B3A6B] font-bold px-8 py-3 rounded-full transition-all uppercase tracking-wider"
            >
              CONTÁCTANOS
            </a>
          </div>

          <div className="relative">
            <div className="rounded-2xl overflow-hidden shadow-2xl">
              <img
                src={data.imagenUrl}
                alt="Equipo Grupo Pecuario"
                className="w-full h-full object-cover"
                loading="lazy"
              />
            </div>
            <div className="absolute -bottom-4 -left-4 bg-yellow-400 text-[#1B3A6B] font-black text-lg px-6 py-3 rounded-xl shadow-lg">
              +19 años de experiencia
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
