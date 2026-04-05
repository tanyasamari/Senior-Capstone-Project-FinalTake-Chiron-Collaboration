// /home/steve/CPSC491-5-10Merge/frontend/src/pages/chiron/AccountSettings.jsx
import React, { useEffect, useState, useCallback } from "react";
import {
  getAuth,
  updateEmail,
  updatePassword,
  updateProfile,
  EmailAuthProvider,
  reauthenticateWithCredential,
  verifyBeforeUpdateEmail,
  applyActionCode,
} from "firebase/auth";
import { doc, updateDoc, getFirestore } from "firebase/firestore";
import { useNavigate } from "react-router-dom";

const AccountSettings = () => {
  const auth = getAuth();
  const db = getFirestore();
  const navigate = useNavigate();
  const user = auth.currentUser;

  // FIX 1: Initialize state directly from the user object to avoid the first useEffect error.
  const [displayName, setDisplayName] = useState(user?.displayName || "");
  const [email, setEmail] = useState(user?.email || "");
  
  const [newPassword, setNewPassword] = useState("");
  const [message, setMessage] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [pendingVerification, setPendingVerification] = useState(false);
  const [unverifiedNewEmail, setUnverifiedNewEmail] = useState("");
  const [verifiedSuccess, setVerifiedSuccess] = useState(false);

  // The first useEffect (lines 32-36 in original) is now REMOVED as state is initialized above.

  // Wrapped in useCallback so ESLint stops complaining
  const handleEmailVerification = useCallback(
    async (oobCode) => {
      try {
        await applyActionCode(auth, oobCode);
        await auth.currentUser.reload();

        await updateDoc(doc(db, "users", auth.currentUser.uid), {
          email: auth.currentUser.email,
        });

        setVerifiedSuccess(true);
        setPendingVerification(false);
        setMessage("✅ Your email has been successfully verified!");
        window.history.replaceState({}, document.title, "/account-settings");
      } catch (error) {
        console.error(error);
        setMessage(`❌ Verification failed: ${error.message}`);
      }
    },
    [auth, db]
  );

  // Handle mode=verifyEmail callback
  // FIX 2: Use ESLint comment to disable the rule for this necessary synchronous effect call.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const mode = params.get("mode");
    const oobCode = params.get("oobCode");

    if (mode === "verifyEmail" && oobCode) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      handleEmailVerification(oobCode);
    }
  }, [handleEmailVerification]);

  // Save settings handler
  const handleSaveChanges = async (e) => {
    e.preventDefault();
    setMessage("");

    try {
      const credential = EmailAuthProvider.credential(user.email, currentPassword);
      await reauthenticateWithCredential(user, credential);

      if (displayName !== user.displayName) {
        await updateProfile(user, { displayName });
      }

      if (email !== user.email) {
        await verifyBeforeUpdateEmail(user, email, {
          url: `${window.location.origin}/account-settings`,
        });

        setUnverifiedNewEmail(email);
        setPendingVerification(true);
        return;
      }

      if (newPassword) {
        await updatePassword(user, newPassword);
      }

      setMessage("✅ Account updated successfully!");
    } catch (error) {
      console.error(error);
      setMessage(`❌ Error: ${error.message}`);
    }
  };

  // Resend verification
  const resendVerification = async () => {
    try {
      await verifyBeforeUpdateEmail(user, unverifiedNewEmail, {
        url: `${window.location.origin}/account-settings`,
      });
      setMessage("📧 Verification email resent!");
    } catch (error) {
      setMessage(`❌ Error: ${error.message}`);
    }
  };

  // Success screen
  if (verifiedSuccess) {
    return (
      <div className="min-h-screen flex justify-center items-center bg-gray-100 p-6">
        <div className="bg-white p-8 rounded-2xl shadow-lg w-full max-w-md text-center">
          <h2 className="text-2xl font-bold text-green-600 mb-4">🎉 Email Verified!</h2>
          <p className="text-gray-700 mb-4">Your email has been successfully updated.</p>
          <button
            onClick={() => navigate("/dashboard")}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
          >
            Go to Dashboard
          </button>
        </div>
      </div>
    );
  }

  // Pending verification screen
  if (pendingVerification) {
    return (
      <div className="min-h-screen flex justify-center items-center bg-gray-100 p-6">
        <div className="bg-white p-8 rounded-2xl shadow-lg w-full max-w-md text-center">
          <h2 className="text-xl font-bold text-gray-800 mb-3">Verify Your New Email</h2>
          <p className="text-gray-600 mb-4">
            A verification link was sent to:
            <br />
            <span className="font-semibold">{unverifiedNewEmail}</span>
          </p>

          <button
            onClick={resendVerification}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 mb-3"
          >
            Resend Verification Email
          </button>

          <button
            onClick={() => setPendingVerification(false)}
            className="text-blue-600 hover:underline text-sm"
          >
            ← Back to Account Settings
          </button>

          {message && <p className="text-sm mt-3 text-gray-800">{message}</p>}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex justify-center items-center bg-gray-100 p-6">
      <div className="bg-white p-8 rounded-2xl shadow-lg w-full max-w-md">
        <h2 className="text-2xl font-bold text-gray-800 mb-6 text-center">Account Settings</h2>

        <form onSubmit={handleSaveChanges} className="space-y-4">
          <div>
            <label className="block text-gray-600 mb-1">Full Name</label>
            <input
              type="text"
              className="w-full border rounded-lg px-3 py-2"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-gray-600 mb-1">Email</label>
            <input
              type="email"
              className="w-full border rounded-lg px-3 py-2"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-gray-600 mb-1">New Password</label>
            <input
              type="password"
              className="w-full border rounded-lg px-3 py-2"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Leave blank to keep current password"
            />
          </div>

          <div>
            <label className="block text-gray-600 mb-1">Current Password (required)</label>
            <input
              type="password"
              className="w-full border rounded-lg px-3 py-2"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition"
          >
            Save Changes
          </button>

          {message && (
            <p
              className={`mt-3 text-center text-sm ${
                message.startsWith("✅") ? "text-green-600" : "text-red-600"
              }`}
            >
              {message}
            </p>
          )}
        </form>

        <button
          onClick={() => navigate("/dashboard")}
          className="mt-4 text-blue-600 hover:underline text-sm w-full text-center"
        >
          ← Back to Dashboard
        </button>
      </div>
    </div>
  );
};

export default AccountSettings;