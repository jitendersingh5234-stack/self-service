import React, { createContext, useContext, useState, useEffect, type ReactNode } from 'react';

interface User {
    username: string;
    email?: string;
}

interface AuthContextType {
    isAuthenticated: boolean;
    user: User | null;
    login: (username: string) => void;
    logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
    const [user, setUser] = useState<User | null>(null);

    useEffect(() => {
        const storedAuth = localStorage.getItem('isLoggedIn');
        const storedUser = localStorage.getItem('user');
        if (storedAuth === 'true' && storedUser) {
            setIsAuthenticated(true);
            setUser(JSON.parse(storedUser));
        }
    }, []);

    const login = (username: string) => {
        const newUser = { username };
        setIsAuthenticated(true);
        setUser(newUser);
        localStorage.setItem('isLoggedIn', 'true');
        localStorage.setItem('user', JSON.stringify(newUser));
    };

    const logout = () => {
        setIsAuthenticated(false);
        setUser(null);
        localStorage.removeItem('isLoggedIn');
        localStorage.removeItem('user');
    };

    // Auto-logout after 2 minutes of inactivity
    useEffect(() => {
        let timer: any;

        const resetTimer = () => {
            if (timer) clearTimeout(timer);
            if (isAuthenticated) {
                timer = setTimeout(() => {
                    console.log("Inactivity detected, logging out...");
                    logout();
                }, 120000); // 2 minutes
            }
        };

        if (isAuthenticated) {
            // Initial timer start
            resetTimer();

            // Event listeners to detect activity
            const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart'];
            events.forEach(event => {
                window.addEventListener(event, resetTimer);
            });

            return () => {
                if (timer) clearTimeout(timer);
                events.forEach(event => {
                    window.removeEventListener(event, resetTimer);
                });
            };
        }
    }, [isAuthenticated]);

    return (
        <AuthContext.Provider value={{ isAuthenticated, user, login, logout }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};
