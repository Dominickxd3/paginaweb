export default function AboutSection() {
  return (
    <section
      id="nosotros"
      className="relative w-full bg-[#001b78] overflow-hidden scroll-mt-24"
    >
      <div className="relative min-h-[560px] flex items-center">
        <div className="absolute inset-y-0 right-0 w-[58%] hidden lg:block">
          <img
            src="/pdf-assets/A3.png"
            alt="Equipo Grupo Pecuario en almacén"
            className="w-full h-full object-cover object-center"
          />

          <div className="absolute inset-0 bg-gradient-to-r from-[#001b78] via-[#001b78]/35 to-transparent" />
        </div>

        <div className="relative z-10 w-full px-8 sm:px-12 lg:px-16 xl:px-20 py-20">
          <div className="max-w-[720px]">
            <h2 className="text-yellow-300 text-[clamp(44px,4.2vw,70px)] font-black uppercase tracking-wide mb-8">
              NOSOTROS
            </h2>

            <p className="text-white text-[clamp(20px,1.75vw,32px)] leading-[1.35] font-normal">
              GRUPO PECUARIO nació con el propósito de abastecer al mercado
              peruano con productos cárnicos de calidad y una eficiente cadena
              de frío. Con el paso de los años, ha consolidado su presencia en
              el sector alimentario, convirtiéndose en un aliado estratégico
              para mayoristas, distribuidores y negocios de comida, manteniendo
              su compromiso con la calidad y el crecimiento continuo.
            </p>
          </div>
        </div>
      </div>

      <div className="relative block lg:hidden h-[360px]">
        <img
          src="/pdf-assets/A3.png"
          alt="Equipo Grupo Pecuario en almacén"
          className="w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-[#001b78]/20" />
      </div>
    </section>
  );
}
