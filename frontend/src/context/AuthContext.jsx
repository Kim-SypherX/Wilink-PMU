import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { authAPI, userAPI } from '../api/axios';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const hasFetched = useRef(false);

    const fetchUser = useCallback(async () => {
        if (hasFetched.current) return;
        hasFetched.current = true;
        try {
            const res = await userAPI.getMe();
            setUser(res.data.data);
        } catch {
            localStorage.removeItem('accessToken');
            localStorage.removeItem('refreshToken');
            setUser(null);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        const token = localStorage.getItem('accessToken');
        if (token) {
            fetchUser();
        } else {
            setLoading(false);
        }
    }, [fetchUser]);

    const login = async (email, password) => {
        const res = await authAPI.login({ email, password });
        const { accessToken, refreshToken, user: userData } = res.data.data;
        localStorage.setItem('accessToken', accessToken);
        localStorage.setItem('refreshToken', refreshToken);
        setUser(userData);
        hasFetched.current = true;
        return userData;
    };

    const register = async (data) => {
        const res = await authAPI.register(data);
        const { accessToken, refreshToken, user: userData } = res.data.data;
        localStorage.setItem('accessToken', accessToken);
        localStorage.setItem('refreshToken', refreshToken);
        setUser(userData);
        hasFetched.current = true;
        return userData;
    };

    const logout = () => {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        setUser(null);
        hasFetched.current = false;
    };

    const refreshUser = useCallback(async () => {
        try {
            const res = await userAPI.getMe();
            setUser(res.data.data);
        } catch { /* ignore */ }
    }, []);

    return (
        <AuthContext.Provider value={{ user, loading, login, register, logout, refreshUser }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error('useAuth must be used within AuthProvider');
    return ctx;
}
