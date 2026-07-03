import homeMock from '../data/homeMock';

const { trayectoria } = homeMock;

export default function ImportBanner() {
  return (
    <section className="bg-white px-2 pt-2 sm:px-3 sm:pt-3">
      <img
        src={trayectoria.imagenUrl}
        alt="Abasteciendo proteina animal importada"
        className="w-full h-auto block"
      />
    </section>
  );
}
