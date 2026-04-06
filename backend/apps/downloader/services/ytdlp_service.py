"""
yt-dlp service — extract metadata, formats, and playlists from media URLs.
"""

import re
import logging
from urllib.parse import urlparse, parse_qs

import yt_dlp

logger = logging.getLogger(__name__)

# -----------------------------------------------------------------------
# Supported platforms
# -----------------------------------------------------------------------

PLATFORM_PATTERNS = {
    'youtube': [
        r'(youtube\.com|youtu\.be)',
    ],
    'facebook': [
        r'(facebook\.com|fb\.watch|fb\.com)',
    ],
    'instagram': [
        r'(instagram\.com|instagr\.am)',
    ],
    'tiktok': [
        r'(tiktok\.com|vm\.tiktok\.com)',
    ],
}


def detect_platform(url: str) -> str | None:
    """Return platform name or None if unsupported."""
    hostname = urlparse(url).hostname or ''
    for platform, patterns in PLATFORM_PATTERNS.items():
        for pattern in patterns:
            if re.search(pattern, hostname, re.IGNORECASE):
                return platform
    return None


def is_playlist_url(url: str) -> bool:
    """Detect if a URL points to a playlist rather than a single video."""
    parsed = urlparse(url)
    hostname = parsed.hostname or ''
    path = parsed.path or ''
    query = parse_qs(parsed.query)

    # YouTube playlists
    if re.search(r'youtube\.com', hostname, re.IGNORECASE):
        if '/playlist' in path:
            return True
        # URL has a list param (e.g. ?v=xxx&list=PLxxx)
        if 'list' in query:
            return True

    # Instagram carousel / multi-post (handled as playlist by yt-dlp)
    # TikTok user pages can also be playlists
    # Facebook playlists are rare but yt-dlp handles them

    return False


# -----------------------------------------------------------------------
# Quality label helpers
# -----------------------------------------------------------------------

VIDEO_QUALITY_TARGETS = {
    2160: '2160p',
    1440: '1440p',
    1080: '1080p',
    720: '720p',
    480: '480p',
    360: '360p',
    240: '240p',
    144: '144p',
}


def _height_label(height: int | None) -> str:
    if not height:
        return 'Unknown'
    # Find closest standard label
    closest = min(VIDEO_QUALITY_TARGETS.keys(), key=lambda h: abs(h - height))
    if abs(closest - height) <= 30:
        return VIDEO_QUALITY_TARGETS[closest]
    return f'{height}p'


def _filesize_display(size_bytes: int | None) -> str:
    if not size_bytes:
        return 'Unknown'
    if size_bytes < 1024 * 1024:
        return f'{size_bytes / 1024:.1f} KB'
    if size_bytes < 1024 * 1024 * 1024:
        return f'{size_bytes / (1024 * 1024):.1f} MB'
    return f'{size_bytes / (1024 * 1024 * 1024):.2f} GB'


def _duration_display(seconds: int | None) -> str:
    if not seconds:
        return '0:00'
    hours = seconds // 3600
    minutes = (seconds % 3600) // 60
    secs = seconds % 60
    if hours:
        return f'{hours}:{minutes:02d}:{secs:02d}'
    return f'{minutes}:{secs:02d}'


# -----------------------------------------------------------------------
# Single video extraction
# -----------------------------------------------------------------------

def extract_info(url: str) -> dict:
    """
    Extract metadata and available formats from *url*.

    Returns a dict with keys:
        title, thumbnail, duration, duration_display, platform,
        webpage_url, is_playlist, formats (list of format dicts)

    Raises ValueError for unsupported platforms or extraction errors.
    """
    platform = detect_platform(url)
    if platform is None:
        raise ValueError(
            'Unsupported platform. Supported: YouTube, Facebook, Instagram, TikTok.'
        )

    # Check if this is a playlist URL
    if is_playlist_url(url):
        return extract_playlist(url, platform)

    ydl_opts = {
        'quiet': True,
        'no_warnings': True,
        'skip_download': True,
        'ignoreerrors': False,
        'noplaylist': True,
        # Speed optimizations
        'socket_timeout': 10,
        'extractor_retries': 2,
        'no_check_certificates': True,
        'extract_flat': False,
        'writesubtitles': False,
        'writeautomaticsub': False,
        'getcomments': False,
        'geo_bypass': True,
    }

    try:
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            info = ydl.extract_info(url, download=False)
    except yt_dlp.utils.DownloadError as exc:
        logger.error('yt-dlp extraction error: %s', exc)
        raise ValueError(f'Could not extract info: {exc}') from exc
    except Exception as exc:
        logger.exception('Unexpected extraction error')
        raise ValueError(f'Extraction failed: {exc}') from exc

    if info is None:
        raise ValueError('No information could be extracted from this URL.')

    # yt-dlp might still return a playlist (e.g. Instagram carousel)
    if info.get('_type') == 'playlist' or 'entries' in info:
        return _parse_playlist_info(info, platform, url)

    # Build clean format list
    formats = _build_format_list(info.get('formats') or [])

    # Ensure safe types — yt-dlp can return None for any of these
    duration = info.get('duration')
    duration = int(duration) if duration else 0

    return {
        'title': info.get('title') or 'Untitled',
        'thumbnail': info.get('thumbnail') or '',
        'duration': duration,
        'duration_display': _duration_display(duration),
        'platform': platform,
        'webpage_url': info.get('webpage_url') or url,
        'is_playlist': False,
        'formats': formats,
    }


# -----------------------------------------------------------------------
# Playlist extraction
# -----------------------------------------------------------------------

def extract_playlist(url: str, platform: str | None = None) -> dict:
    """
    Extract playlist metadata and all entries from *url*.

    Returns a dict with:
        is_playlist=True, title, thumbnail, platform, webpage_url,
        entry_count, entries (list of {index, title, thumbnail, duration,
        duration_display, url, formats})
    """
    if platform is None:
        platform = detect_platform(url)
    if platform is None:
        raise ValueError(
            'Unsupported platform. Supported: YouTube, Facebook, Instagram, TikTok.'
        )

    ydl_opts = {
        'quiet': True,
        'no_warnings': True,
        'skip_download': True,
        'ignoreerrors': True,
        # Speed: flat extraction = instant (just metadata, no per-video format fetch)
        'extract_flat': 'in_playlist',
        'socket_timeout': 10,
        'extractor_retries': 2,
        'no_check_certificates': True,
        'geo_bypass': True,
    }

    try:
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            info = ydl.extract_info(url, download=False)
    except yt_dlp.utils.DownloadError as exc:
        logger.error('yt-dlp playlist extraction error: %s', exc)
        raise ValueError(f'Could not extract playlist: {exc}') from exc
    except Exception as exc:
        logger.exception('Unexpected playlist extraction error')
        raise ValueError(f'Playlist extraction failed: {exc}') from exc

    if info is None:
        raise ValueError('No information could be extracted from this playlist.')

    return _parse_playlist_info(info, platform, url)


def _parse_playlist_info(info: dict, platform: str, url: str) -> dict:
    """Parse yt-dlp playlist info dict into our API format."""
    raw_entries = info.get('entries') or []

    # Materialize generator (flat extraction returns a generator)
    if not isinstance(raw_entries, list):
        raw_entries = list(raw_entries)

    # Default formats for playlist items (flat extraction doesn't have per-video formats)
    # These are standard qualities the download service will resolve at download time
    default_formats = [
        {'format_id': 'best[height<=360]', 'quality': '360p', 'type': 'video', 'ext': 'mp4', 'filesize': None, 'filesize_display': '—'},
        {'format_id': 'best[height<=480]', 'quality': '480p', 'type': 'video', 'ext': 'mp4', 'filesize': None, 'filesize_display': '—'},
        {'format_id': 'best[height<=720]', 'quality': '720p', 'type': 'video', 'ext': 'mp4', 'filesize': None, 'filesize_display': '—'},
        {'format_id': 'best[height<=1080]', 'quality': '1080p', 'type': 'video', 'ext': 'mp4', 'filesize': None, 'filesize_display': '—'},
        {'format_id': 'bestaudio', 'quality': 'Audio', 'type': 'audio', 'ext': 'mp3', 'filesize': None, 'filesize_display': '—'},
    ]

    entries = []
    for idx, entry in enumerate(raw_entries):
        if entry is None:
            continue  # Unavailable/private video

        # Flat extraction entries have minimal info — build what we can
        entry_formats = _build_format_list(entry.get('formats') or [])

        # If no formats found (flat extraction), use defaults
        if not entry_formats:
            entry_formats = default_formats

        # Safe duration
        dur = entry.get('duration')
        dur = int(dur) if dur else 0

        # Build video URL from id for flat entries
        video_url = entry.get('webpage_url') or entry.get('url') or ''
        video_id = entry.get('id') or ''

        # For YouTube flat entries, construct URL from id if needed
        if not video_url and video_id and platform == 'youtube':
            video_url = f'https://www.youtube.com/watch?v={video_id}'

        # Get thumbnail — flat entries may have 'thumbnails' list instead
        thumb = entry.get('thumbnail') or ''
        if not thumb:
            thumbnails = entry.get('thumbnails') or []
            if thumbnails:
                thumb = thumbnails[-1].get('url', '')

        entries.append({
            'index': idx + 1,
            'video_id': video_id,
            'title': entry.get('title') or f'Video {idx + 1}',
            'thumbnail': thumb,
            'duration': dur,
            'duration_display': _duration_display(dur),
            'url': video_url,
            'formats': entry_formats,
        })

    playlist_thumb = info.get('thumbnail') or ''
    if not playlist_thumb and entries:
        playlist_thumb = entries[0].get('thumbnail', '')

    return {
        'is_playlist': True,
        'title': info.get('title') or 'Untitled Playlist',
        'thumbnail': playlist_thumb,
        'platform': platform,
        'webpage_url': info.get('webpage_url') or url,
        'entry_count': len(entries),
        'entries': entries,
        # No top-level formats for playlists — each entry has its own
        'formats': [],
        'duration': 0,
        'duration_display': '',
    }


# -----------------------------------------------------------------------
# Format list builder (shared by single + playlist)
# -----------------------------------------------------------------------

def _build_format_list(raw_formats: list[dict]) -> list[dict]:
    """Filter and deduplicate formats into a clean list."""
    seen_qualities = set()
    video_formats = []
    has_audio = False

    # Sort by quality (height) descending so best comes first
    sorted_fmts = sorted(
        raw_formats,
        key=lambda f: (f.get('height') or 0),
        reverse=True,
    )

    for fmt in sorted_fmts:
        format_id = fmt.get('format_id', '')
        ext = fmt.get('ext', '')
        vcodec = fmt.get('vcodec', 'none')
        acodec = fmt.get('acodec', 'none')
        height = fmt.get('height')
        filesize = fmt.get('filesize') or fmt.get('filesize_approx')

        # Skip formats without useful codecs
        if vcodec == 'none' and acodec == 'none':
            continue

        # Skip storyboard / image formats
        if ext in ('mhtml', 'json'):
            continue

        # Audio-only format (collect one)
        if vcodec == 'none' and acodec != 'none':
            if not has_audio:
                has_audio = True
                video_formats.append({
                    'format_id': format_id,
                    'quality': 'Audio',
                    'type': 'audio',
                    'ext': 'mp3',
                    'filesize': filesize,
                    'filesize_display': _filesize_display(filesize),
                })
            continue

        # Video format
        if height and height > 0:
            label = _height_label(height)
            if label in seen_qualities:
                continue
            seen_qualities.add(label)

            # Only keep 360p, 480p, 720p, 1080p
            if label not in ('360p', '480p', '720p', '1080p'):
                continue

            video_formats.append({
                'format_id': format_id,
                'quality': label,
                'type': 'video',
                'ext': ext if ext in ('mp4', 'webm') else 'mp4',
                'filesize': filesize,
                'filesize_display': _filesize_display(filesize),
            })

    # Sort video by quality ascending (360 → 1080)
    quality_order = {'360p': 1, '480p': 2, '720p': 3, '1080p': 4, 'Audio': 5}
    video_formats.sort(key=lambda f: quality_order.get(f['quality'], 99))

    return video_formats
