import { motion } from 'framer-motion';

export default function ProgressBar({
  percentage = 0,
  status = 'downloading',
  speed = '',
  eta = '',
  title = '',
  quality = '',
}) {
  const clampedPercent = Math.min(Math.max(percentage, 0), 100);

  const statusColors = {
    downloading: 'bg-accent',
    processing: 'bg-yellow-500',
    completed: 'bg-emerald-500',
    failed: 'bg-red-500',
    pending: 'bg-neutral-500',
  };

  const statusLabels = {
    downloading: 'Downloading',
    processing: 'Processing',
    completed: 'Completed',
    failed: 'Failed',
    pending: 'Starting...',
  };

  const barColor = statusColors[status] || statusColors.downloading;
  const statusLabel = statusLabels[status] || status;

  return (
    <div className="card p-4 space-y-3" id="progress-bar">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          {title && (
            <span className="text-sm font-medium text-white truncate">
              {title}
            </span>
          )}
          {quality && (
            <span className="text-xs text-neutral-500 flex-shrink-0">
              {quality}
            </span>
          )}
        </div>
        <div className="flex items-center gap-3 flex-shrink-0 ml-3">
          {speed && status === 'downloading' && (
            <span className="text-xs text-neutral-500">{speed}</span>
          )}
          <span className={`text-xs font-medium ${
            status === 'completed' ? 'text-emerald-400' :
            status === 'failed' ? 'text-red-400' :
            'text-neutral-400'
          }`}>
            {statusLabel}
          </span>
        </div>
      </div>

      {/* Progress bar */}
      <div className="relative h-2 bg-surface-light rounded-full overflow-hidden">
        <motion.div
          className={`absolute inset-y-0 left-0 rounded-full ${barColor}`}
          initial={{ width: 0 }}
          animate={{ width: `${clampedPercent}%` }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
        />
        {status === 'downloading' && clampedPercent < 100 && (
          <motion.div
            className="absolute inset-y-0 left-0 rounded-full bg-white/10"
            style={{ width: `${clampedPercent}%` }}
            animate={{ opacity: [0.3, 0.1, 0.3] }}
            transition={{ duration: 1.5, repeat: Infinity }}
          />
        )}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between text-xs text-neutral-500">
        <span>{Math.round(clampedPercent)}%</span>
        {eta && status === 'downloading' && <span>ETA: {eta}</span>}
      </div>
    </div>
  );
}
