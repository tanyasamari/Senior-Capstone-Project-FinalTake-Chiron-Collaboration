import React, { useState } from "react";
import { getAuth, signOut } from "firebase/auth";
import Sidebar from "../../components/chiron/Sidebar";
import { useAuth } from "../../context/AuthContext";
import { useNavigate } from "react-router-dom";
import { Link } from "react-router-dom";
import UserNotificationsUI from "../../pages/chiron/UserNotifications";

function UserProfileChoicesUI() {
  const navigate = useNavigate();
  const user = useAuth();

  const performLogout = async () => {
    const auth = getAuth();
    await signOut(auth);

    navigate("/login");
  };

  const showNotifications = () => {
    navigate("/usernotifications");
  };

  return (
    <div className="flex min-h-screen bg-gray-50">
      {/* Reusable Sidebar */}
      <Sidebar />

      {/* Employee Management Options */}
      <div className="space-y-3">
        <div className="flex justify-between items-center bg-white shadow-sm rounded-md px-4 py-3 hover:shadow-md transition">
          <div>
            <img className="w-25 h-25 mr-5 object-contain" src="/images/userblue.png" />
            <p className="text-sm text-gray-600 font-semibold text-right">
              {user?.displayName || "Guest"}
            </p>
            <h2 className="text-sm text-gray-400 font-semibold text-right">Administrator</h2>

            <div className="text-center">
              <button className="w-xs h-20 mt-3 bg-gray-100 text-gray-500 font-semibold py-1 px-3 rounded-lg shadow hover:bg-yellow-500 transition  cursor-pointer">
                View Profile
              </button>
            </div>

            <div className="text-center">
              <button className="w-xs  h-20 mt-3 bg-gray-100 text-gray-500 font-semibold py-1 px-3 rounded-lg shadow hover:bg-yellow-500 transition  cursor-pointer">
                Edit Profile
              </button>
            </div>

            <div className="text-center">
              <button className="w-xs  h-20 mt-3 bg-gray-100 text-gray-500 font-semibold py-1 px-3 rounded-lg shadow hover:bg-yellow-500 transition  cursor-pointer">
                Account Settings
              </button>
            </div>

            <div className="text-center">
              <button
                onClick={showNotifications}
                className="w-xs h-20 mt-3 bg-gray-100 text-gray-500 font-semibold py-1 px-3 rounded-lg shadow hover:bg-yellow-500 transition  cursor-pointer"
              >
                Notifications
              </button>
            </div>

            <div className="text-center">
              <button className="w-xs h-20 mt-3 bg-gray-100 text-gray-500 font-semibold py-1 px-3 rounded-lg shadow hover:bg-yellow-500 transition  cursor-pointer">
                Support
              </button>
            </div>

            <div className="text-center">
              <button
                onClick={performLogout}
                className="mt-3 bg-yellow-400 text-gray-900 font-semibold py-1 px-3 rounded-lg shadow hover:bg-yellow-500 transition  cursor-pointer"
              >
                Log Out
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default UserProfileChoicesUI;
