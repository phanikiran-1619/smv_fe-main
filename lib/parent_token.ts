// parentToken.ts

// Function to set the parent token
export const setParentToken = (token: string) => {
    if (typeof window !== "undefined") {
      localStorage.setItem("parentToken", token); // Store token as "parentToken"
    }
  };
  
  // Function to get the parent token
  export const getParentToken = (): string | null => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("parentToken");
    }
    return null;
  };
  
  // Function to clear the parent token
  export const clearParentToken = () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem("parentToken");
    }
  };
  