import { useState } from "react";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { getStorage, ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { db } from "../../firebase/firebaseConfig";
import { useAuth } from "../../context/AuthContext";
import toast from "react-hot-toast";
import emailjs from "@emailjs/browser";

const employee = collection(db, "employees");
export default function SupportTicketForm({ onSubmit }) {
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Bug");
  const [description, setDescription] = useState("");
  const [attachments, setAttachments] = useState([]);
  const [loading, setLoading] = useState(false);
  const user = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title || !description) {
      return toast.error("Please fill out all fields");
    }
    setLoading(true);

    try {
      // set up ticket object for firestore submission
      const ticket = {
        title,
        category,
        description,
        attachments,
        status: "Open",
        createdAt: serverTimestamp(),
      };

      await submitTicketToFirestore(ticket);

      if (onSubmit) onSubmit(ticket);

      toast.success("Support ticket submitted successfully!");

      //reset form
      setTitle("");
      setCategory("Bug");
      setDescription("");
      setAttachments([]);
    } catch (err) {
      console.error("Error submitting ticket:", err);
      toast.error("Failed to submit ticket.");
    } finally {
      setLoading(false);
    }
  };

  const submitTicketToFirestore = async (ticket) => {
    if (!user) {
      console.error("No user logged in!");
      return;
    }

    try {
      const storage = getStorage();
      const attachmentsData = [];

      // Upload files first and collect download URLs
      for (let i = 0; i < ticket.attachments.length; i++) {
        const file = ticket.attachments[i];
        if (!file) continue;

        const storageRef = ref(storage, `ticket_attachments/${Date.now()}_${file.name}`);
        await uploadBytes(storageRef, file);
        const downloadURL = await getDownloadURL(storageRef);

        attachmentsData.push({
          fileName: file.name,
          downloadURL,
        });
      }

      // Add the ticket (with attachments included)
      const docRef = await addDoc(collection(db, "support_tickets"), {
        ...ticket,
        attachments: attachmentsData,
        userId: user.uid,
        email: user.email,
        createdAt: serverTimestamp(),
      });

      console.log("Ticket submitted successfully! Document ID:", docRef.id);

      // send email to developer if it's a question
      if (category == "Question" || category == "Feedback") {
        if (attachmentsData.length > 0) {
          toast.error("Please do not attach files for questions. Only text is allowed.");
          return;
        }
        await emailjs.send(
          "service_hp9ao4h",
          "template_r34f0uw",
          {
            email: user.email,
            uid: user.uid,
            title,
            description,
          },
          { publicKey: "SE2M7pe8LRANRMNtI" }
        );
        toast.success("Email notification sent!");
      }
    } catch (error) {
      console.error("Error submitting ticket:", error);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white p-6 rounded-xl shadow-lg mb-8 ml-6 mr-6 mt-6">
      <h2 className="text-xl font-semibold text-gray-800 mb-4">Create a Support Ticket</h2>

      {/* Title */}
      <div className="mb-4">
        <label className="block text-gray-700 font-medium mb-1">Title</label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-yellow-400"
          placeholder="Brief title for your issue..."
        />
      </div>

      {/* Category */}
      <div className="mb-4">
        <label className="block text-gray-700 font-medium mb-1">Category</label>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="w-small border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-yellow-400 cursor-pointer"
        >
          <option value="Bug">Bug</option>
          <option value="Question">Question</option>
          <option value="Feature Request">Feature Request</option>
          <option value="Feedback">Feedback</option>
        </select>
      </div>

      {/* Description */}
      <div className="mb-4">
        <label className="block text-gray-700 font-medium mb-1">Description</label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full border rounded-lg px-3 py-2 h-24 focus:outline-none focus:ring-2 focus:ring-yellow-400"
          placeholder="Describe your issue or question..."
        />
      </div>

      {/* File Upload */}
      <div className="mb-4">
        <label className="block text-gray-700 font-medium mb-1">Attachments (optional)</label>

        <div className="flex items-center gap-4">
          <input
            type="file"
            multiple
            id="file-upload"
            accept=".pdf,image/*"
            onChange={(e) => {
              const MAX_FILE_SIZE = 5 * 1024 * 1024;
              const MAX_FILES = 5;

              const newFiles = Array.from(e.target.files);

              // Check if adding these files would exceed the limit
              if (attachments.length + newFiles.length > MAX_FILES) {
                toast.error(`You can only upload up to ${MAX_FILES} files.`);
                return;
              }

              const validFiles = newFiles.filter((file) => {
                if (!(file.type.startsWith("image/") || file.type === "application/pdf")) {
                  toast.error(
                    `${file.name} is not a supported file type. Please upload images or PDFs.`
                  );
                  return false;
                }
                if (file.size > MAX_FILE_SIZE) {
                  toast.error(`${file.name} exceeds 5 MB size limit.`);
                  return false;
                }
                return true;
              });

              setAttachments([...attachments, ...validFiles]);
            }}
            className="hidden"
          />

          <label
            htmlFor="file-upload"
            className="bg-yellow-400 text-gray-900 font-semibold px-4 py-2 rounded-lg shadow hover:bg-yellow-500 cursor-pointer transition"
          >
            Browse Files
          </label>

          {/* Display selected files */}
          {attachments.length > 0 && (
            <ul className="mt-2 text-sm text-gray-600 list-inside">
              {attachments.map((file, index) => (
                <li key={index} className="flex items-center justify-between">
                  <span>{file.name}</span>
                  <button
                    type="button"
                    className="ml-2 text-red-500 hover:text-red-700 font-semibold"
                    onClick={() => setAttachments(attachments.filter((_, i) => i !== index))}
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Submit */}
      <button
        type="submit"
        disabled={loading}
        className={`bg-yellow-400 text-gray-900 font-semibold px-4 py-2 rounded-lg shadow hover:bg-yellow-500 transition cursor-pointer ${
          loading ? "opacity-70 cursor-not-allowed" : ""
        }`}
      >
        {loading ? "Submitting..." : "Submit Ticket"}
      </button>
    </form>
  );
}
