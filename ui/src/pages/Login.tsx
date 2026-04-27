import React, { useState } from 'react';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "";

const Login: React.FC = () => {
    const { login } = useAuth();
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [debugInfo, setDebugInfo] = useState<any>(null);
    const [isLoading, setIsLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setIsLoading(true);

        const loginUrl = `${API_BASE}/api/login`;

        try {
            const response = await axios.post(loginUrl, {
                username: username,
                password: password
            });

            // Save login state in context
            login(response.data.username);

        } catch (err: any) {
            console.error("[LOGIN] Error:", err);
            
            let message = "An unexpected error occurred";
            if (err.response) {
                if (err.response.status === 401) {
                    message = "Invalid AD credentials";
                } else {
                    message = err.response.data?.detail || `Server error (${err.response.status})`;
                }
            } else if (err.request) {
                message = "Cannot reach backend. Check network or CORS settings.";
            }

            setError(message);
            setDebugInfo({
                url: loginUrl,
                status: err.response?.status,
                data: err.response?.data,
                config: {
                    url: err.config?.url,
                    method: err.config?.method,
                    headers: err.config?.headers
                }
            });
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#0f172a] via-[#1e293b] to-[#0f172a] p-4 font-sans border-t-4 border-[#e6007e]">
            {/* Background Decorative Elements */}
            <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl animate-pulse"></div>
            <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl animate-pulse"></div>

            <div className="w-full max-w-md relative">
                {/* Login Card */}
                <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl overflow-hidden animate-slide-up">
                    <div className="p-8">
                        <div className="text-center mb-10 flex flex-col items-center">
                            <div className="mb-6 flex items-center justify-center">
                                <svg className="h-10 w-10 mr-2 text-[#e6007e] shrink-0 translate-y-[6px]" viewBox="0 0 24 24" fill="currentColor">
                                    <path d="M3 3h18v11l-9 7-9-7V3z" />
                                </svg>
                                <span className="text-4xl font-serif font-bold text-[#e6007e] tracking-tighter leading-none flex items-center">redpin</span>
                            </div>
                            <h1 className="text-3xl font-bold text-white tracking-tight leading-tight">
                                Pipeline Factory
                            </h1>
                            <p className="text-slate-400 mt-2 text-sm">
                                Sign in with your AD credentials
                            </p>
                        </div>

                        {error && (
                            <div className="mb-6">
                                <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-sm text-center">
                                    {error}
                                </div>
                                {debugInfo && (
                                    <div className="mt-2 p-2 bg-black/40 rounded-lg font-mono text-[10px] text-slate-500 overflow-auto max-h-32 text-left">
                                        <div className="text-slate-400 border-b border-white/5 mb-1 pb-1">Debug Diagnostics:</div>
                                        <pre>{JSON.stringify(debugInfo, null, 2)}</pre>
                                    </div>
                                )}
                            </div>
                        )}

                        <form onSubmit={handleSubmit} className="space-y-6">
                            <div>
                                <label className="block text-sm font-medium text-slate-300 mb-2 ml-1">
                                    Username
                                </label>
                                <input
                                    type="text"
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-[#e6007e]/50 focus:border-[#e6007e]/50 transition-all duration-200"
                                    placeholder="AD username"
                                    required
                                    disabled={isLoading}
                                    autoFocus
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-300 mb-2 ml-1">
                                    Password
                                </label>
                                <input
                                    type="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-[#e6007e]/50 focus:border-[#e6007e]/50 transition-all duration-200"
                                    placeholder="••••••••"
                                    required
                                    disabled={isLoading}
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={isLoading}
                                className={`w-full bg-gradient-to-r from-[#e6007e] to-[#c2006a] hover:from-[#f50085] hover:to-[#e6007e] text-white font-semibold py-3.5 rounded-xl shadow-lg shadow-[#e6007e]/25 transform active:scale-[0.98] transition-all duration-200 mt-2 ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
                            >
                                {isLoading ? 'Authenticating...' : 'Sign In'}
                            </button>
                        </form>
                    </div>

                    <div className="px-8 py-5 bg-white/5 border-t border-white/5 text-center">
                        <p className="text-xs text-slate-500">
                            © 2026 Redpin Company. All rights reserved.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Login;
