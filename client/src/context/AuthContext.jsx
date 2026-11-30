
import { createContext, useContext, useState, useEffect } from 'react';
import { api, getToken, setToken, clearToken } from '../utils/api';

const AuthContext = createContext();

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(() => {
        const savedUser = localStorage.getItem('medSureUser');
        return savedUser ? JSON.parse(savedUser) : null;
    });

    const saveSession = ({ token, user }) => {
        setToken(token);
        setUser(user);
        localStorage.setItem('medSureUser', JSON.stringify(user));
    };

    const logout = () => {
        clearToken();
        setUser(null);
        localStorage.removeItem('medSureUser');
    };

    // On every page load, verify whether the saved token is valid.
    useEffect(() => {
        const token = getToken();

        if (!token) {
            if (localStorage.getItem('medSureUser')) {
                clearToken();
                localStorage.removeItem('medSureUser');
            }
            return;
        }

        let isActive = true;

        api('/api/auth/me')
            .then(({ user }) => {
                if (!isActive) return;

                setUser(user);
                localStorage.setItem('medSureUser', JSON.stringify(user));
            })
            .catch((err) => {
                if (!isActive) return;

                if (err.status === 401) {
                    clearToken();
                    localStorage.removeItem('medSureUser');
                    setUser(null);
                }
            });

        return () => {
            isActive = false;
        };
    }, []);

    // These are async: they wait for the server. Errors are thrown to the form.
    const login = async (email, password) => {
        const data = await api('/api/auth/login', {
            method: 'POST',
            body: { email, password },
        });
        saveSession(data);
    };

    const register = async (name, email, password) => {
        const data = await api('/api/auth/register', {
            method: 'POST',
            body: { name, email, password },
        });
        saveSession(data);
    };

    return (
        <AuthContext.Provider value={{ user, login, register, logout }}>
            {children}
        </AuthContext.Provider>
    );
};
