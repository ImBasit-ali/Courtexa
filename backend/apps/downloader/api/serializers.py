"""
Request / response serializers for the downloader API.
"""

from rest_framework import serializers


class ExtractRequestSerializer(serializers.Serializer):
    """Validate the URL extraction request."""
    url = serializers.URLField(
        required=True,
        help_text='Media URL from YouTube, Facebook, Instagram, or TikTok.',
    )


class FormatSerializer(serializers.Serializer):
    """Individual format entry."""
    format_id = serializers.CharField()
    quality = serializers.CharField()
    type = serializers.CharField()
    ext = serializers.CharField()
    filesize = serializers.IntegerField(allow_null=True, required=False)
    filesize_display = serializers.CharField()


class PlaylistEntrySerializer(serializers.Serializer):
    """A single entry (video) within a playlist."""
    index = serializers.IntegerField()
    video_id = serializers.CharField(allow_blank=True, required=False, default='')
    title = serializers.CharField(allow_blank=True)
    thumbnail = serializers.CharField(allow_blank=True, required=False, default='')
    duration = serializers.IntegerField(required=False, default=0)
    duration_display = serializers.CharField(allow_blank=True, required=False, default='0:00')
    url = serializers.CharField(allow_blank=True, required=False, default='')
    formats = FormatSerializer(many=True, required=False, default=[])


class ExtractResponseSerializer(serializers.Serializer):
    """Extraction result — covers both single video and playlist."""
    title = serializers.CharField(allow_blank=True)
    thumbnail = serializers.CharField(allow_blank=True, required=False, default='')
    duration = serializers.IntegerField(required=False, default=0)
    duration_display = serializers.CharField(allow_blank=True, required=False, default='0:00')
    platform = serializers.CharField()
    webpage_url = serializers.CharField(allow_blank=True)
    is_playlist = serializers.BooleanField(default=False)
    formats = FormatSerializer(many=True, required=False, default=[])
    # Playlist-only fields
    entry_count = serializers.IntegerField(required=False, default=0)
    entries = PlaylistEntrySerializer(many=True, required=False, default=[])


class DownloadRequestSerializer(serializers.Serializer):
    """Validate the download request."""
    url = serializers.URLField(required=True)
    format_id = serializers.CharField(required=True)


class BatchDownloadItemSerializer(serializers.Serializer):
    """Single item in a batch download request."""
    url = serializers.URLField(required=True)
    format_id = serializers.CharField(required=True)
    title = serializers.CharField(required=False, default='')


class BatchDownloadRequestSerializer(serializers.Serializer):
    """Validate batch download request (for playlists)."""
    items = BatchDownloadItemSerializer(many=True, required=True)

    def validate_items(self, value):
        if not value:
            raise serializers.ValidationError('At least one item is required.')
        if len(value) > 50:
            raise serializers.ValidationError('Maximum 50 items per batch.')
        return value


class ProgressResponseSerializer(serializers.Serializer):
    """Download progress response."""
    download_id = serializers.CharField()
    status = serializers.CharField()
    total_bytes = serializers.IntegerField()
    downloaded_bytes = serializers.IntegerField()
    percentage = serializers.FloatField()
    filename = serializers.CharField(allow_blank=True)
    speed = serializers.CharField(allow_blank=True)
    eta = serializers.CharField(allow_blank=True)
