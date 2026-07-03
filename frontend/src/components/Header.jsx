import { useState, useEffect } from 'react';
import homeMock from '../data/homeMock';

const { config } = homeMock;
const navLinks = [
  { label: 'INICIO', href: '#hero' },
  { label: 'NOSOTROS', href: '#nosotros' },
  { label: 'PRODUCTOS', href: '#productos' },
  { label: 'CONTÁCTANOS', href: '#contactos' },
];

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 50);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled ? 'bg-white shadow-lg' : 'bg-transparent'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          <a href="#" className="flex-shrink-0">
            <img
              src={config.logoUrl}
              alt={config.empresaNombre}
              className="h-14 w-auto object-contain"
            />
          </a>

          <nav className="hidden lg:flex items-center gap-8">
            {navLinks.map((link) => (
              <a
                key={link.label}
                href={link.href}
                className={`text-sm font-semibold tracking-wider uppercase transition-colors ${
                  scrolled
                    ? 'text-gray-800 hover:text-[#1B3A6B]'
                    : 'text-white hover:text-yellow-400'
                }`}
              >
                {link.label}
              </a>
            ))}
            <a
              href="#contactos"
              className="bg-[#0056A8] hover:bg-[#1B3A6B] text-white font-bold text-sm px-6 py-3 rounded-full transition-all uppercase tracking-wider"
            >
              CONTÁCTANOS
            </a>
          </nav>

          <button
            className="lg:hidden p-2"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Menú"
          >
            <svg
              className={`w-6 h-6 ${scrolled ? 'text-gray-800' : 'text-white'}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              {menuOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>

        {menuOpen && (
          <div className="lg:hidden bg-white shadow-xl rounded-b-2xl py-4 px-4">
            {navLinks.map((link) => (
              <a
                key={link.label}
                href={link.href}
                className="block py-3 text-gray-800 font-semibold uppercase text-sm tracking-wider border-b border-gray-100"
                onClick={() => setMenuOpen(false)}
              >
                {link.label}
              </a>
            ))}
            <a
              href="#contactos"
              className="block mt-3 bg-[#0056A8] text-white font-bold text-sm px-6 py-3 rounded-full text-center uppercase tracking-wider"
              onClick={() => setMenuOpen(false)}
            >
              CONTÁCTANOS
            </a>
          </div>
        )}
      </div>
    </header>
  );
}
