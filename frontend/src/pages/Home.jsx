import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Home = () => {
  const { user } = useAuth();

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-primary-600 to-primary-800 rounded-lg shadow-xl p-8 text-white">
        <h1 className="text-3xl font-bold mb-2">
          Добро пожаловать в VioletStore
        </h1>
        <p className="text-primary-100">
          Магазин с фиолетовым настроением. Просматривайте товары и совершайте покупки.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <Link 
          to="/products"
          className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow border border-gray-200"
        >
          <div className="flex items-center space-x-4">
            <div className="bg-primary-100 rounded-full p-3">
              <svg className="w-8 h-8 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
              </svg>
            </div>
            <div>
              <h2 className="text-xl font-semibold text-gray-900 mb-1">Товары</h2>
              <p className="text-gray-600">Просмотр каталога товаров</p>
              {user?.role === 'seller' || user?.role === 'admin' ? (
                <span className="inline-block mt-2 text-sm text-primary-600">Вы можете добавлять и редактировать товары</span>
              ) : (
                <span className="inline-block mt-2 text-sm text-gray-500">Доступно для всех</span>
              )}
            </div>
          </div>
        </Link>

        {user?.role === 'admin' && (
          <Link 
            to="/users"
            className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow border border-gray-200"
          >
            <div className="flex items-center space-x-4">
              <div className="bg-primary-100 rounded-full p-3">
                <svg className="w-8 h-8 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
              </div>
              <div>
                <h2 className="text-xl font-semibold text-gray-900 mb-1">Пользователи</h2>
                <p className="text-gray-600">Управление пользователями системы</p>
                <span className="inline-block mt-2 text-sm text-primary-600">
                  Только для администраторов
                </span>
              </div>
            </div>
          </Link>
        )}
      </div>
    </div>
  );
};

export default Home;