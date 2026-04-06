import { useCallback, useRef } from 'react';
import { startDownload, batchDownload, getProgress, getDownloadFileUrl } from '../services/api';
import useStore from '../store/useStore';
import toast from 'react-hot-toast';

/**
 * Hook for managing media downloads with progress polling.
 * Supports both single downloads and batch playlist downloads.
 */
export default function useDownload() {
  const { setActiveDownload, removeActiveDownload, addToHistory } = useStore();
  const pollIntervals = useRef({});

  // Start polling progress for a single download_id
  const _startPolling = useCallback(
    (download_id, meta) => {
      pollIntervals.current[download_id] = setInterval(async () => {
        try {
          const progress = await getProgress(download_id);

          setActiveDownload(download_id, {
            status: progress.status,
            percentage: progress.percentage,
            speed: progress.speed,
            eta: progress.eta,
          });

          // Download complete — trigger browser download
          if (progress.status === 'completed') {
            clearInterval(pollIntervals.current[download_id]);
            delete pollIntervals.current[download_id];

            // Add to history
            addToHistory({
              title: meta.title || 'Unknown',
              thumbnail: meta.thumbnail || '',
              platform: meta.platform || '',
              quality: meta.quality,
              type: meta.type,
              status: 'completed',
              url: meta.url,
            });

            // Trigger file download
            const fileUrl = getDownloadFileUrl(download_id);
            const a = document.createElement('a');
            a.href = fileUrl;
            a.download = '';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);

            toast.success(`Downloaded: ${meta.title || 'File'}`);

            // Clean up active download after a delay
            setTimeout(() => removeActiveDownload(download_id), 3000);
          }

          // Download failed
          if (progress.status === 'failed') {
            clearInterval(pollIntervals.current[download_id]);
            delete pollIntervals.current[download_id];

            setActiveDownload(download_id, { status: 'failed' });
            toast.error(`Failed: ${meta.title || 'Download'}`);

            setTimeout(() => removeActiveDownload(download_id), 5000);
          }
        } catch {
          // Progress poll failed — keep trying
        }
      }, 1000);
    },
    [setActiveDownload, removeActiveDownload, addToHistory]
  );

  // Single file download
  const download = useCallback(
    async (url, format, mediaInfo) => {
      try {
        const { download_id } = await startDownload(url, format.format_id);

        setActiveDownload(download_id, {
          download_id,
          title: mediaInfo?.title || 'Unknown',
          thumbnail: mediaInfo?.thumbnail || '',
          platform: mediaInfo?.platform || '',
          quality: format.quality,
          type: format.type,
          status: 'downloading',
          percentage: 0,
        });

        toast.success('Download started!');

        _startPolling(download_id, {
          title: mediaInfo?.title,
          thumbnail: mediaInfo?.thumbnail,
          platform: mediaInfo?.platform,
          quality: format.quality,
          type: format.type,
          url,
        });
      } catch (err) {
        toast.error(err.message || 'Failed to start download.');
      }
    },
    [setActiveDownload, _startPolling]
  );

  // Batch playlist download
  const downloadBatch = useCallback(
    async (items, playlistInfo) => {
      // items: [{url, format_id, title, thumbnail, quality, type}, ...]
      try {
        const apiItems = items.map((item) => ({
          url: item.url,
          format_id: item.format_id,
          title: item.title || '',
        }));

        const result = await batchDownload(apiItems);
        const downloads = result.downloads || [];

        let startedCount = 0;

        downloads.forEach((dl, idx) => {
          const item = items[idx];
          if (dl.status === 'started' && dl.download_id) {
            startedCount++;

            setActiveDownload(dl.download_id, {
              download_id: dl.download_id,
              title: item.title || `Video ${idx + 1}`,
              thumbnail: item.thumbnail || playlistInfo?.thumbnail || '',
              platform: playlistInfo?.platform || '',
              quality: item.quality || '',
              type: item.type || 'video',
              status: 'downloading',
              percentage: 0,
            });

            _startPolling(dl.download_id, {
              title: item.title,
              thumbnail: item.thumbnail || playlistInfo?.thumbnail,
              platform: playlistInfo?.platform,
              quality: item.quality,
              type: item.type,
              url: item.url,
            });
          } else {
            toast.error(`Failed to start: ${item.title || `Video ${idx + 1}`}`);
          }
        });

        if (startedCount > 0) {
          toast.success(`Started ${startedCount} download${startedCount > 1 ? 's' : ''}!`);
        }
      } catch (err) {
        toast.error(err.message || 'Failed to start batch download.');
      }
    },
    [setActiveDownload, _startPolling]
  );

  // Cleanup all intervals on unmount
  const cleanup = useCallback(() => {
    Object.values(pollIntervals.current).forEach(clearInterval);
    pollIntervals.current = {};
  }, []);

  return { download, downloadBatch, cleanup };
}

