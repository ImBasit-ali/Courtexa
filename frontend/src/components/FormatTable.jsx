import { motion } from 'framer-motion';
import { HiOutlineDownload, HiOutlineFilm, HiOutlineMusicNote } from 'react-icons/hi';

const rowVariants = {
  hidden: { opacity: 0, x: -10 },
  visible: (i) => ({
    opacity: 1,
    x: 0,
    transition: { delay: i * 0.08, duration: 0.3 },
  }),
};

export default function FormatTable({ formats, onDownload, activeDownloadFormats = [] }) {
  if (!formats || formats.length === 0) {
    return (
      <div className="card p-6 text-center">
        <p className="text-neutral-500 text-sm">No downloadable formats found.</p>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: 0.1 }}
      className="card overflow-hidden"
      id="format-table"
    >
      <div className="px-5 py-4 border-b border-border">
        <h3 className="text-sm font-semibold text-white">Available Formats</h3>
      </div>

      <div className="divide-y divide-border">
        {formats.map((fmt, index) => {
          const isVideo = fmt.type === 'video';
          const isDownloading = activeDownloadFormats.includes(fmt.format_id);

          return (
            <motion.div
              key={fmt.format_id}
              custom={index}
              variants={rowVariants}
              initial="hidden"
              animate="visible"
              className="flex items-center justify-between px-5 py-3.5 hover:bg-surface-hover transition-colors duration-150"
            >
              {/* Quality & Type */}
              <div className="flex items-center gap-4 flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  {isVideo ? (
                    <HiOutlineFilm className="w-4 h-4 text-blue-400" />
                  ) : (
                    <HiOutlineMusicNote className="w-4 h-4 text-emerald-400" />
                  )}
                  <span className="text-sm font-medium text-white">
                    {fmt.quality}
                  </span>
                </div>

                <span className={isVideo ? 'badge-video' : 'badge-audio'}>
                  {isVideo ? 'Video' : 'Audio'}
                </span>
              </div>

              {/* File size */}
              <div className="hidden sm:block text-sm text-neutral-500 w-24 text-right mr-4">
                {fmt.filesize_display}
              </div>

              {/* Download button */}
              <motion.button
                onClick={() => onDownload(fmt)}
                disabled={isDownloading}
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                className="btn-download"
                id={`download-btn-${fmt.format_id}`}
              >
                {isDownloading ? (
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <HiOutlineDownload className="w-4 h-4" />
                    <span className="hidden sm:inline">Download</span>
                  </>
                )}
              </motion.button>
            </motion.div>
          );
        })}
      </div>
    </motion.div>
  );
}
