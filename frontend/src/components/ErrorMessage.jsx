import { motion, AnimatePresence } from 'framer-motion';
import { HiOutlineExclamationCircle, HiOutlineX } from 'react-icons/hi';

export default function ErrorMessage({ message, onDismiss }) {
  return (
    <AnimatePresence>
      {message && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.2 }}
          className="flex items-start gap-3 p-4 rounded-xl bg-red-500/5 border border-red-500/15"
          id="error-message"
        >
          <HiOutlineExclamationCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-red-300 flex-1">{message}</p>
          {onDismiss && (
            <button
              onClick={onDismiss}
              className="text-red-400/60 hover:text-red-400 transition-colors"
              aria-label="Dismiss error"
            >
              <HiOutlineX className="w-4 h-4" />
            </button>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
