import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { UserPlus, Mail, Lock, User, CheckCircle2, AlertCircle, RefreshCw } from 'lucide-react';
import { generateOTP, sendOTPEmail } from '../../utils/emailService';

interface SignupProps {
    onToggleView: () => void;
    onClose: () => void;
}

export default function Signup({ onToggleView, onClose }: SignupProps) {
    const { signup } = useAuth();
    const [step, setStep] = useState(1); // 1 = Details, 2 = OTP
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [otp, setOtp] = useState('');

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [generatedOtp, setGeneratedOtp] = useState('');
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

    const handleDetailsSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!name || !email || !password) {
            setError('Please fill in all fields');
            return;
        }
        setError('');
        setLoading(true);

        // Disabled OTP Flow - Signup directly
        try {
            await signup(name, email, password);
            onClose();
        } catch (err) {
            setError('Failed to create account. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const handleResendOtp = async () => {
        if (resendCooldown > 0) return;
        setLoading(true);
        const newOtp = generateOTP();
        const sent = await sendOTPEmail(email, name, newOtp);
        if (sent) {
            setGeneratedOtp(newOtp);
            startResendCooldown();
            setError('');
        } else {
            setError('Failed to resend OTP.');
        }
        setLoading(false);
    };

    const handleOtpSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (otp !== generatedOtp) {
            setError('Invalid OTP code. Please check your email.');
            return;
        }
        setError('');
        setLoading(true);

        try {
            await signup(name, email, password);
            onClose();
        } catch (err) {
            setError('Failed to create account. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="md:w-[450px] w-full p-8 bg-white rounded-2xl shadow-xl flex flex-col relative animate-fade-in-up">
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
                <div className="bg-green-100 p-3 rounded-full mb-4">
                    {step === 1 ? (
                        <UserPlus className="h-8 w-8 text-green-600" />
                    ) : (
                        <CheckCircle2 className="h-8 w-8 text-green-600" />
                    )}
                </div>
                <h2 className="text-2xl font-bold text-gray-900">
                    {step === 1 ? 'Create an Account' : 'Verify Your Email'}
                </h2>
                <p className="text-gray-500 text-sm mt-1 text-center">
                    {step === 1
                        ? 'Join the Railway Grievance System'
                        : `We've sent a code to ${email}`}
                </p>
            </div>

            {error && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-center text-red-700 text-sm">
                    <AlertCircle className="h-4 w-4 mr-2" />
                    {error}
                </div>
            )}

            {step === 1 ? (
                <form onSubmit={handleDetailsSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                        <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <User className="h-5 w-5 text-gray-400" />
                            </div>
                            <input
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                className="pl-10 w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 focus:bg-white bg-gray-50 transition-colors"
                                placeholder="John Doe"
                                required
                            />
                        </div>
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
                                className="pl-10 w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 focus:bg-white bg-gray-50 transition-colors"
                                placeholder="john@example.com"
                                required
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                        <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <Lock className="h-5 w-5 text-gray-400" />
                            </div>
                            <input
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="pl-10 w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 focus:bg-white bg-gray-50 transition-colors"
                                placeholder="Create a strong password"
                                required
                                minLength={6}
                            />
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className={`w-full py-3 px-4 rounded-lg text-white font-medium transition-all ${loading ? 'bg-green-400 cursor-not-allowed' : 'bg-green-600 hover:bg-green-700 hover:shadow-lg active:scale-[0.98]'
                            }`}
                    >
                        {loading ? 'Processing...' : 'Continue'}
                    </button>
                </form>
            ) : (
                <form onSubmit={handleOtpSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Enter 6-digit OTP sent to your email
                        </label>
                        <input
                            type="text"
                            value={otp}
                            onChange={(e) => setOtp(e.target.value)}
                            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 text-center text-2xl tracking-[0.5em] font-mono"
                            placeholder="000000"
                            maxLength={6}
                            required
                        />
                    </div>

                    <div className="flex justify-between items-center text-sm px-1">
                        <button
                            type="button"
                            onClick={handleResendOtp}
                            disabled={resendCooldown > 0 || loading}
                            className={`flex items-center space-x-1 ${resendCooldown > 0 ? 'text-gray-400' : 'text-green-600 hover:text-green-800 font-medium'}`}
                        >
                            <RefreshCw className={`h-3 w-3 ${loading && 'animate-spin'}`} />
                            <span>{resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend OTP'}</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setStep(1)}
                            className="text-gray-500 hover:text-gray-700"
                        >
                            Change Email
                        </button>
                    </div>

                    <button
                        type="submit"
                        disabled={loading || otp.length < 6}
                        className={`w-full py-3 px-4 rounded-lg text-white font-medium transition-all ${loading || otp.length < 6 ? 'bg-green-400 cursor-not-allowed' : 'bg-green-600 hover:bg-green-700 hover:shadow-lg active:scale-[0.98]'
                            }`}
                    >
                        {loading ? 'Verifying...' : 'Verify & Create Account'}
                    </button>

                    <div className="text-center mt-4">
                        <button
                            type="button"
                            onClick={() => setStep(1)}
                            className="text-sm text-gray-500 hover:text-gray-700"
                        >
                            Go back
                        </button>
                    </div>
                </form>
            )}

            {step === 1 && (
                <div className="mt-8 text-center text-sm text-gray-500">
                    Already have an account?{' '}
                    <button
                        onClick={onToggleView}
                        className="text-green-600 hover:text-green-800 font-semibold transition-colors"
                    >
                        Log in
                    </button>
                </div>
            )}
        </div>
    );
}
