// routeStorage.ts
export const setRouteId = (routeId: string) => {
  if (typeof window !== "undefined") {
    localStorage.setItem('routeId', routeId);
  }
};

export const getRouteId = (): string | null => {
  if (typeof window !== "undefined") {
    return localStorage.getItem('routeId');
  }
  return null;
};