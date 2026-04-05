import React, { useState, useEffect } from "react";
import { getAuth } from "firebase/auth";
import { collection, onSnapshot, query } from "firebase/firestore";
import { db } from "../../firebase/firebaseConfig";

import Sidebar from "../../components/chiron/Sidebar";
import UserProfileDropdown from "../../components/chiron/UserProfileDropdown";

function AboutPageUI() {
  const auth = getAuth();
  const user = auth.currentUser;

  const [aboutInfo, setAboutInfo] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    // Initialize Firestore query
    const q = query(collection(db, "about"));

    // Subscribe to Firestore updates
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const data = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));
        setAboutInfo(data);
      },
      (err) => {
        console.error("Firestore listener failed:", err);
        setError("Failed to load About information.");
      }
    );

    // Cleanup listener
    return () => unsubscribe();
  }, []);

  // Error UI
  if (error) {
    return (
      <div className="flex min-h-screen bg-gray-50">
        <Sidebar />
        <main className="flex-1 p-6">
          <header className="flex justify-between items-center bg-white shadow px-6 py-4">
            <h1 className="text-2xl font-semibold">About</h1>
            <UserProfileDropdown user={user} />
          </header>

          <div className="p-4 text-center text-red-500">{error}</div>
        </main>
      </div>
    );
  }

  // Empty State UI
  if (aboutInfo.length === 0) {
    return (
      <div className="flex min-h-screen bg-gray-50">
        <Sidebar />

        <main className="flex-1 p-6">
          {/* Header */}
          <header className="flex justify-between items-center bg-white shadow px-6 py-4">
            <h1 className="text-2xl font-semibold">About</h1>
            <UserProfileDropdown user={user} />
          </header>

          <h2 className="p-4 text-center text-gray-500">
            Information about Chiron is not available.
          </h2>
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />

      <main className="flex-1 flex flex-col overflow-y-auto">
        <header className="flex justify-between items-center bg-white shadow px-6 py-4">
          <h1 className="text-2xl font-semibold">About</h1>
          <UserProfileDropdown user={user} />
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 p-6">
          <div className="bg-white rounded-xl shadow p-6 flex flex-col">
            <div className="flex items-center mb-4">
              <img
                className="w-40 h-20 object-contain"
                src="/images/chiron/chiron.png" 
                alt="Chiron Logo"
              />
            </div>

            {aboutInfo.map((row) => (
              <div key={row.id} className="flex gap-10 p-2">
                <div className="flex flex-col gap-4">
                  <label className="block text-gray-700 font-medium">Version</label>
                  <label className="block text-gray-700 font-medium">Year</label>
                  <label className="block text-gray-700 font-medium">Copyright</label>
                  <label className="block text-gray-700 font-medium">Information</label>
                </div>

                <div className="flex flex-col gap-4">
                  <label className="text-gray-600">{row.version}</label>
                  <label className="text-gray-600">{row.year_published}</label>
                  <label className="text-gray-600">{row.copyright}</label>
                  <label className="text-gray-600">{row.about}</label>
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}

export default AboutPageUI;
