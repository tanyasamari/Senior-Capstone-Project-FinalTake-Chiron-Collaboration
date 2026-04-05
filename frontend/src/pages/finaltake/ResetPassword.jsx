import { useState } from "react";
import { getAuth, sendPasswordResetEmail, fetchSignInMethodsForEmail } from "firebase/auth";
import { Link } from "react-router-dom";

export default function ResetPassword() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const auth = getAuth();

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");

    try {
        // const methods = await fetchSignInMethodsForEmail(auth, email);
        // if (methods.length === 0) {
        //     setError("No account found with this email.");
        //     return;
        // }
        
      await sendPasswordResetEmail(auth, email);
      setMessage("Password reset email sent! Please check your inbox.");
      setError("");

    } catch (err) {
      console.error("Error sending password reset email:", err);
      if (err.code === "auth/invalid-email") {
        setError("Invalid email address. Please check and try again.");
      }
       else {
        setError("Failed to send password reset email. Please try again.");
     }
    }
  };
    return (
        <div className="min-h-screen bg-[#0b0b1a] text-white flex items-center justify-center px-6">
          <div className="w-full max-w-md bg-indigo-950 border border-indigo-700 rounded-xl p-8">
            <h1 className="text-3xl font-bold text-yellow-400 mb-6 text-center">
            Reset Password
            </h1>
            
            <p className="mb-4 text-white-700">
              Enter your email address below, we'll send you a link to reset your password.
            </p>
            {message && <p className="text-green-500 text-sm mb-4">{message}</p>}
            {error && <p className="text-red-500 text-sm mb-4">{error}</p>}

            <form onSubmit={handleResetPassword} className="space-y-4">
                <div>
                    <label className="block text-white-700">
                    Email
                    </label>
                    <input
                      type="email"
                      value={email}
                      className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 text-black"
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      placeholder="you@example.com"
                    />
                </div>

                <button type="submit" className="w-full py-3 rounded-lg bg-purple-600 hover:bg-purple-500">
                    Send Reset Link
                </button>
            </form>

            <p className="mt-4 text-center text-sm text-gray-600">
              <Link to="/finaltake/login" className="text-yellow-600 underline">
              Back to Login
              </Link>
            </p>
        </div>
    </div>
    );
}