import Header from './components/Header';
import HeroCategories from './components/HeroCategories';
import HeroSlide from './components/HeroSlide';
import ImportBanner from './components/ImportBanner';
import AboutSection from './components/AboutSection';
import ProductsSection from './components/ProductsSection';
import SupplySection from './components/SupplySection';
import DistributionBanner from './components/DistributionBanner';
import ContactsSection from './components/ContactsSection';
import BrandsSection from './components/BrandsSection';
import Footer from './components/Footer';

function App() {
  return (
    <div className="min-h-screen bg-white">
      <Header />
      <HeroCategories />
      <HeroSlide />
      <ImportBanner />
      <AboutSection />
      <ProductsSection />
      <SupplySection />
      <DistributionBanner />
      <ContactsSection />
      <BrandsSection />
      <Footer />
    </div>
  );
}

export default App;
