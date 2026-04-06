"""
API views for the media downloader.
"""

import logging
import traceback

from rest_framework import status
from rest_framework.decorators import api_view
from rest_framework.response import Response

from apps.downloader.api.serializers import (
    ExtractRequestSerializer,
    DownloadRequestSerializer,
    BatchDownloadRequestSerializer,
)
from apps.downloader.services import ytdlp_service, download_service
from apps.downloader.utils.progress_tracker import tracker

logger = logging.getLogger(__name__)


@api_view(['POST'])
def extract_view(request):
    """
    POST /api/extract/
    Body: { "url": "https://..." }
    Returns metadata + available formats.
    Automatically detects playlists and returns entries.
    """
    serializer = ExtractRequestSerializer(data=request.data)
    if not serializer.is_valid():
        return Response(
            {'error': 'Invalid URL provided.', 'details': serializer.errors},
            status=status.HTTP_400_BAD_REQUEST,
        )

    url = serializer.validated_data['url']
    logger.info('Extracting info for URL: %s', url)

    try:
        info = ytdlp_service.extract_info(url)
    except ValueError as exc:
        logger.warning('Extraction ValueError: %s', exc)
        return Response(
            {'error': str(exc)},
            status=status.HTTP_400_BAD_REQUEST,
        )
    except Exception as exc:
        logger.error('Extraction error: %s\n%s', exc, traceback.format_exc())
        return Response(
            {'error': f'Extraction failed: {str(exc)}'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )

    # Return the data directly — no response serializer (it was causing
    # crashes when yt-dlp returns unexpected field types like None thumbnails)
    return Response(info, status=status.HTTP_200_OK)


@api_view(['POST'])
def download_view(request):
    """
    POST /api/download/
    Body: { "url": "https://...", "format_id": "..." }
    Starts a background download and returns the download_id.
    """
    serializer = DownloadRequestSerializer(data=request.data)
    if not serializer.is_valid():
        return Response(
            {'error': 'Invalid request.', 'details': serializer.errors},
            status=status.HTTP_400_BAD_REQUEST,
        )

    url = serializer.validated_data['url']
    format_id = serializer.validated_data['format_id']
    logger.info('Starting download: url=%s format_id=%s', url, format_id)

    try:
        download_id = download_service.start_download(url, format_id)
    except Exception as exc:
        logger.error('Download start error: %s\n%s', exc, traceback.format_exc())
        return Response(
            {'error': f'Failed to start download: {str(exc)}'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )

    return Response(
        {'download_id': download_id, 'status': 'started'},
        status=status.HTTP_202_ACCEPTED,
    )


@api_view(['POST'])
def batch_download_view(request):
    """
    POST /api/batch-download/
    Body: { "items": [ { "url": "...", "format_id": "...", "title": "..." }, ... ] }
    Starts downloads for multiple playlist items.
    Returns list of download_ids for progress tracking.
    """
    serializer = BatchDownloadRequestSerializer(data=request.data)
    if not serializer.is_valid():
        return Response(
            {'error': 'Invalid request.', 'details': serializer.errors},
            status=status.HTTP_400_BAD_REQUEST,
        )

    items = serializer.validated_data['items']
    results = []

    for item in items:
        try:
            download_id = download_service.start_download(
                item['url'],
                item['format_id'],
            )
            results.append({
                'download_id': download_id,
                'url': item['url'],
                'title': item.get('title', ''),
                'status': 'started',
            })
        except Exception as exc:
            logger.error('Batch download item failed: %s — %s', item['url'], exc)
            results.append({
                'download_id': None,
                'url': item['url'],
                'title': item.get('title', ''),
                'status': 'failed',
                'error': str(exc),
            })

    return Response(
        {'downloads': results, 'total': len(results)},
        status=status.HTTP_202_ACCEPTED,
    )


@api_view(['GET'])
def progress_view(request, download_id):
    """
    GET /api/progress/<download_id>/
    Returns current download progress.
    """
    progress = tracker.get(download_id)
    if progress is None:
        return Response(
            {'error': 'Download not found.'},
            status=status.HTTP_404_NOT_FOUND,
        )

    return Response({
        'download_id': progress.get('download_id', download_id),
        'status': progress.get('status', 'unknown'),
        'total_bytes': progress.get('total_bytes', 0),
        'downloaded_bytes': progress.get('downloaded_bytes', 0),
        'percentage': progress.get('percentage', 0),
        'filename': progress.get('filename', ''),
        'speed': progress.get('speed', ''),
        'eta': progress.get('eta', ''),
    })


@api_view(['GET'])
def download_file_view(request, download_id):
    """
    GET /api/download-file/<download_id>/
    Streams the completed file to the client.
    """
    response = download_service.stream_file(download_id)
    if response is None:
        return Response(
            {'error': 'File not ready or not found.'},
            status=status.HTTP_404_NOT_FOUND,
        )
    return response
