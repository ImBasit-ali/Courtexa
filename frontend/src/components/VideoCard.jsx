import { motion } from 'framer-motion';
import { HiOutlineClock } from 'react-icons/hi';
import PlatformIcon from './PlatformIcon';

export default function VideoCard({ mediaInfo }) {
  if (!mediaInfo) return null;

  const { title, thumbnail, duration_display, platform } = mediaInfo;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      className="card overflow-hidden"
      id="video-card"
    >
      <div className="flex flex-col sm:flex-row">
        {/* Thumbnail */}
        <div className="relative sm:w-72 lg:w-80 flex-shrink-0">
          <div className="aspect-video sm:aspect-auto sm:h-full bg-neutral-900">
            {thumbnail ? (
              <img
                src={thumbnail}
                alt={title}
                className="w-full h-full object-cover"
                loading="lazy"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-neutral-600">
                No thumbnail
              </div>
            )}
          </div>

          {/* Duration badge */}
          {duration_display && (
            <div className="absolute bottom-2 right-2 flex items-center gap-1 px-2 py-1 rounded-md bg-black/80 backdrop-blur-sm text-xs text-white font-medium">
              <HiOutlineClock className="w-3.5 h-3.5" />
              {duration_display}
            </div>
          )}
        </div>

        {/* Info */}
        <div className="flex-1 p-5 flex flex-col justify-center gap-3">
          <div className="flex items-start gap-3">
            <div className="flex-1">
              <h3 className="text-base font-semibold text-white leading-snug line-clamp-2">
                {title}
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <PlatformIcon platform={platform} />
            {duration_display && (
              <span className="text-xs text-neutral-500">
                {duration_display}
              </span>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
