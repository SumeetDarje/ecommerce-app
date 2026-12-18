import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import useAuth from '../../hooks/useAuth.js';
import Input from '../../components/common/Input.jsx';
import Button from '../../components/common/Button.jsx';
import { getErrorMessage, getFieldErrors } from '../../utils/errors.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Client-side checks give instant feedback. They mirror the backend rules,
// but the BACKEND is still the one that enforces them.
const validate = (f) => {
  const e = {};
  if (f.name.trim().length < 2) e.name = 'Name must be at least 2 characters';
  if (!EMAIL_RE.test(f.email.trim())) e.email = 'Enter a valid email address';
  if (f.phone.trim() && !/^[0-9+\-\s]{7,20}$/.test(f.phone.trim())) {
    e.phone = 'Enter a valid phone number';
  }
  if (f.password.length < 8) e.password = 'Password must be at least 8 characters';
  else if (!/[A-Za-z]/.test(f.password) || !/[0-9]/.test(f.password)) {
    e.password = 'Password needs at least one letter and one number';
  }
  if (f.confirmPassword !== f.password) e.confirmPassword = 'Passwords do not match';
  return e;
};

export default function Register() {
  const { register } = useAuth();
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const found = validate(form);
    if (Object.keys(found).length) return setErrors(found);

    const payload = {
      name: form.name.trim(),
      email: form.email.trim(),
      password: form.password,
    };
    // The backend rejects an empty phone string, so only send it when filled.
    if (form.phone.trim()) payload.phone = form.phone.trim();

    setLoading(true);
    try {
      const user = await register(payload);
      toast.success(`Account created. Welcome, ${user.name.split(' ')[0]}!`);
    } catch (err) {
      setErrors(getFieldErrors(err));
      toast.error(getErrorMessage(err, 'Registration failed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <h1 className="text-2xl font-bold text-slate-900">Create your account</h1>
      <p className="mt-1 text-sm text-slate-600">It only takes a minute.</p>

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
        <Input label="Full name" name="name" autoComplete="name" value={form.name} onChange={handleChange} error={errors.name} />
        <Input label="Email" name="email" type="email" autoComplete="email" value={form.email} onChange={handleChange} error={errors.email} />
        <Input label="Phone (optional)" name="phone" type="tel" autoComplete="tel" value={form.phone} onChange={handleChange} error={errors.phone} />
        <Input
          label="Password"
          name="password"
          type="password"
          autoComplete="new-password"
          hint="At least 8 characters, with a letter and a number."
          value={form.password}
          onChange={handleChange}
          error={errors.password}
        />
        <Input
          label="Confirm password"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          value={form.confirmPassword}
          onChange={handleChange}
          error={errors.confirmPassword}
        />
        <Button type="submit" loading={loading} className="w-full">
          Create account
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-600">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-brand-600 hover:underline">
          Log in
        </Link>
      </p>
    </>
  );
}