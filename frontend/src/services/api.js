import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  timeout: 120000, // 2 min — playlist extraction can be slow
  headers: {
    'Content-Type': 'application/json',
  },
});

// -----------------------------------------------------------------------
// Response interceptor for consistent error handling
// -----------------------------------------------------------------------

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error.response?.data?.error ||
      error.response?.data?.detail ||
      error.message ||
      'An unexpected error occurred.';
    return Promise.reject(new Error(message));
  }
);

// -----------------------------------------------------------------------
// API functions
// -----------------------------------------------------------------------

/**
 * Extract metadata and formats from a media URL.
 * Automatically detects playlists.
 */
export async function extractMedia(url) {
  const { data } = await api.post('/extract/', { url });
  return data;
}

/**
 * Start a single download and get a download_id for progress tracking.
 */
export async function startDownload(url, formatId) {
  const { data } = await api.post('/download/', { url, format_id: formatId });
  return data;
}

/**
 * Start batch downloads for multiple playlist items.
 * @param {Array<{url: string, format_id: string, title?: string}>} items
 */
export async function batchDownload(items) {
  const { data } = await api.post('/batch-download/', { items });
  return data;
}

/**
 * Poll download progress.
 */
export async function getProgress(downloadId) {
  const { data } = await api.get(`/progress/${downloadId}/`);
  return data;
}

/**
 * Get the download file URL (for triggering browser download).
 */
export function getDownloadFileUrl(downloadId) {
  return `/api/download-file/${downloadId}/`;
}

export default api;

