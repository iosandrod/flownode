import { reactive, computed } from 'vue';
import axios from 'axios';

const API_URL = '/api';

const state = reactive({
  token: localStorage.getItem('token') || '',
  user: null as { id: string; username: string; email: string } | null,
  loading: false
});

export const useAuthStore = () => {
  const isAuthenticated = computed(() => !!state.token);
  
  const setAuth = (token: string, user: any) => {
    state.token = token;
    state.user = user;
    localStorage.setItem('token', token);
    axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  };
  
  const login = async (email: string, password: string) => {
    state.loading = true;
    try {
      const { data } = await axios.post(`${API_URL}/auth/login`, { email, password });
      setAuth(data.token, data.user);
      return true;
    } catch {
      return false;
    } finally {
      state.loading = false;
    }
  };
  
  const register = async (username: string, email: string, password: string) => {
    state.loading = true;
    try {
      const { data } = await axios.post(`${API_URL}/auth/register`, { username, email, password });
      setAuth(data.token, data.user);
      return true;
    } catch {
      return false;
    } finally {
      state.loading = false;
    }
  };
  
  const logout = () => {
    state.token = '';
    state.user = null;
    localStorage.removeItem('token');
    delete axios.defaults.headers.common['Authorization'];
  };
  
  return { state, isAuthenticated, login, register, logout };
};
