import { useState, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  HiOutlineDownload,
  HiOutlineClock,
  HiOutlineCheckCircle,
  HiOutlineFilm,
  HiOutlineMusicNote,
  HiOutlineCollection,
} from 'react-icons/hi';
import PlatformIcon from './PlatformIcon';
import useStore from '../store/useStore';

const FORMAT_OPTIONS = [
  { label: '1080p', quality: '1080p', type: 'video' },
  { label: '720p', quality: '720p', type: 'video' },
  { label: '480p', quality: '480p', type: 'video' },
  { label: '360p', quality: '360p', type: 'video' },
  { label: 'Audio (MP3)', quality: 'Audio', type: 'audio' },
];

export default function PlaylistView({ playlistInfo, onDownloadSelected }) {
  const {
    selectedEntries,
    toggleEntry,
    selectAllEntries,
    deselectAllEntries,
    selectedFormat,
    setSelectedFormat,
  } = useStore();

  const [perItemFormat, setPerItemFormat] = useState({}); // { [index]: formatOption }

  const entries = playlistInfo?.entries || [];
  const selectedCount = Object.values(selectedEntries).filter(Boolean).length;
  const allSelected = entries.length > 0 && selectedCount === entries.length;

  // Determine the best matching format_id for an entry given a quality label
  const findFormatId = useCallback((entry, quality) => {
    if (!entry.formats || entry.formats.length === 0) return null;

    // Find exact match first
    const exact = entry.formats.find((f) => f.quality === quality);
    if (exact) return exact.format_id;

    // If audio was requested, find any audio format
    if (quality === 'Audio') {
      const audio = entry.formats.find((f) => f.type === 'audio');
      return audio?.format_id || null;
    }

    // Find closest video quality (prefer lower if exact not available)
    const qualityOrder = ['360p', '480p', '720p', '1080p'];
    const targetIdx = qualityOrder.indexOf(quality);
    // Try lower qualities first, then higher
    for (let i = targetIdx; i >= 0; i--) {
      const f = entry.formats.find((fmt) => fmt.quality === qualityOrder[i]);
      if (f) return f.format_id;
    }
    for (let i = targetIdx + 1; i < qualityOrder.length; i++) {
      const f = entry.formats.find((fmt) => fmt.quality === qualityOrder[i]);
      if (f) return f.format_id;
    }

    // Fallback — first available
    return entry.formats[0]?.format_id || null;
  }, []);

  // Build download items from selection
  const handleDownloadSelected = useCallback(() => {
    const items = [];

    entries.forEach((entry) => {
      if (!selectedEntries[entry.index]) return;

      // Per-item format takes priority, then global format, then best available
      const itemFormat = perItemFormat[entry.index];
      const globalFmt = selectedFormat;
      const targetQuality = itemFormat?.quality || globalFmt?.quality || '720p';
      const targetType = itemFormat?.type || globalFmt?.type || 'video';

      const formatId = findFormatId(entry, targetQuality);
      if (!formatId) return;

      items.push({
        url: entry.url,
        format_id: formatId,
        title: entry.title,
        thumbnail: entry.thumbnail,
        quality: targetQuality,
        type: targetType,
      });
    });

    if (items.length > 0) {
      onDownloadSelected(items);
    }
  }, [entries, selectedEntries, perItemFormat, selectedFormat, findFormatId, onDownloadSelected]);

  // Get available formats for display
  const getAvailableFormats = useCallback((entry) => {
    if (!entry.formats) return [];
    return FORMAT_OPTIONS.filter((opt) => {
      if (opt.type === 'audio') {
        return entry.formats.some((f) => f.type === 'audio');
      }
      return entry.formats.some((f) => f.quality === opt.quality);
    });
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="space-y-4"
      id="playlist-view"
    >
      {/* Playlist header card */}
      <div className="card p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-accent/10 border border-accent/20 flex items-center justify-center flex-shrink-0">
              <HiOutlineCollection className="w-6 h-6 text-accent" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-white line-clamp-1">
                {playlistInfo.title}
              </h2>
              <div className="flex items-center gap-3 mt-1">
                <PlatformIcon platform={playlistInfo.platform} />
                <span className="text-xs text-neutral-500">
                  {playlistInfo.entry_count} video{playlistInfo.entry_count !== 1 ? 's' : ''}
                </span>
              </div>
            </div>
          </div>

          {/* Global format selector */}
          <div className="flex items-center gap-3 flex-wrap">
            <span className="text-xs text-neutral-500">Format:</span>
            <div className="flex gap-1.5 flex-wrap">
              {FORMAT_OPTIONS.map((opt) => (
                <button
                  key={opt.label}
                  onClick={() => setSelectedFormat(opt)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-150 ${
                    selectedFormat?.quality === opt.quality
                      ? 'bg-accent text-white'
                      : 'bg-surface-light border border-border text-neutral-400 hover:text-white hover:border-border-light'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Selection controls */}
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-3">
          <button
            onClick={allSelected ? deselectAllEntries : selectAllEntries}
            className="btn-secondary text-xs"
            id="toggle-select-all"
          >
            {allSelected ? 'Deselect All' : 'Select All'}
          </button>
          <span className="text-xs text-neutral-500">
            {selectedCount} of {entries.length} selected
          </span>
        </div>

        <motion.button
          onClick={handleDownloadSelected}
          disabled={selectedCount === 0 || !selectedFormat}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.97 }}
          className="btn-primary text-sm"
          id="download-selected-btn"
        >
          <HiOutlineDownload className="w-4 h-4" />
          Download Selected ({selectedCount})
        </motion.button>
      </div>

      {/* Hint if no format selected */}
      {!selectedFormat && selectedCount > 0 && (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-xs text-amber-400/80 px-1"
        >
          ↑ Please select a format above before downloading.
        </motion.p>
      )}

      {/* Entry list */}
      <div className="space-y-2">
        <AnimatePresence>
          {entries.map((entry, idx) => {
            const isSelected = !!selectedEntries[entry.index];
            const availableFormats = getAvailableFormats(entry);
            const itemFmt = perItemFormat[entry.index];

            return (
              <motion.div
                key={entry.index}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(idx * 0.03, 0.5), duration: 0.3 }}
                className={`card transition-all duration-200 ${
                  isSelected
                    ? 'border-accent/40 bg-accent/[0.03]'
                    : 'hover:border-border-light'
                }`}
              >
                <div className="flex items-center gap-3 p-3 sm:p-4">
                  {/* Checkbox */}
                  <button
                    onClick={() => toggleEntry(entry.index)}
                    className={`w-5 h-5 rounded flex-shrink-0 border transition-all duration-150 flex items-center justify-center ${
                      isSelected
                        ? 'bg-accent border-accent'
                        : 'border-neutral-600 hover:border-neutral-400'
                    }`}
                    id={`entry-checkbox-${entry.index}`}
                  >
                    {isSelected && (
                      <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    )}
                  </button>

                  {/* Index */}
                  <span className="text-xs text-neutral-600 font-mono w-6 text-center flex-shrink-0">
                    {entry.index}
                  </span>

                  {/* Thumbnail */}
                  <div className="w-20 h-12 rounded-lg bg-neutral-900 overflow-hidden flex-shrink-0 hidden sm:block">
                    {entry.thumbnail ? (
                      <img
                        src={entry.thumbnail}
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

                  {/* Title + duration */}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-white truncate">
                      {entry.title}
                    </p>
                    <div className="flex items-center gap-2 mt-0.5">
                      {entry.duration_display && (
                        <span className="flex items-center gap-1 text-xs text-neutral-500">
                          <HiOutlineClock className="w-3 h-3" />
                          {entry.duration_display}
                        </span>
                      )}
                      {entry.formats?.length > 0 && (
                        <span className="text-xs text-neutral-600">
                          {entry.formats.length} format{entry.formats.length !== 1 ? 's' : ''}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Per-item format override (optional) */}
                  <div className="hidden lg:flex items-center gap-1.5">
                    {availableFormats.slice(0, 4).map((opt) => {
                      const isActive = itemFmt?.quality === opt.quality;
                      return (
                        <button
                          key={opt.label}
                          onClick={() =>
                            setPerItemFormat((prev) => ({
                              ...prev,
                              [entry.index]: isActive ? undefined : opt,
                            }))
                          }
                          className={`px-2 py-1 rounded text-[10px] font-medium transition-all ${
                            isActive
                              ? 'bg-accent/20 text-accent border border-accent/30'
                              : 'bg-surface-light text-neutral-500 hover:text-neutral-300'
                          }`}
                          title={isActive ? 'Using custom format' : `Override to ${opt.label}`}
                        >
                          {opt.type === 'audio' ? (
                            <HiOutlineMusicNote className="w-3 h-3 inline" />
                          ) : null}
                          {' '}{opt.quality === 'Audio' ? 'MP3' : opt.quality}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Bottom download button (sticky for long lists) */}
      {entries.length > 6 && selectedCount > 0 && (
        <div className="sticky bottom-4 z-10 flex justify-center">
          <motion.button
            onClick={handleDownloadSelected}
            disabled={!selectedFormat}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            className="btn-primary shadow-lg shadow-accent/20 px-8"
            id="download-selected-bottom-btn"
          >
            <HiOutlineDownload className="w-4 h-4" />
            Download {selectedCount} Video{selectedCount !== 1 ? 's' : ''}
          </motion.button>
        </div>
      )}
    </motion.div>
  );
}
