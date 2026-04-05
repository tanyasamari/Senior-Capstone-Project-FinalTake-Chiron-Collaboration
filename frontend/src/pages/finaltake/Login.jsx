import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import Navbar from "../../components/finaltake/FinalTakeNavbar";

export default function FinalTakeLogin() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [showResetLink, setShowResetLink] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    try {
      await login(email, password);
      navigate("/finaltake/home");
    } catch (err) {
      console.error("Login error:", err);
      // setError("Invalid email or password");

      if (err.code === "auth/user-not-found") {
        setError("No account found with this email. Please sign up.");

      } else if (err.code === "auth/invalid-credential") {
        setError("Incorrect password. Please try again.");
        setShowResetLink(true);

      } else if (err.code === "auth/too-many-requests") {
        setError("Too many login attempts. Please try again later.");
        setShowResetLink(true);

      } else {
        setError("Failed to log in. Please check your credentials and try again.");
      }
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
            Log In
          </h1>

          {/* {error && <div className="mb-4 text-red-400 text-sm">{error}</div>} */}
          {error && <p className="text-red-500 text-sm mb-4">{error}</p>}
          {showResetLink && (
          <p className="mt-2 text-sm text-blue-600">
              <Link to="/finaltake/resetpassword" className="underline">
                  Forgot Password?
              </Link>
          </p>
          )}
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
            placeholder="Password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full mb-6 px-4 py-3 rounded-lg bg-indigo-900 border border-indigo-600"
          />

          <button className="w-full py-3 rounded-lg bg-purple-600 hover:bg-purple-500">
            Log In
          </button>

          <p className="mt-4 text-sm text-indigo-300">
            Don’t have an account?{" "}
            <Link to="/finaltake/signup" className="text-yellow-400">
              Sign up
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
