import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import Navbar from "../../components/finaltake/FinalTakeNavbar";

import { db } from "../../firebase/firebaseConfig";
import { doc, runTransaction, serverTimestamp } from "firebase/firestore";

const normalizeUsername = (raw) =>
  raw
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_")
    .replace(/[^a-z0-9_]/g, "");

export default function FinalTakeSignup() {
  const { signup } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const cleanUsername = normalizeUsername(username);

    if (!cleanUsername || cleanUsername.length < 3) {
      setError("Username must be at least 3 characters.");
      return;
    }

    setLoading(true);

    try {
      // 1️⃣ Firebase Auth
      const cred = await signup(email, password);

      if (!cred?.user?.uid) {
        throw new Error("AUTH_FAILED");
      }

      const uid = cred.user.uid;

      // 2️⃣ Atomic username claim + profile creation
      await runTransaction(db, async (tx) => {
        const usernameRef = doc(db, "usernames", cleanUsername);
        const usernameSnap = await tx.get(usernameRef);

        if (usernameSnap.exists()) {
          throw new Error("USERNAME_TAKEN");
        }

        tx.set(usernameRef, { uid });

        tx.set(doc(db, "users", uid), {
          username: cleanUsername,
          email: cred.user.email,
          role: "user",
          createdAt: serverTimestamp(),
        });
      });

      navigate("/finaltake");
    } catch (err) {
      console.error(err);

      if (err.message === "USERNAME_TAKEN") {
        setError("That username is already taken.");
      } else if (err.message === "AUTH_FAILED") {
        setError("Authentication failed. Please try again.");
      } else if (err.code === "auth/email-already-in-use") {
        setError("Email already in use.");
      } else if (err.code === "auth/weak-password") {
        setError("Password must be at least 6 characters.");
      } else {
        setError("Signup failed. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0b0b1a] text-white">
      <Navbar />

      <div className="pt-32 flex justify-center px-6">
        <form
          onSubmit={handleSubmit}
          className="w-full max-w-md bg-indigo-950 border border-indigo-700 rounded-xl p-8"
        >
          <h1 className="text-3xl font-bold text-yellow-400 mb-6">
            Sign Up
          </h1>

          {error && <div className="mb-4 text-red-400 text-sm">{error}</div>}

          <input
            type="text"
            placeholder="Username"
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full mb-4 px-4 py-3 rounded-lg bg-indigo-900 border border-indigo-600"
          />

          <input
            type="email"
            placeholder="Email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full mb-4 px-4 py-3 rounded-lg bg-indigo-900 border border-indigo-600"
          />

          <input
            type="password"
            placeholder="Password (min 6 chars)"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full mb-6 px-4 py-3 rounded-lg bg-indigo-900 border border-indigo-600"
          />

          <button
            disabled={loading}
            className="w-full py-3 rounded-lg bg-purple-600 hover:bg-purple-500 disabled:opacity-60"
          >
            {loading ? "Creating..." : "Create Account"}
          </button>

          <p className="mt-4 text-sm text-indigo-300">
            Already have an account?{" "}
            <Link to="/finaltake/login" className="text-yellow-400">
              Log in
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
