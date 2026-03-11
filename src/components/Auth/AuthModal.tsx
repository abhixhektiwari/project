import { useState } from 'react';
import Login from './Login';
import Signup from './Signup';

interface AuthModalProps {
    isOpen: boolean;
    onClose: () => void;
    initialView?: 'login' | 'signup';
}

export default function AuthModal({ isOpen, onClose, initialView = 'login' }: AuthModalProps) {
    const [view, setView] = useState<'login' | 'signup'>(initialView);

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <div
                className="absolute inset-0"
                onClick={onClose}
            ></div>
            <div className="relative z-10 w-full max-w-md">
                {view === 'login' ? (
                    <Login
                        onClose={onClose}
                        onToggleView={() => setView('signup')}
                    />
                ) : (
                    <Signup
                        onClose={onClose}
                        onToggleView={() => setView('login')}
                    />
                )}
            </div>
        </div>
    );
}
