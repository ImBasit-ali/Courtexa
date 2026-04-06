import { create } from 'zustand';

/**
 * Global store for download history, active downloads, and playlist state.
 * History persists in localStorage.
 */

const STORAGE_KEY = 'cortexa_history';

function loadHistory() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveHistory(history) {
  try {
    // Keep last 50 entries
    const trimmed = history.slice(0, 50);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    // Storage full — ignore
  }
}

const useStore = create((set, get) => ({
  // -----------------------------------------------------------------------
  // Download history
  // -----------------------------------------------------------------------

  history: loadHistory(),

  addToHistory: (entry) => {
    const newHistory = [
      {
        ...entry,
        id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        timestamp: Date.now(),
      },
      ...get().history,
    ];
    saveHistory(newHistory);
    set({ history: newHistory });
  },

  clearHistory: () => {
    localStorage.removeItem(STORAGE_KEY);
    set({ history: [] });
  },

  // -----------------------------------------------------------------------
  // Active downloads (keyed by download_id)
  // -----------------------------------------------------------------------

  activeDownloads: {},

  setActiveDownload: (downloadId, data) => {
    set((state) => ({
      activeDownloads: {
        ...state.activeDownloads,
        [downloadId]: { ...state.activeDownloads[downloadId], ...data },
      },
    }));
  },

  removeActiveDownload: (downloadId) => {
    set((state) => {
      const next = { ...state.activeDownloads };
      delete next[downloadId];
      return { activeDownloads: next };
    });
  },

  // -----------------------------------------------------------------------
  // Extracted media info (current session — single video)
  // -----------------------------------------------------------------------

  mediaInfo: null,
  setMediaInfo: (info) => set({ mediaInfo: info }),
  clearMediaInfo: () => set({ mediaInfo: null }),

  // -----------------------------------------------------------------------
  // Playlist state
  // -----------------------------------------------------------------------

  playlistInfo: null,
  setPlaylistInfo: (info) => set({ playlistInfo: info }),
  clearPlaylistInfo: () => set({
    playlistInfo: null,
    selectedEntries: {},
    selectedFormat: null,
  }),

  // Selected entries — { [index]: true/false }
  selectedEntries: {},

  toggleEntry: (index) => {
    set((state) => ({
      selectedEntries: {
        ...state.selectedEntries,
        [index]: !state.selectedEntries[index],
      },
    }));
  },

  selectAllEntries: () => {
    const playlist = get().playlistInfo;
    if (!playlist?.entries) return;
    const selected = {};
    playlist.entries.forEach((e) => { selected[e.index] = true; });
    set({ selectedEntries: selected });
  },

  deselectAllEntries: () => {
    set({ selectedEntries: {} });
  },

  getSelectedCount: () => {
    return Object.values(get().selectedEntries).filter(Boolean).length;
  },

  // Global format selection for playlist batch download
  selectedFormat: null,
  setSelectedFormat: (format) => set({ selectedFormat: format }),
}));

export default useStore;

