"""
URL routing for the downloader API.
"""

from django.urls import path
from apps.downloader.api import views

urlpatterns = [
    path('extract/', views.extract_view, name='extract'),
    path('download/', views.download_view, name='download'),
    path('batch-download/', views.batch_download_view, name='batch-download'),
    path('progress/<str:download_id>/', views.progress_view, name='progress'),
    path('download-file/<str:download_id>/', views.download_file_view, name='download-file'),
]

