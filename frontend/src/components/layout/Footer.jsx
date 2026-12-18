import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="container-page flex flex-col items-center justify-between gap-4 py-8 text-sm text-slate-500 sm:flex-row">
        <p>&copy; {new Date().getFullYear()} ShopEase. All rights reserved.</p>
        <nav className="flex gap-6" aria-label="Footer">
          <Link to="/about" className="hover:text-slate-900">About</Link>
          <Link to="/contact" className="hover:text-slate-900">Contact</Link>
        </nav>
      </div>
    </footer>
  );
}