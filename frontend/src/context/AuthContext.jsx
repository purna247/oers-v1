import { createContext, useContext, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);
  
  const navigate = useNavigate();

  useEffect(() => {
    try {
      const storedToken = localStorage.getItem('token');
      const userStr = localStorage.getItem('user');
      
      if (storedToken && userStr) {
        const storedUser = JSON.parse(userStr);
        setUser(storedUser);
        setToken(storedToken);
      }
    } catch {
      localStorage.clear();
    }
    setLoading(false);
  }, []);

  const login = ({ token: authToken, user_id, role, must_change_password }) => {
    const nextUser = {
      user_id,
      role,
      must_change_password: Boolean(must_change_password),
    };

    localStorage.setItem('token', authToken);
    localStorage.setItem('user', JSON.stringify(nextUser));
    
    setUser(nextUser);
    setToken(authToken);
    
    if (nextUser.must_change_password) {
      navigate('/change-password', { replace: true });
    } else {
      routeToDashboard(nextUser.role);
    }
  };

  const logout = () => {
    localStorage.clear();
    setUser(null);
    setToken(null);
    navigate('/login', { replace: true });
  };
  
  const completePasswordReset = () => {
    if (user) {
      const updatedUser = { ...user, must_change_password: false };
      localStorage.setItem('user', JSON.stringify(updatedUser));
      setUser(updatedUser);
      routeToDashboard(updatedUser.role);
    }
  };

  const routeToDashboard = (targetRole) => {
    switch (targetRole) {
      case 'admin':
        navigate('/admin/dashboard', { replace: true });
        break;
      case 'advisor':
        navigate('/advisor/students', { replace: true });
        break;
      case 'student':
        navigate('/student/dashboard', { replace: true });
        break;
      default:
        navigate('/', { replace: true });
    }
  };

  return (
    <AuthContext.Provider value={{ user, token, login, logout, loading, completePasswordReset }}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
