export const getToken = () => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('adminToken');
    }
    return null;
  };
  
  export const clearToken = () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('adminToken');
    }
  };
  