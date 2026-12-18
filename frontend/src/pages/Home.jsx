import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Truck, ShieldCheck, RotateCcw } from 'lucide-react';

const perks = [
  { icon: Truck, title: 'Fast delivery', text: 'Free shipping on orders above Rs. 999' },
  { icon: ShieldCheck, title: 'Secure payments', text: 'UPI and Cash on Delivery' },
  { icon: RotateCcw, title: 'Easy cancellation', text: 'Cancel eligible orders anytime' },
];

// Placeholder content. In Stage 13 this page is rebuilt to render hero text,
// banners and sections from the database (admin-editable).
export default function Home() {
  return (
    <>
      <section className="bg-gradient-to-br from-brand-900 via-brand-700 to-brand-500 text-white">
        <div className="container-page py-20 sm:py-28">
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="max-w-2xl text-4xl font-extrabold leading-tight sm:text-6xl"
          >
            Discover products you will love
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="mt-5 max-w-xl text-lg text-brand-100"
          >
            Quality, style and great prices in one place.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="mt-8"
          >
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 rounded-lg bg-white px-6 py-3 font-semibold text-brand-700 hover:bg-brand-50"
            >
              Shop now <ArrowRight className="h-4 w-4" />
            </Link>
          </motion.div>
        </div>
      </section>

      <section className="container-page grid gap-6 py-14 sm:grid-cols-3">
        {perks.map(({ icon: Icon, title, text }, i) => (
          <motion.div
            key={title}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4, delay: i * 0.1 }}
            className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200"
          >
            <Icon className="h-7 w-7 text-brand-600" aria-hidden="true" />
            <h2 className="mt-3 font-semibold text-slate-900">{title}</h2>
            <p className="mt-1 text-sm text-slate-600">{text}</p>
          </motion.div>
        ))}
      </section>
    </>
  );
}