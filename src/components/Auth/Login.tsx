import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Train, Mail, Lock, AlertCircle, ShieldCheck, RefreshCw } from 'lucide-react';
import { generateOTP, sendOTPEmail } from '../../utils/emailService';

interface LoginProps {
    onToggleView: () => void;
    onClose: () => void;
}

export default function Login({ onToggleView, onClose }: LoginProps) {
    const { login } = useAuth();
    const [step, setStep] = useState(1); // 1 = Choice/Password, 2 = OTP
    const [loginMethod, setLoginMethod] = useState<'password' | 'otp'>('password');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [otp, setOtp] = useState('');
    const [generatedOtp, setGeneratedOtp] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [resendCooldown, setResendCooldown] = useState(0);

    const startResendCooldown = () => {
        setResendCooldown(60);
        const timer = setInterval(() => {
            setResendCooldown((prev) => {
                if (prev <= 1) {
                    clearInterval(timer);
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        if (loginMethod === 'password') {
            if (!email || !password) {
                setError('Please fill in all fields');
                return;
            }
            setLoading(true);
            try {
                await login(email, password);
                onClose();
            } catch (err) {
                setError('Invalid email or password');
            } finally {
                setLoading(false);
            }
        } else {
            // OTP Login - Phase 1: Disabled OTP, login directly for simplicity
            if (!email) {
                setError('Please enter your email');
                return;
            }
            setLoading(true);
            try {
                await login(email);
                onClose();
            } catch (err) {
                setError('Login failed');
            } finally {
                setLoading(false);
            }
        }
    };

    const handleOtpVerify = async (e: React.FormEvent) => {
        e.preventDefault();
        if (otp !== generatedOtp) {
            setError('Invalid OTP code.');
            return;
        }
        setLoading(true);
        try {
            await login(email); // Log in using only email after OTP verify
            onClose();
        } catch (err) {
            setError('Login failed.');
        } finally {
            setLoading(false);
        }
    };

    const handleResendOtp = async () => {
        if (resendCooldown > 0) return;
        setLoading(true);
        const newOtp = generateOTP();
        const sent = await sendOTPEmail(email, 'Passenger', newOtp);
        if (sent) {
            setGeneratedOtp(newOtp);
            startResendCooldown();
            setError('');
        }
        setLoading(false);
    };

    return (
        <div className="md:w-[400px] w-full p-8 bg-white rounded-2xl shadow-xl flex flex-col relative animate-fade-in-up">
            {/* Close Button X */}
            <button
                onClick={onClose}
                className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors"
            >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
                </svg>
            </button>

            <div className="flex flex-col items-center mb-8">
                <div className="bg-blue-100 p-3 rounded-full mb-4">
                    <Train className="h-8 w-8 text-blue-600" />
                </div>
                <h2 className="text-2xl font-bold text-gray-900">Welcome Back</h2>
                <p className="text-gray-500 text-sm mt-1">Log in to manage your journey</p>
            </div>

            {error && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-center text-red-700 text-sm">
                    <AlertCircle className="h-4 w-4 mr-2" />
                    {error}
                </div>
            )}

            {step === 1 ? (
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="flex p-1 bg-gray-100 rounded-lg mb-6">
                        <button
                            type="button"
                            onClick={() => setLoginMethod('password')}
                            className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${loginMethod === 'password' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                        >
                            Password
                        </button>
                        <button
                            type="button"
                            onClick={() => setLoginMethod('otp')}
                            className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${loginMethod === 'otp' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                        >
                            OTP Login
                        </button>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
                        <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <Mail className="h-5 w-5 text-gray-400" />
                            </div>
                            <input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="pl-10 w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors bg-gray-50 hover:bg-white focus:bg-white"
                                placeholder="Enter your email"
                                required
                            />
                        </div>
                    </div>

                    {loginMethod === 'password' && (
                        <div>
                            <div className="flex justify-between items-center mb-1">
                                <label className="block text-sm font-medium text-gray-700">Password</label>
                                <a href="#" className="text-xs text-blue-600 hover:text-blue-800 font-medium">Forgot Password?</a>
                            </div>
                            <div className="relative">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                    <Lock className="h-5 w-5 text-gray-400" />
                                </div>
                                <input
                                    type="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="pl-10 w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors bg-gray-50 hover:bg-white focus:bg-white"
                                    placeholder="Enter your password"
                                    required
                                />
                            </div>
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className={`w-full py-3 px-4 rounded-lg text-white font-medium transition-all ${loading ? 'bg-blue-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700 hover:shadow-lg active:scale-[0.98]'
                            }`}
                    >
                        {loading ? 'Processing...' : loginMethod === 'password' ? 'Log In' : 'Send OTP'}
                    </button>
                </form>
            ) : (
                <form onSubmit={handleOtpVerify} className="space-y-6">
                    <div className="text-center">
                        <div className="inline-flex items-center justify-center w-12 h-12 bg-blue-50 rounded-full mb-4">
                            <ShieldCheck className="h-6 w-6 text-blue-600" />
                        </div>
                        <p className="text-sm text-gray-600">
                            We've sent a 6-digit verification code to <span className="font-semibold text-gray-900">{email}</span>
                        </p>
                    </div>

                    <div>
                        <input
                            type="text"
                            value={otp}
                            onChange={(e) => setOtp(e.target.value)}
                            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-center text-2xl tracking-[0.5em] font-mono"
                            placeholder="000000"
                            maxLength={6}
                            required
                        />
                    </div>

                    <div className="flex justify-between items-center text-sm">
                        <button
                            type="button"
                            onClick={handleResendOtp}
                            disabled={resendCooldown > 0 || loading}
                            className={`flex items-center space-x-1 ${resendCooldown > 0 ? 'text-gray-400' : 'text-blue-600 hover:text-blue-800 font-medium'}`}
                        >
                            <RefreshCw className={`h-3 w-3 ${loading && 'animate-spin'}`} />
                            <span>{resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend OTP'}</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setStep(1)}
                            className="text-gray-500 hover:text-gray-700"
                        >
                            Use Password
                        </button>
                    </div>

                    <button
                        type="submit"
                        disabled={loading || otp.length < 6}
                        className={`w-full py-4 px-4 rounded-lg text-white font-bold transition-all ${loading || otp.length < 6 ? 'bg-blue-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700 hover:shadow-lg active:scale-[0.98]'
                            }`}
                    >
                        {loading ? 'Verifying...' : 'Verify & Login'}
                    </button>
                </form>
            )}

            <div className="mt-8 text-center text-sm text-gray-500">
                Don't have an account?{' '}
                <button
                    onClick={onToggleView}
                    className="text-blue-600 hover:text-blue-800 font-semibold transition-colors"
                >
                    Sign up
                </button>
            </div>
        </div>
    );
}
