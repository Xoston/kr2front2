import React from 'react';
import { Link, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Layout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getRoleName = (role) => {
    const roles = {
      'admin': 'Администратор',
      'seller': 'Продавец',
      'user': 'Пользователь'
    };
    return roles[role] || role;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-primary-700 text-white shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center space-x-8">
              <Link to="/" className="text-xl font-semibold hover:text-primary-200">
                VioletStore
              </Link>
              
              <div className="hidden md:flex space-x-4">
                <Link to="/" className="hover:bg-primary-600 px-3 py-2 rounded-md text-sm font-medium">
                  Главная
                </Link>
                <Link to="/products" className="hover:bg-primary-600 px-3 py-2 rounded-md text-sm font-medium">
                  Товары
                </Link>
                {user?.role === 'admin' && (
                  <Link to="/users" className="hover:bg-primary-600 px-3 py-2 rounded-md text-sm font-medium">
                    Пользователи
                  </Link>
                )}
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <div className="text-sm">
                <span className="text-primary-200">{user?.email}</span>
                <span className="ml-2 px-2 py-1 bg-primary-600 rounded-full text-xs">
                  {getRoleName(user?.role)}
                </span>
              </div>
              <button
                onClick={handleLogout}
                className="bg-primary-600 hover:bg-primary-500 px-4 py-2 rounded-md text-sm font-medium transition-colors"
              >
                Выйти
              </button>
            </div>
          </div>
        </div>
      </nav>
      
      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <Outlet />
      </main>
    </div>
  );
};

export default Layout;