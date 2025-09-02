// parentToken.ts

// Function to set the parent token
export const setAdminToken = (token: string) => {
  if (typeof window !== "undefined") {
    localStorage.setItem("adminToken", token); // Store token as "parentToken"
  }
};

// Function to get the parent token
export const getAdminToken = (): string | null => {
  if (typeof window !== "undefined") {
    return localStorage.getItem("adminToken");
  }
  return null;
};

// Function to clear the parent token
export const clearAdminToken = () => {
  if (typeof window !== "undefined") {
    localStorage.removeItem("adminToken");
  }
};
