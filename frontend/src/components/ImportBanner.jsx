export default function ImportBanner() {
  return (
    <section className="relative w-full overflow-hidden bg-blue-900">
      <img
        src="/pdf-assets/A2.png"
        alt="Abasteciendo proteína animal importada a todo el Perú"
        className="w-full h-auto block"
      />

      <div className="absolute inset-0 z-10 flex items-center">
        <div className="w-full px-[4vw] flex items-center">
          <div className="flex items-center gap-[3vw]">
            <div className="text-yellow-300 font-black leading-none drop-shadow-lg">
              <div className="text-[clamp(50px,8vw,150px)]">+19</div>
              <div className="text-[clamp(22px,3vw,52px)] -mt-2">AÑOS</div>
            </div>

            <div className="font-black uppercase leading-[1.05] tracking-wide drop-shadow-lg">
              <div className="text-white text-[clamp(28px,4vw,58px)]">
                ABASTECIENDO
              </div>
              <div className="text-yellow-300 text-[clamp(24px,3.5vw,50px)]">
                PROTEÍNA ANIMAL
              </div>
              <div className="text-white text-[clamp(24px,3.4vw,48px)]">
                IMPORTADA
              </div>
              <div className="text-white text-[clamp(26px,3.7vw,52px)]">
                A TODO EL PERÚ
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
