import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { PageTransition } from '../components/MotionPrimitives';

export default function PublicLayout({ children }) {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Navbar />
      <main style={{ flex: 1 }}>
        <PageTransition>{children}</PageTransition>
      </main>
      <Footer />
    </div>
  );
}
