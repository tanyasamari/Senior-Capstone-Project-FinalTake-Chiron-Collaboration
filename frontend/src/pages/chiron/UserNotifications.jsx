import React, { useState, useEffect } from "react";
import { getAuth, signOut } from "firebase/auth";
import { useNavigate } from "react-router-dom";
import Sidebar from "../../components/chiron/Sidebar";
import UserProfileDropdown from "../../components/chiron/UserProfileDropdown";

import { collection, doc, deleteDoc, query, where, onSnapshot } from "firebase/firestore";
import { db } from "../../firebase/firebaseConfig";

function UserNotificationsUI() {
  const auth = getAuth();
  // State for user authentication details
  const [user, setUser] = useState(null);
  const navigate = useNavigate();

  // State for notifications and loading status
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Helper function to format Firebase Timestamps
  const formatFirebaseTimestamp = (timestamp) => {
    if (!timestamp) return "Date not found!";
    const date = timestamp.toDate();
    return date.toLocaleString();
  };

  // Auth State Effect
  // Listens for authentication changes and redirects if user logs out.
  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user) => {
      if (user) {
        setUser(user);
      } else {
        navigate("/login");
      }
    });
    return unsubscribe;
  }, [auth, navigate]);

  // Safely get the current authenticated user's email
  const currentUserEmail = user?.email;

  const handleLogout = async () => {
    await signOut(auth);
    navigate("/login");
  };

  // Function to delete a notice from Firestore
  const deleteNoticeFromFirestore = async (noticeId) => {
    try {
      const deleteRef = doc(db, "user_notifications", noticeId);
      await deleteDoc(deleteRef);
    } catch (error) {
      console.error("Error deleting User Notifications: ", error);
      throw error;
    }
  };

  // Handler for deleting a notification
  const handleDelete = async (noticeId) => {
    try {
      await deleteNoticeFromFirestore(noticeId);
    } catch (error) {
      console.error("Error deleting User Notifications: ", error);
    }
  };

  // Firestore Listener Effect
  // Sets up the real-time Firestore listener for notifications specific to the user.
  useEffect(() => {
    if (!currentUserEmail) {
      // If no user email, just return. Initial loading state of 'true' is preserved.
      return; 
    }

    try {
      // Create the query filtered by the current user's email
      const q = query(collection(db, "user_notifications"), where("noticeFor", "==", currentUserEmail));

      // Set up the real-time listener
      const unsubscribe = onSnapshot(q, (querySnapshot) => {
        const fetchedNotifications = [];
        querySnapshot.forEach((doc) => {
          fetchedNotifications.push({ id: doc.id, ...doc.data() });
        });

        setNotifications(fetchedNotifications);
        setLoading(false); // State change inside safe async callback
      }, (err) => {
        // Asynchronous error handler from Firestore
        console.error("Failed to load User Notifications: ", err);
        setError("Failed to load notifications.");
        setLoading(false); // State change inside safe async callback
      });

      // Returns the cleanup function provided by onSnapshot
      return () => unsubscribe(); 

    } catch (error) {
      // FIX: Removed synchronous state calls (setError, setLoading(false)) 
      // to avoid cascading renders. We only log the error here.
      console.error("Synchronous failure setting up listener: ", error); 
    }
  }, [currentUserEmail]); // Dependency array now correctly includes currentUserEmail

  // Render Logic

  if (loading) {
    return <div className="flex justify-center items-center min-h-screen">Loading notifications...</div>;
  }

  if (error) {
    return <div className="p-4 text-center text-red-500">{error}</div>;
  }

  // Render for no notifications
  if (notifications.length === 0) {
    return (
      <div className="flex min-h-screen bg-gray-50">
        <Sidebar />

        <main className="flex-1 flex flex-col overflow-y-auto">
          <header className="flex justify-between items-center bg-white px-6 py-4">
            <h1 className="text-2xl font-semibold text-gray-800">User Notifications</h1>
            <UserProfileDropdown />
          </header>

          <h2 className="p-4 text-center text-gray-500">
            Currently you have **no User Notifications**.
          </h2>
        </main>
      </div>
    );
  }

  // Main rendering of notifications table
  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />

      <main className="flex-1 flex flex-col overflow-y-auto">
        <header className="flex justify-between items-center bg-white px-6 py-4">
          <h1 className="text-2xl font-semibold text-gray-800">User Notifications</h1>
          <UserProfileDropdown user={user} />
        </header>

        <div className="overflow-x-auto p-4">
          <div className="bg-white rounded-md shadow">
            <table className="min-w-full text-sm text-left border-collapse">
              <thead>
                <tr className="bg-gray-100">
                  <th className="py-2 px-4 border-b text-left">From</th>
                  <th className="py-2 px-4 border-b text-left">When</th>
                  <th className="py-2 px-4 border-b text-left">Type</th>
                  <th className="py-2 px-4 border-b text-left">Notification</th>
                  <th className="py-2 px-4 border-b text-left">Action</th>
                </tr>
              </thead>
              <tbody>
                {notifications.map((row) => (
                  <tr key={row.id} className="hover:bg-gray-50">
                    <td className="py-2 px-4 border-b">{row.noticeFrom}</td>
                    <td className="py-2 px-4 border-b">
                      {formatFirebaseTimestamp(row.noticeDateTime)}
                    </td>
                    <td className="py-2 px-4 border-b">{row.noticeType}</td>
                    <td className="py-2 px-4 border-b">{row.noticeInfo}</td>
                    <td className="py-2 px-4 border-b">
                      <button
                        onClick={() => handleDelete(row.id)}
                        className="bg-red-500 text-white font-semibold py-1 px-3 rounded-lg shadow hover:bg-red-600 transition cursor-pointer"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}

export default UserNotificationsUI;