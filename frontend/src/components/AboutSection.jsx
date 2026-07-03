import homeMock from '../data/homeMock';

const { nosotros } = homeMock;
const data = nosotros[0];

export default function AboutSection() {
  return (
    <section id="nosotros" className="bg-white px-2 sm:px-3">
      <img
        src={data.imagenUrl}
        alt="Nosotros Grupo Pecuario"
        className="w-full h-auto block"
        loading="lazy"
      />
    </section>
  );
}
