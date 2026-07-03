import { useState } from 'react';
import homeMock from '../data/homeMock';

const { config } = homeMock;
const navLinks = [
  { label: 'INICIO', href: '#hero' },
  { label: 'NOSOTROS', href: '#nosotros' },
  { label: 'PRODUCTOS', href: '#productos' },
  { label: 'CONTACTANOS', href: '#contactos' },
];

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 bg-white shadow-[0_2px_10px_rgba(0,0,0,0.08)]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-[78px]">
          <a href="#hero" className="flex-shrink-0">
            <img src={config.logoUrl} alt={config.empresaNombre} className="h-11 sm:h-12 w-auto object-contain" />
          </a>

          <nav className="hidden lg:flex items-center gap-9">
            {navLinks.map((link) => (
              <a
                key={link.label}
                href={link.href}
                className="text-[#0f4c9b] font-extrabold text-[15px] uppercase hover:text-[#17337b] transition-colors"
              >
                {link.label}
              </a>
            ))}
            <a
              href="#contactos"
              className="bg-[#1d3f9d] hover:bg-[#17337b] text-white font-extrabold text-[15px] px-5 py-2.5 rounded-full transition-colors uppercase"
            >
              CONTACTANOS
            </a>
          </nav>

          <button
            className="lg:hidden p-2 text-[#1d3f9d]"
            onClick={() => setMenuOpen((value) => !value)}
            aria-label="Menu"
            type="button"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              {menuOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>

        {menuOpen && (
          <div className="lg:hidden bg-white py-4 px-4 border-t border-slate-100">
            {navLinks.map((link) => (
              <a
                key={link.label}
                href={link.href}
                className="block py-3 text-[#0f4c9b] font-extrabold uppercase text-sm border-b border-slate-100"
                onClick={() => setMenuOpen(false)}
              >
                {link.label}
              </a>
            ))}
            <a
              href="#contactos"
              className="block mt-3 bg-[#1d3f9d] text-white font-extrabold text-sm px-6 py-3 rounded-full text-center uppercase"
              onClick={() => setMenuOpen(false)}
            >
              CONTACTANOS
            </a>
          </div>
        )}
      </div>
    </header>
  );
}
