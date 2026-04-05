// ManagementPage.js
import { useEffect, useState } from "react";
import { collection, onSnapshot, updateDoc, doc, deleteDoc } from "firebase/firestore";
import { db } from "../../firebase/firebaseConfig";
import { useAuth } from "../../context/AuthContext";
import EmployeeInviteModal from "../../components/chiron/EmployeeInviteModal";
import Sidebar from "../../components/chiron/Sidebar";
import UserProfileDropdown from "../../components/chiron/UserProfileDropdown";
import DeleteConfirmation from "../../components/chiron/DeleteConfirmationModal";
import EditEmployeeModal from "../../components/chiron/EditEmployeeModal";

function ManagementPage() {
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(false);
  const [employees, setEmployees] = useState([]);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [error, setError] = useState(null);
  const { user, claims, loading } = useAuth();

  // load in employees
  useEffect(() => {
    if (loading) return;
    // get user role and orgId
    if (!user || !claims?.orgId) {
      console.warn("No user or orgId available");
      return;
    }

    console.log("Org ID available:", claims.orgId);
    console.log("role available:", claims.role);

    // all employees of admin org
    const employeesRef = collection(db, `organizations/${claims.orgId}/employees`);
    const unsubscribe = onSnapshot(employeesRef, (snapshot) => {
      const empList = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
      setEmployees(empList);
    });

    return () => unsubscribe();
  }, [loading, user, claims]);

  // Open edit modal
  const handleEditClick = (emp) => {
    setEditingEmployee(emp);
    setIsEditOpen(true);
  };

  //edit function
  const handleEdit = async (id, newRole, newDepartment) => {
    if (!claims?.orgId) return;
    try {
      const empRef = doc(db, `organizations/${claims.orgId}/employees/${id}`);
      await updateDoc(empRef, {
        role: newRole.trim(),
        department: newDepartment.trim(),
      });
      console.log(`Updated employee ${id}: role=${newRole}, department=${newDepartment}`);
    } catch (err) {
      console.error("Error updating employee:", err);
      setError("Failed to update employee");
    }
  };

  // Open delete confirmation modal
  const handleDeleteClick = (empId) => {
    setSelectedEmployee(empId);
    setIsDeleteOpen(true);
  };

  // Confirm delete and remove from db
  const handleConfirmDelete = async () => {
    if (!claims?.orgId || !selectedEmployee) return;
    try {
      const empRef = doc(db, `organizations/${claims.orgId}/employees/${selectedEmployee}`);
      await deleteDoc(empRef);
      console.log(`Deleted employee ${selectedEmployee}`);
    } catch (err) {
      console.error("Error deleting employee:", err);
      setError("Failed to delete employee");
    } finally {
      setIsDeleteOpen(false);
      setSelectedEmployee(null);
    }
  };

  // show this while claims are loading in
  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen text-gray-600">
        Loading user data...
      </div>
    );
  }

  if (error) {
    return <div className="flex justify-center items-center h-screen text-red-500">{error}</div>;
  }

  // only let admins view this page, else let user know to navigate to another page
  if (!claims || claims.role !== "admin") {
    return (
      <div className="flex min-h-screen bg-gray-50">
        <Sidebar />
        <div className="flex-1 p-8 text-left">
          <h1 className="text-2xl font-bold text-red-600">Access Denied</h1>
          <p className="text-gray-600 mt-2">
            This page is only available to administrators. Please return to another page.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-gray-50">
      {/* Sidebar */}
      <Sidebar />
      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-y-auto">
        {/* Header */}
        <header className="flex justify-between items-center bg-white px-6 py-4">
          <h1 className="text-2xl font-semibold text-gray-800">Employee Management</h1>
          <UserProfileDropdown />
        </header>
        {/* Content */}
        {/* Show message if there is no employee, else show the table of employees along with options */}
        {employees.length === 0 ? (
          <div className="text-center text-gray-500">
            <p className="mb-4">There are no current employees.</p>
            <button
              onClick={() => setIsInviteOpen(true)}
              className="bg-yellow-400 text-gray-900 font-semibold py-1 px-3 mt-3 ml-3 rounded-lg shadow hover:bg-yellow-500 transition cursor-pointer"
            >
              Add Employee
            </button>
            <EmployeeInviteModal
              isOpen={isInviteOpen}
              onClose={() => setIsInviteOpen(false)}
              orgId={claims?.orgId}
            ></EmployeeInviteModal>
          </div>
        ) : (
          <>
            <div>
              <div className="flex justify-start mb-4">
                <button
                  onClick={() => setIsInviteOpen(true)}
                  className="bg-yellow-400 text-gray-900 font-semibold py-1 px-3 mt-3 ml-3 rounded-lg shadow hover:bg-yellow-500 transition cursor-pointer"
                >
                  Add Employee
                </button>
                <EmployeeInviteModal
                  isOpen={isInviteOpen}
                  onClose={() => setIsInviteOpen(false)}
                  orgId={claims?.orgId}
                ></EmployeeInviteModal>
              </div>
            </div>
            <div className="overflow-x-auto bg-white rounded-md shadow ml-3 mr-3">
              <table className="min-w-full text-sm text-left border-collapse">
                <thead className="bg-gray-100 text-gray-700 uppercase text-sm">
                  <tr>
                    <th className="px-6 py-3">Name</th>
                    <th className="px-6 py-3">Role</th>
                    <th className="px-6 py-3">Department</th>
                    <th className="px-6 py-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {employees.map((emp) => (
                    <tr key={emp.id} className="border-b hover:bg-gray-50 transition">
                      <td className="px-6 py-3">{emp.displayName}</td>
                      <td className="px-6 py-3">{emp.role}</td>
                      <td className="px-6 py-3">{emp.department}</td>
                      <td className="px-6 py-3 text-center space-x-2">
                        <button
                          onClick={() => handleEditClick(emp)}
                          className="px-3 py-1 text-sm bg-yellow-400 text-black rounded hover:bg-yellow-500 cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDeleteClick(emp.id)}
                          className="px-3 py-1 text-sm bg-red-500 text-white rounded hover:bg-red-600 cursor-pointer"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
        <DeleteConfirmation
          isOpen={isDeleteOpen}
          onClose={() => setIsDeleteOpen(false)}
          onConfirm={handleConfirmDelete}
        />
        <EditEmployeeModal
          isOpen={isEditOpen}
          onClose={() => setIsEditOpen(false)}
          employee={editingEmployee}
          onSave={(newRole, newDepartment) => {
            handleEdit(editingEmployee.id, newRole, newDepartment);
            setIsEditOpen(false);
          }}
        />
      </main>
    </div>
  );
}

export default ManagementPage;
