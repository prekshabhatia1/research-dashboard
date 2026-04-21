import { create } from "zustand";
import { persist } from "zustand/middleware";
import api from "@/lib/api";

interface AuthState {
  token: string | null;
  user: any | null;
  login: (email: string, password: string) => Promise<void>;
  signup: (data: any) => Promise<void>;
  joinOrg: (data: any) => Promise<void>;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,

      login: async (email, password) => {
        const res = await api.post("/api/auth/login", { email, password });
        localStorage.setItem("token", res.data.access_token);
        set({ token: res.data.access_token, user: res.data.user });
      },

      signup: async (data) => {
        const res = await api.post("/api/auth/signup", data);
        localStorage.setItem("token", res.data.access_token);
        set({ token: res.data.access_token, user: res.data.user });
      },

      joinOrg: async (data) => {
        const res = await api.post("/api/auth/join", data);
        localStorage.setItem("token", res.data.access_token);
        set({ token: res.data.access_token, user: res.data.user });
      },

      logout: () => {
        localStorage.removeItem("token");
        set({ token: null, user: null });
      },
    }),
    { name: "auth-store" }
  )
);
