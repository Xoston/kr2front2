import React, { useState, useEffect } from 'react';
import api from '../services/api';
import UserForm from '../components/UserForm';

const Users = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editingUser, setEditingUser] = useState(null);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const response = await api.get('/api/users');
      setUsers(response.data);
      setError('');
    } catch (err) {
      setError('Ошибка загрузки пользователей');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async (id, userData) => {
    try {
      const response = await api.put(`/api/users/${id}`, userData);
      setUsers(users.map(u => u.id === id ? response.data : u));
      setEditingUser(null);
    } catch (err) {
      setError('Ошибка обновления пользователя');
    }
  };

  const handleBlock = async (id) => {
    if (!window.confirm('Заблокировать этого пользователя?')) return;
    
    try {
      await api.delete(`/api/users/${id}`);
      setUsers(users.map(u => u.id === id ? { ...u, isBlocked: true } : u));
    } catch (err) {
      setError('Ошибка блокировки пользователя');
    }
  };

  const getRoleBadge = (role) => {
    const roles = {
      'admin': { text: 'Админ', color: 'bg-purple-100 text-purple-800' },
      'seller': { text: 'Продавец', color: 'bg-blue-100 text-blue-800' },
      'user': { text: 'Пользователь', color: 'bg-gray-100 text-gray-800' }
    };
    const style = roles[role] || roles.user;
    return (
      <span className={`px-2 py-1 text-xs font-medium rounded-full ${style.color}`}>
        {style.text}
      </span>
    );
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="text-primary-600 text-lg">Загрузка пользователей...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Управление пользователями</h1>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md">
          {error}
        </div>
      )}

      {editingUser && (
        <div className="bg-white rounded-lg shadow-md p-6 border border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Редактировать пользователя
          </h2>
          <UserForm
            user={editingUser}
            onSubmit={(data) => handleUpdate(editingUser.id, data)}
            onCancel={() => setEditingUser(null)}
          />
        </div>
      )}

      <div className="bg-white rounded-lg shadow-md border border-gray-200 overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Пользователь
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Email
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Роль
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Статус
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                Действия
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {users.map(user => (
              <tr key={user.id} className={user.isBlocked ? 'bg-gray-50' : ''}>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm font-medium text-gray-900">
                    {user.first_name} {user.last_name}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm text-gray-600">{user.email}</div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  {getRoleBadge(user.role)}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  {user.isBlocked ? (
                    <span className="px-2 py-1 text-xs font-medium rounded-full bg-red-100 text-red-800">
                      Заблокирован
                    </span>
                  ) : (
                    <span className="px-2 py-1 text-xs font-medium rounded-full bg-green-100 text-green-800">
                      Активен
                    </span>
                  )}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                  {!user.isBlocked && (
                    <>
                      <button
                        onClick={() => setEditingUser(user)}
                        className="text-primary-600 hover:text-primary-900 mr-3"
                      >
                        Ред.
                      </button>
                      <button
                        onClick={() => handleBlock(user.id)}
                        className="text-red-600 hover:text-red-900"
                      >
                        Заблок.
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Users;