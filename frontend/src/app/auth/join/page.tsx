"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import toast from "react-hot-toast";
import { useAuthStore } from "@/hooks/useAuth";

export default function JoinPage() {
  const router = useRouter();
  const joinOrg = useAuthStore((s) => s.joinOrg);
  const [form, setForm] = useState({ email: "", password: "", name: "", invite_code: "" });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await joinOrg(form);
      toast.success("Joined organization!");
      router.push("/dashboard");
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Failed to join");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="bg-white p-8 rounded-xl shadow-sm border border-gray-200 w-full max-w-md">
        <h1 className="text-2xl font-semibold text-gray-900 mb-1">Join organization</h1>
        <p className="text-gray-500 text-sm mb-6">Enter the invite code from your admin.</p>

        <form onSubmit={handleSubmit} className="space-y-4">
          {[
            { key: "invite_code", label: "Invite code", type: "text", placeholder: "e.g. A3F9B2C1" },
            { key: "name", label: "Your name", type: "text", placeholder: "" },
            { key: "email", label: "Email", type: "email", placeholder: "" },
            { key: "password", label: "Password", type: "password", placeholder: "" },
          ].map(({ key, label, type, placeholder }) => (
            <div key={key}>
              <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
              <input
                type={type}
                required
                placeholder={placeholder}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                value={(form as any)[key]}
                onChange={(e) => setForm({ ...form, [key]: e.target.value })}
              />
            </div>
          ))}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-brand-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-brand-700 disabled:opacity-50"
          >
            {loading ? "Joining..." : "Join organization"}
          </button>
        </form>

        <p className="mt-4 text-sm text-gray-500 text-center">
          <Link href="/auth/login" className="text-brand-600 hover:underline">Back to sign in</Link>
        </p>
      </div>
    </div>
  );
}
