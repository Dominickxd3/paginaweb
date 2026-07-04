export default function HeroCategories() {
  const categorias = [
    { texto1: "CORTES", texto2: "DE", destacado: "AVES" },
    { texto1: "CORTES", texto2: "DE", destacado: "CERDO" },
    { texto1: "CORTES", texto2: "DE", destacado: "RES" },
    { texto1: "MENUDENCIAS", texto2: "", destacado: "" },
  ];

  return (
    <section className="relative w-full overflow-hidden bg-white">
      <img
        src="/pdf-assets/A1.png"
        alt="Productos Grupo Pecuario"
        className="w-full h-auto block"
      />

      <div className="absolute inset-0 grid grid-cols-4 z-10">
        {categorias.map((item, index) => (
          <div key={index} className="relative flex justify-center">
            <div className="absolute top-[7%] w-[72%] bg-black/65 px-5 py-4">
              {index < 3 ? (
                <h2 className="text-white text-[clamp(18px,2.2vw,38px)] font-black leading-[0.95] tracking-wide drop-shadow-md">
                  {item.texto1}
                  <br />
                  {item.texto2}{" "}
                  <span className="text-yellow-300">{item.destacado}</span>
                </h2>
              ) : (
                <h2 className="text-white text-[clamp(18px,2vw,34px)] font-black leading-none tracking-wide drop-shadow-md">
                  {item.texto1}
                </h2>
              )}
            </div>
          </div>
        ))}
      </div>

      <a
        href="https://wa.me/51970630528"
        target="_blank"
        rel="noreferrer"
        className="absolute left-1/2 bottom-[6%] -translate-x-1/2 z-30 bg-blue-700 text-white font-black text-[clamp(16px,1.8vw,30px)] px-[clamp(24px,4vw,58px)] py-[clamp(9px,1.3vw,18px)] rounded-full border-[4px] border-white shadow-2xl hover:bg-blue-800 transition"
      >
        REALIZA TU PEDIDO
      </a>
    </section>
  );
}
