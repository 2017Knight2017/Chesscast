"use client";

import { useState, SubmitEvent } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/use_auth";
import { authenticateAction } from "@/actions/auth_actions";

export function LoginForm({ isRegister }: { isRegister: boolean }) {
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const router = useRouter();
  const { refetch } = useAuth();

  const handleSubmit = async (e: SubmitEvent) => {
    console.log("[login_form.tsx:handleSubmit]", { isRegister, username });
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    if (confirmPassword && password !== confirmPassword) {
      setError("Passwords do not match.");
      setIsLoading(false);
      return;
    }

    try {
      const result = await authenticateAction(
        isRegister ? "register" : "login",
        isRegister ? { email, username, password } : { username, password },
      );

      if (!result.success || !result.user) {
        setError(result.message ?? "Authentication failed");
        return;
      }

      await refetch();

      router.push("/member/" + encodeURIComponent(result.user.username));
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setIsLoading(false);
    }
  };
  return (
    <div className="bg-white bg-opacity-90 backdrop-blur-sm rounded-lg shadow-lg p-8 w-full max-w-md">
      <h2 className="text-2xl font-serif font-bold text-center mb-6 text-[#5d4037]">
        {isRegister ? "Register" : "Login"}
      </h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="username"
            className="block text-sm font-medium text-[#5d4037] mb-1"
          >
            Username
          </label>
          <input
            type="text"
            id="username"
            name="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full px-3 py-2 border border-[#5d4037] rounded-md focus:outline-none focus:ring-2 focus:ring-[#8d6e63]"
          />
        </div>
        {isRegister && (
          <div>
            <label
              htmlFor="email"
              className="block text-sm font-medium text-[#5d4037] mb-1"
            >
              Email
            </label>
            <input
              type="email"
              id="email"
              name="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 border border-[#5d4037] rounded-md focus:outline-none focus:ring-2 focus:ring-[#8d6e63]"
            />
          </div>
        )}
        <div>
          <label
            htmlFor="password"
            className="block text-sm font-medium text-[#5d4037] mb-1"
          >
            Password
          </label>
          <input
            type="password"
            id="password"
            name="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-3 py-2 border border-[#5d4037] rounded-md focus:outline-none focus:ring-2 focus:ring-[#8d6e63]"
          />
        </div>
        {isRegister && (
          <div>
            <label
              htmlFor="confirmPassword"
              className="block text-sm font-medium text-[#5d4037] mb-1"
            >
              Confirm password
            </label>
            <input
              type="password"
              id="confirmPassword"
              name="confirmPassword"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full px-3 py-2 border border-[#5d4037] rounded-md focus:outline-none focus:ring-2 focus:ring-[#8d6e63]"
            />
          </div>
        )}
        <button
          type="submit"
          disabled={isLoading}
          className="w-full py-2 bg-[#5d4037] text-white font-semibold rounded-md hover:bg-[#8d6e63] focus:outline-none focus:ring-2 focus:ring-[#8d6e63]"
        >
          {isRegister ? "Register" : "Login"}
        </button>
        {error && <div className="text-red-500 text-sm mt-2">{error}</div>}
        {isLoading && (
          <div className="text-gray-500 text-sm mt-2">Loading...</div>
        )}
      </form>
      {!isRegister && (
        <p className="text-sm text-center text-[#5d4037] mt-4">
          Have no account yet?{" "}
          <a href="/register" className="text-[#5d4037] hover:underline">
            Register
          </a>
        </p>
      )}
    </div>
  );
}
