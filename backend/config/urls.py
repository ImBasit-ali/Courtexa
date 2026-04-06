"""
Root URL configuration for Cortexa.
"""

from django.urls import path, include
from django.http import HttpResponse

def home(request):
    return HttpResponse("Backend is running")
urlpatterns = [
    path('api/', include('apps.downloader.api.urls')),
    path('', home), 
]
