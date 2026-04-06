import { motion } from 'framer-motion';
import { HiOutlineTrash, HiOutlineClock, HiOutlineCheckCircle } from 'react-icons/hi';
import ProgressBar from '../components/ProgressBar';
import PlatformIcon from '../components/PlatformIcon';
import useStore from '../store/useStore';

export default function Dashboard() {
  const history = useStore((s) => s.history);
  const clearHistory = useStore((s) => s.clearHistory);
  const activeDownloads = useStore((s) => s.activeDownloads);

  const activeList = Object.values(activeDownloads);

  return (
    <div className="container-main py-10 sm:py-16 space-y-10" id="dashboard-page">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <h1 className="text-2xl sm:text-3xl font-bold text-white">Dashboard</h1>
        <p className="mt-2 text-neutral-400 text-sm">
          Track your downloads and view history.
        </p>
      </motion.div>

      {/* ----------------------------------------------------------------
          Active Downloads
          ---------------------------------------------------------------- */}
      {activeList.length > 0 && (
        <motion.section
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="space-y-4"
          id="active-downloads"
        >
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-accent animate-pulse" />
            <h2 className="text-lg font-semibold text-white">Active Downloads</h2>
          </div>

          <div className="space-y-3">
            {activeList.map((dl) => (
              <ProgressBar
                key={dl.download_id}
                percentage={dl.percentage}
                status={dl.status}
                speed={dl.speed}
                eta={dl.eta}
                title={dl.title}
                quality={dl.quality}
              />
            ))}
          </div>
        </motion.section>
      )}

      {/* ----------------------------------------------------------------
          Download History
          ---------------------------------------------------------------- */}
      <section id="download-history">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-white flex items-center gap-2">
            <HiOutlineClock className="w-5 h-5 text-neutral-500" />
            Download History
          </h2>

          {history.length > 0 && (
            <motion.button
              onClick={clearHistory}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="btn-secondary text-xs"
              id="clear-history-btn"
            >
              <HiOutlineTrash className="w-3.5 h-3.5" />
              Clear All
            </motion.button>
          )}
        </div>

        {history.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="card p-12 text-center"
          >
            <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-surface-light border border-border flex items-center justify-center">
              <HiOutlineClock className="w-7 h-7 text-neutral-600" />
            </div>
            <h3 className="text-sm font-medium text-neutral-400 mb-1">
              No downloads yet
            </h3>
            <p className="text-xs text-neutral-600">
              Your download history will appear here.
            </p>
          </motion.div>
        ) : (
          <div className="space-y-2">
            {history.map((item, index) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.04, duration: 0.3 }}
                className="card-hover p-4"
              >
                <div className="flex items-center gap-4">
                  {/* Thumbnail */}
                  <div className="w-16 h-12 rounded-lg bg-neutral-900 overflow-hidden flex-shrink-0">
                    {item.thumbnail ? (
                      <img
                        src={item.thumbnail}
                        alt=""
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-neutral-700 text-xs">
                        —
                      </div>
                    )}
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-white truncate">
                      {item.title}
                    </p>
                    <div className="flex items-center gap-3 mt-1">
                      <PlatformIcon platform={item.platform} size="sm" />
                      <span className="text-xs text-neutral-500">
                        {item.quality} · {item.type}
                      </span>
                    </div>
                  </div>

                  {/* Status */}
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <HiOutlineCheckCircle className="w-4 h-4 text-emerald-500" />
                    <span className="text-xs text-emerald-400 font-medium">
                      Completed
                    </span>
                  </div>

                  {/* Time */}
                  <span className="text-xs text-neutral-600 flex-shrink-0 hidden sm:block">
                    {new Date(item.timestamp).toLocaleDateString(undefined, {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
