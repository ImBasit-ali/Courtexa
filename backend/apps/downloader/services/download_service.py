"""
Download service — download media via yt-dlp with progress tracking,
then stream the file to the client.
"""

import os
import uuid
import logging
import threading

from django.conf import settings
from django.http import StreamingHttpResponse

import yt_dlp

from apps.downloader.utils.progress_tracker import tracker

logger = logging.getLogger(__name__)


def start_download(url: str, format_id: str) -> str:
    """
    Begin downloading in a background thread.
    Returns a unique download_id the client can poll for progress.
    """
    download_id = uuid.uuid4().hex[:12]
    tracker.create(download_id)

    thread = threading.Thread(
        target=_download_worker,
        args=(download_id, url, format_id),
        daemon=True,
    )
    thread.start()
    return download_id


def _download_worker(download_id: str, url: str, format_id: str) -> None:
    """Background worker that runs yt-dlp and updates the tracker."""
    output_template = os.path.join(
        settings.DOWNLOAD_TEMP_DIR,
        f'{download_id}.%(ext)s',
    )

    # Determine if audio-only
    is_audio = (format_id == 'bestaudio' or format_id == 'Audio')

    # Check if format_id is a yt-dlp format filter (from playlist defaults)
    is_format_filter = format_id.startswith('best[') or format_id.startswith('worst[')

    logger.info(
        'Download worker started: id=%s url=%s format=%s is_audio=%s',
        download_id, url, format_id, is_audio
    )

    base_opts = {
        'outtmpl': output_template,
        'quiet': True,
        'no_warnings': True,
        'noplaylist': True,
        'geo_bypass': True,
        'no_check_certificates': True,
        'socket_timeout': 30,
        'progress_hooks': [lambda d: _progress_hook(download_id, d)],
    }

    if is_audio:
        ydl_opts = {
            **base_opts,
            'format': 'bestaudio/best',
            'postprocessors': [{
                'key': 'FFmpegExtractAudio',
                'preferredcodec': 'mp3',
                'preferredquality': '192',
            }],
        }
    elif is_format_filter:
        # Format filter from playlist (e.g. "best[height<=720]")
        ydl_opts = {
            **base_opts,
            'format': f'{format_id}/best',
            'merge_output_format': 'mp4',
        }
    else:
        # Specific format_id from single video extraction
        ydl_opts = {
            **base_opts,
            'format': f'{format_id}+bestaudio/{format_id}/best',
            'merge_output_format': 'mp4',
        }

    tracker.update(download_id, status='downloading')

    try:
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            ydl.download([url])

        # Find the output file
        filepath = _find_output_file(download_id)
        if filepath:
            logger.info('Download completed: id=%s file=%s', download_id, filepath)
            tracker.update(
                download_id,
                status='completed',
                percentage=100,
                filepath=filepath,
                filename=os.path.basename(filepath),
            )
        else:
            logger.error('Output file not found for download: %s', download_id)
            tracker.update(download_id, status='failed', error='Output file not found')

    except Exception as exc:
        logger.exception('Download failed for %s', download_id)
        tracker.update(download_id, status='failed', error=str(exc))


def _progress_hook(download_id: str, data: dict) -> None:
    """yt-dlp progress callback."""
    if data.get('status') == 'downloading':
        total = data.get('total_bytes') or data.get('total_bytes_estimate') or 0
        downloaded = data.get('downloaded_bytes', 0)
        percentage = (downloaded / total * 100) if total > 0 else 0

        tracker.update(
            download_id,
            status='downloading',
            total_bytes=total,
            downloaded_bytes=downloaded,
            percentage=round(percentage, 1),
            speed=data.get('_speed_str', ''),
            eta=data.get('_eta_str', ''),
        )

    elif data.get('status') == 'finished':
        tracker.update(
            download_id,
            status='processing',
            percentage=95,
        )


def _find_output_file(download_id: str) -> str | None:
    """Locate the downloaded file in the temp directory."""
    temp_dir = settings.DOWNLOAD_TEMP_DIR
    if not os.path.isdir(temp_dir):
        return None
    for fname in os.listdir(temp_dir):
        if fname.startswith(download_id):
            return os.path.join(temp_dir, fname)
    return None


def stream_file(download_id: str) -> StreamingHttpResponse | None:
    """
    Stream the completed file back to the client, then clean up.
    Returns None if the file is not ready.
    """
    progress = tracker.get(download_id)
    if not progress:
        return None

    filepath = progress.get('filepath')
    if not filepath or not os.path.isfile(filepath):
        return None

    filename = progress.get('filename', 'download.mp4')

    def file_iterator(path, chunk_size=8192):
        try:
            with open(path, 'rb') as f:
                while True:
                    chunk = f.read(chunk_size)
                    if not chunk:
                        break
                    yield chunk
        finally:
            # Clean up temp file and tracker entry
            try:
                os.remove(path)
            except OSError:
                pass
            tracker.delete(download_id)

    # Determine content type
    ext = os.path.splitext(filepath)[1].lower()
    content_types = {
        '.mp4': 'video/mp4',
        '.webm': 'video/webm',
        '.mp3': 'audio/mpeg',
        '.m4a': 'audio/mp4',
        '.mkv': 'video/x-matroska',
        '.ogg': 'audio/ogg',
        '.opus': 'audio/opus',
    }
    content_type = content_types.get(ext, 'application/octet-stream')

    response = StreamingHttpResponse(
        file_iterator(filepath),
        content_type=content_type,
    )
    response['Content-Disposition'] = f'attachment; filename="{filename}"'

    try:
        response['Content-Length'] = os.path.getsize(filepath)
    except OSError:
        pass

    response['Access-Control-Expose-Headers'] = 'Content-Disposition, Content-Length'

    return response
