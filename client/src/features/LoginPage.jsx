import { useId, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { ArrowRight, Eye, EyeOff, Loader2 } from 'lucide-react';
import MedBot from './MedBot';

const inputClass =
    'w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-base transition-all focus:border-transparent focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-500';
const labelClass = 'mb-1.5 block text-sm font-medium text-slate-700';

export default function LoginPage() {
    const { login, register } = useAuth();
    const uid = useId();
    const [mode, setMode] = useState('login'); // 'login' or 'register'
    const [formData, setFormData] = useState({ name: '', email: '', password: '' });
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const isRegister = mode === 'register';
    const update = (field) => (e) => setFormData((prev) => ({ ...prev, [field]: e.target.value }));

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            if (isRegister) {
                await register(formData.name.trim(), formData.email.trim(), formData.password);
            } else {
                await login(formData.email.trim(), formData.password);
            }
            // On success AuthContext sets the user and App shows the dashboard
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const switchMode = () => {
        setMode(isRegister ? 'login' : 'register');
        setError('');
    };

    return (
        <div className="app-bg flex min-h-dvh items-center justify-center p-4">
            <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-xl animate-in fade-in zoom-in-95 duration-300 sm:p-10">
                <div className="mb-8 text-center">
                    <MedBot size={84} className="mx-auto mb-3 animate-float" />
                    <h1 className="text-2xl font-bold text-slate-900">
                        {isRegister ? 'Create your account' : 'Welcome back to MedSure'}
                    </h1>
                    <p className="mt-2 text-slate-500">Your personal health companion</p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-5">
                    {isRegister && (
                        <div>
                            <label htmlFor={`${uid}-name`} className={labelClass}>Full name</label>
                            <input
                                id={`${uid}-name`}
                                type="text"
                                required
                                maxLength={100}
                                autoComplete="name"
                                className={inputClass}
                                placeholder="e.g. Vaishnavi Singh"
                                value={formData.name}
                                onChange={update('name')}
                            />
                        </div>
                    )}

                    <div>
                        <label htmlFor={`${uid}-email`} className={labelClass}>Email address</label>
                        <input
                            id={`${uid}-email`}
                            type="email"
                            required
                            maxLength={255}
                            autoComplete="email"
                            className={inputClass}
                            placeholder="name@example.com"
                            value={formData.email}
                            onChange={update('email')}
                        />
                    </div>

                    <div>
                        <label htmlFor={`${uid}-password`} className={labelClass}>Password</label>
                        <div className="relative">
                            <input
                                id={`${uid}-password`}
                                type={showPassword ? 'text' : 'password'}
                                required
                                minLength={isRegister ? 8 : undefined}
                                maxLength={72}
                                autoComplete={isRegister ? 'new-password' : 'current-password'}
                                className={`${inputClass} pr-12`}
                                placeholder={isRegister ? '8 to 72 characters' : 'Your password'}
                                value={formData.password}
                                onChange={update('password')}
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword((s) => !s)}
                                aria-label={showPassword ? 'Hide password' : 'Show password'}
                                aria-pressed={showPassword}
                                className="absolute inset-y-0 right-0 flex items-center px-3.5 text-slate-400 transition-colors hover:text-slate-600"
                            >
                                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                            </button>
                        </div>
                    </div>

                    {error && (
                        <p role="alert" className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
                            {error}
                        </p>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-primary-600 py-3.5 font-semibold text-white shadow-lg shadow-primary-600/30 transition-all hover:bg-primary-700 active:scale-[0.98] disabled:opacity-60"
                    >
                        {loading ? (
                            <>
                                <Loader2 size={20} className="animate-spin" />
                                Please wait...
                            </>
                        ) : (
                            <>
                                {isRegister ? 'Create account' : 'Log in'}
                                <ArrowRight size={20} />
                            </>
                        )}
                    </button>
                </form>

                <p className="mt-6 text-center text-sm text-slate-500">
                    {isRegister ? 'Already have an account?' : "Don't have an account?"}{' '}
                    <button type="button" onClick={switchMode} className="font-semibold text-primary-600 hover:underline">
                        {isRegister ? 'Log in' : 'Sign up'}
                    </button>
                </p>
            </div>
        </div>
    );
}