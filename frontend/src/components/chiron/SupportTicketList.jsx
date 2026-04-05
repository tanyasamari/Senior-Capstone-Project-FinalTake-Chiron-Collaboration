// get ticket from parent function in Support Page
import { useAuth } from "../../context/AuthContext";
import { db } from "../../firebase/firebaseConfig";
import { collection, query, where, orderBy, onSnapshot } from "firebase/firestore";
import { useState } from "react";
import { useEffect } from "react";

export default function SupportTicketList() {
  const [tickets, setTickets] = useState([]);
  const { user } = useAuth();

  useEffect(() => {
    if (!user) return;
    // get all support tickets based on current user's uid
    const ticketsRef = collection(db, "support_tickets");

    const q = query(ticketsRef, where("userId", "==", user.uid), orderBy("createdAt", "desc"));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetchedTickets = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      console.log(fetchedTickets);
      setTickets(fetchedTickets);
    });

    return () => unsubscribe();
  }, [user]);

  if (tickets.length === 0) {
    return (
      <div className="text-gray-500 italic ml-6">No support tickets yet. Submit one above!</div>
    );
  }

  return (
    <div className="space-y-4">
      {tickets.map((ticket) => (
        <div
          key={ticket.id}
          className="bg-white p-4 rounded-lg shadow-md border border-gray-200 ml-6 mr-6"
        >
          <div className="flex justify-between items-center mb-2">
            <h3 className="text-lg font-semibold text-gray-800">{ticket.title}</h3>
            <span
              className={`text-sm font-medium px-2 py-1 rounded ${
                ticket.status === "Open"
                  ? "bg-green-100 text-green-700"
                  : "bg-orange-100 text-orange-700"
              }`}
            >
              {ticket.status}
            </span>
          </div>
          <p className="text-gray-600 text-sm mb-2">
            <strong>Category:</strong> {ticket.category}
          </p>
          <p className="text-gray-700">{ticket.description}</p>
          <p className="text-gray-400 text-xs mt-2">
            Submitted on{" "}
            {ticket.createdAt instanceof Date
              ? ticket.createdAt.toLocaleString()
              : ticket.createdAt?.seconds
                ? new Date(ticket.createdAt.seconds * 1000).toLocaleString()
                : "Unknown date"}
          </p>
        </div>
      ))}
    </div>
  );
}
