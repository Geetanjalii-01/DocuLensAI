// Purpose: Shares the signed-in user and auth actions across the client.

import { useState } from "react";
import { AuthContext } from "./authContext";

const readStoredAuth = () => {
  try {
    const savedToken = localStorage.getItem("app_jwt_token");
    const savedUser = localStorage.getItem("app_user");
    return {
      token: savedToken && savedUser ? savedToken : null,
      user: savedToken && savedUser ? JSON.parse(savedUser) : null,
    };
  } catch {
    localStorage.removeItem("app_jwt_token");
    localStorage.removeItem("app_user");
    return { token: null, user: null };
  }
};

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(readStoredAuth);
  const { user, token } = auth;

  const login = (newToken, newUser) => {
    localStorage.setItem("app_jwt_token", newToken);
    localStorage.setItem("app_user", JSON.stringify(newUser));
    setAuth({ token: newToken, user: newUser });
  };

  const logout = () => {
    localStorage.removeItem("app_jwt_token");
    localStorage.removeItem("app_user");
    setAuth({ token: null, user: null });
  };

  return (
    <AuthContext.Provider
      value={{ user, token, isAuthLoading: false, login, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}
