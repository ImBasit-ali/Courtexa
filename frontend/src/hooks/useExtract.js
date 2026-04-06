import { useMutation } from '@tanstack/react-query';
import { extractMedia } from '../services/api';
import useStore from '../store/useStore';

/**
 * Hook for extracting media info from a URL.
 * Automatically detects playlists vs single videos.
 */
export default function useExtract() {
  const setMediaInfo = useStore((s) => s.setMediaInfo);
  const clearMediaInfo = useStore((s) => s.clearMediaInfo);
  const setPlaylistInfo = useStore((s) => s.setPlaylistInfo);
  const clearPlaylistInfo = useStore((s) => s.clearPlaylistInfo);

  const mutation = useMutation({
    mutationFn: (url) => extractMedia(url),
    onSuccess: (data) => {
      if (data.is_playlist) {
        // Playlist detected — store in playlist state
        clearMediaInfo();
        setPlaylistInfo(data);
      } else {
        // Single video
        clearPlaylistInfo();
        setMediaInfo(data);
      }
    },
    onError: () => {
      clearMediaInfo();
      clearPlaylistInfo();
    },
  });

  return {
    extract: mutation.mutate,
    isLoading: mutation.isPending,
    error: mutation.error?.message || null,
    reset: () => {
      mutation.reset();
      clearMediaInfo();
      clearPlaylistInfo();
    },
  };
}

