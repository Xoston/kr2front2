import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import ProductForm from '../components/ProductForm';

const Products = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const { user } = useAuth();

  const canEdit = user?.role === 'seller' || user?.role === 'admin';
  const canDelete = user?.role === 'admin';

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      // Гости могут просматривать товары без токена
      const response = await api.get('/api/products');
      setProducts(response.data);
      setError('');
    } catch (err) {
      setError('Ошибка загрузки товаров');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (productData) => {
    try {
      const response = await api.post('/api/products', productData);
      setProducts([...products, response.data]);
      setShowForm(false);
    } catch (err) {
      setError('Ошибка создания товара');
    }
  };

  const handleUpdate = async (id, productData) => {
    try {
      const response = await api.put(`/api/products/${id}`, productData);
      setProducts(products.map(p => p.id === id ? response.data : p));
      setEditingProduct(null);
      setShowForm(false);
    } catch (err) {
      setError('Ошибка обновления товара');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Удалить этот товар?')) return;
    
    try {
      await api.delete(`/api/products/${id}`);
      setProducts(products.filter(p => p.id !== id));
    } catch (err) {
      setError('Ошибка удаления товара');
    }
  };

  const openEditForm = (product) => {
    setEditingProduct(product);
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingProduct(null);
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="text-primary-600 text-lg">Загрузка товаров...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">Товары</h1>
        {canEdit && (
          <button
            onClick={() => setShowForm(true)}
            className="btn-primary"
          >
            Добавить товар
          </button>
        )}
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md">
          {error}
        </div>
      )}

      {showForm && canEdit && (
        <div className="bg-white rounded-lg shadow-md p-6 border border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            {editingProduct ? 'Редактировать товар' : 'Новый товар'}
          </h2>
          <ProductForm
            product={editingProduct}
            onSubmit={editingProduct ? 
              (data) => handleUpdate(editingProduct.id, data) : 
              handleCreate
            }
            onCancel={closeForm}
          />
        </div>
      )}

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {products.map(product => (
          <div key={product.id} className="bg-white rounded-lg shadow-md border border-gray-200 overflow-hidden hover:shadow-lg transition-shadow">
            <div className="p-6">
              <div className="flex justify-between items-start mb-2">
                <h3 className="text-lg font-semibold text-gray-900">{product.title}</h3>
                <span className="text-primary-600 font-bold">{product.price} руб.</span>
              </div>
              
              <p className="text-sm text-gray-500 mb-2">{product.category}</p>
              <p className="text-gray-600 mb-4">{product.description}</p>
              
              {(canEdit || canDelete) && (
                <div className="flex space-x-2">
                  {canEdit && (
                    <button
                      onClick={() => openEditForm(product)}
                      className="text-primary-600 hover:text-primary-800 text-sm font-medium"
                    >
                      Редактировать
                    </button>
                  )}
                  {canDelete && (
                    <button
                      onClick={() => handleDelete(product.id)}
                      className="text-red-600 hover:text-red-800 text-sm font-medium"
                    >
                      Удалить
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {products.length === 0 && !loading && (
        <div className="text-center py-12 text-gray-500">
          Товары не найдены
        </div>
      )}
    </div>
  );
};

export default Products;