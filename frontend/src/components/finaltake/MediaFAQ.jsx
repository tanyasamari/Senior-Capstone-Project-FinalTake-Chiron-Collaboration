export default function MediaFAQ({ isOpen, onClose }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50">
      <div className="bg-indigo-950 rounded-lg shadow-lg max-w-lg w-full mx-4">

        {/* Close button */}
        <div className="flex justify-end p-4">
          <button
            onClick={onClose}
            className="bottom-6 right-6 bg-white-900 text-indigo-800 px-5 py-2 rounded-full shadow-lg hover:bg-indigo-700 transition"
          >
            ✕
          </button>
        </div>

        {/* Content */}
        <div className="px-6 pb-6 text-indigo-200">
          <h2 className="text-2xl font-bold">
            Media Details
          </h2>

          <div className="mb-4">
            <h4 className="font-semibold text-yellow-400 mb-2">
              📖 About This Page
            </h4>
            <p className="text-sm">
              This page shows detailed information about the media including
              ratings, description, tags, and user reviews.
            </p>
          </div>

          <hr className="border-indigo-700 my-3" />

          <div className="mb-4">
            <h4 className="font-semibold text-yellow-400 mb-2">
              ⭐ Ratings & Reviews
            </h4>
            <p className="text-sm">
              See the average rating and read what other users think about
              this media. You can also write your own review.
            </p>
          </div>

          <hr className="border-indigo-700 my-3" />

          <div>
            <h4 className="font-semibold text-yellow-400 mb-1">
              🏷️ Tags
            </h4>
            <p className="text-sm">
              Browse tags to understand themes and genres. Click on tags
              to find similar content.
            </p>
          </div>
        </div>

      </div>
    </div>
  );
}
