import Sidebar from "../../components/chiron/Sidebar";
import UserProfileDropdown from "../../components/chiron/UserProfileDropdown";
import SupportTicketForm from "../../components/chiron/SupportTicketForm";
import SupportTicketList from "../../components/chiron/SupportTicketList";

function SupportPage() {
  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />

      <main className="flex-1 flex flex-col overflow-y-auto">
        <header className="flex justify-between items-center bg-white px-6 py-4">
          <h1 className="text-2xl font-semibold">Support</h1>
          <UserProfileDropdown />
        </header>

        {/* Ticket submission form */}
        <SupportTicketForm />

        {/* Ticket list (fetches directly from Firestore) */}
        <SupportTicketList />
      </main>
    </div>
  );
}

export default SupportPage;
