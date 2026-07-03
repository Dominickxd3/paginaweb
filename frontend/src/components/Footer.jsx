import homeMock from '../data/homeMock';

const { config, redes } = homeMock;

export default function Footer() {
  return (
    <footer className="bg-[#111f86] text-white">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 text-center sm:text-left">
          <div>
            <p className="font-black uppercase text-sm sm:text-base">San Juan de Lurigancho</p>
            <p className="mt-3 text-xs sm:text-sm uppercase break-all">{config.email}</p>
            <p className="mt-2 text-xs sm:text-sm uppercase">@grupopecuario</p>
          </div>

          <div>
            <p className="font-black uppercase text-sm sm:text-base">Escribenos por Whatsapp</p>
            <p className="mt-4 text-xs sm:text-sm uppercase">+51 970 630 528</p>
          </div>

          <div>
            <p className="font-black uppercase text-sm sm:text-base">Nuestras Redes</p>
            <div className="flex justify-center sm:justify-start gap-3 mt-4">
              {redes.map((red) => (
                <a
                  key={red.id}
                  href={red.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-8 h-8 rounded-full flex items-center justify-center"
                  aria-label={red.nombre}
                >
                  {red.icono === 'facebook' && (
                    <span className="w-8 h-8 rounded-full bg-[#3b82f6] text-white flex items-center justify-center font-black">f</span>
                  )}
                  {red.icono === 'tiktok' && (
                    <span className="w-8 h-8 rounded-full bg-black text-white flex items-center justify-center font-black text-xs">t</span>
                  )}
                  {red.icono === 'instagram' && (
                    <span className="w-8 h-8 rounded-full bg-gradient-to-br from-[#f9ce34] via-[#ee2a7b] to-[#6228d7] text-white flex items-center justify-center font-black text-[10px]">ig</span>
                  )}
                </a>
              ))}
            </div>
          </div>

          <div className="flex items-end justify-center lg:justify-end">
            <p className="text-[11px] sm:text-xs uppercase">Pagina creada por @grupo.pecuario</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
