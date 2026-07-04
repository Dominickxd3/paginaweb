export default function Footer() {
  return (
    <footer id="contactanos" className="bg-[#001b78] text-white">
      <div className="max-w-7xl mx-auto px-8 py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">

        <div>
          <h3 className="text-xl font-black uppercase mb-4 tracking-wide">
            GRUPO PECUARIO
          </h3>
          <p className="text-white/90 leading-relaxed">
            Importadores y distribuidores de proteína animal de calidad para el mercado peruano.
          </p>
        </div>

        <div>
          <h3 className="text-xl font-black uppercase mb-4 tracking-wide">
            CONTACTO
          </h3>
          <ul className="space-y-3 text-white/90">
            <li>VENTAS@GRUPOPECUARIO.PE</li>
            <li>+51 970 630 528</li>
            <li>San Juan de Lurigancho, Lima - Perú</li>
          </ul>
        </div>

        <div>
          <h3 className="text-xl font-black uppercase mb-4 tracking-wide">
            ENLACES RÁPIDOS
          </h3>
          <ul className="space-y-3 text-white/90">
            <li><a href="#hero" className="hover:text-yellow-300 transition">Inicio</a></li>
            <li><a href="#nosotros" className="hover:text-yellow-300 transition">Nosotros</a></li>
            <li><a href="#productos" className="hover:text-yellow-300 transition">Productos</a></li>
            <li><a href="#contactanos" className="hover:text-yellow-300 transition">Contactanos</a></li>
          </ul>
        </div>

        <div>
          <h3 className="text-xl font-black uppercase mb-4 tracking-wide">
            NUESTRAS REDES
          </h3>
          <div className="flex gap-4">
            <a href="#" aria-label="Facebook" className="w-11 h-11 rounded-full bg-white/15 flex items-center justify-center hover:bg-yellow-300 hover:text-blue-900 transition text-sm font-bold">
              f
            </a>
            <a href="#" aria-label="TikTok" className="w-11 h-11 rounded-full bg-white/15 flex items-center justify-center hover:bg-yellow-300 hover:text-blue-900 transition text-sm font-bold">
              t
            </a>
            <a href="https://instagram.com/grupopecuario" target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="w-11 h-11 rounded-full bg-white/15 flex items-center justify-center hover:bg-yellow-300 hover:text-blue-900 transition text-sm font-bold">
              ig
            </a>
          </div>
        </div>

      </div>

      <div className="border-t border-white/20">
        <div className="max-w-7xl mx-auto px-8 py-5 flex flex-col md:flex-row justify-between gap-3 text-sm text-white/80">
          <p>© 2026 Grupo Pecuario. Todos los derechos reservados.</p>
          <p>Página creada por @GRUPO.PECUARIO</p>
        </div>
      </div>
    </footer>
  );
}
