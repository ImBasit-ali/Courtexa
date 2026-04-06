import { useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  HiOutlineDownload,
  HiOutlineShieldCheck,
  HiOutlineLightningBolt,
  HiOutlineGlobe,
  HiOutlineCollection,
} from 'react-icons/hi';
import { FaYoutube, FaFacebook, FaInstagram, FaTiktok } from 'react-icons/fa';
import UrlInput from '../components/UrlInput';
import VideoCard from '../components/VideoCard';
import FormatTable from '../components/FormatTable';
import PlaylistView from '../components/PlaylistView';
import ProgressBar from '../components/ProgressBar';
import ErrorMessage from '../components/ErrorMessage';
import useExtract from '../hooks/useExtract';
import useDownload from '../hooks/useDownload';
import useStore from '../store/useStore';

const features = [
  {
    icon: HiOutlineLightningBolt,
    title: 'Lightning Fast',
    desc: 'Extract and download media in seconds with optimized processing.',
  },
  {
    icon: HiOutlineGlobe,
    title: 'Multi-Platform',
    desc: 'Support for YouTube, Facebook, Instagram, and TikTok.',
  },
  {
    icon: HiOutlineDownload,
    title: 'Multiple Formats',
    desc: 'Choose from various quality options — 360p to 1080p and audio.',
  },
  {
    icon: HiOutlineShieldCheck,
    title: 'Safe & Secure',
    desc: 'No registration required. Your data stays private.',
  },
  {
    icon: HiOutlineCollection,
    title: 'Playlist Support',
    desc: 'Download entire playlists — select videos and choose quality.',
  },
];

const platforms = [
  { icon: FaYoutube, label: 'YouTube', color: 'text-red-500' },
  { icon: FaFacebook, label: 'Facebook', color: 'text-blue-500' },
  { icon: FaInstagram, label: 'Instagram', color: 'text-pink-500' },
  { icon: FaTiktok, label: 'TikTok', color: 'text-neutral-300' },
];

export default function Home() {
  const { extract, isLoading, error, reset } = useExtract();
  const { download, downloadBatch } = useDownload();
  const mediaInfo = useStore((s) => s.mediaInfo);
  const playlistInfo = useStore((s) => s.playlistInfo);
  const activeDownloads = useStore((s) => s.activeDownloads);

  const handleSubmit = useCallback(
    (url) => {
      extract(url);
    },
    [extract]
  );

  // Single video download
  const handleDownload = useCallback(
    (format) => {
      if (mediaInfo?.webpage_url) {
        download(mediaInfo.webpage_url, format, mediaInfo);
      }
    },
    [download, mediaInfo]
  );

  // Playlist batch download
  const handlePlaylistDownload = useCallback(
    (items) => {
      downloadBatch(items, playlistInfo);
    },
    [downloadBatch, playlistInfo]
  );

  const activeDownloadFormats = Object.values(activeDownloads)
    .filter((d) => d.status === 'downloading' || d.status === 'processing')
    .map((d) => d.format_id);

  const activeDownloadList = Object.values(activeDownloads);

  return (
    <div>
      {/* ----------------------------------------------------------------
          Hero Section
          ---------------------------------------------------------------- */}
      <section className="relative overflow-hidden" id="hero-section">
        {/* Background subtle pattern */}
        <div className="absolute inset-0 -z-10">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-accent/[0.03] rounded-full blur-3xl" />
        </div>

        <div className="container-main py-20 sm:py-28 lg:py-32">
          <div className="max-w-3xl mx-auto text-center space-y-8">
            {/* Platform icons */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="flex items-center justify-center gap-4"
            >
              {platforms.map((p) => (
                <div
                  key={p.label}
                  className="w-10 h-10 rounded-xl bg-surface border border-border flex items-center justify-center"
                  title={p.label}
                >
                  <p.icon className={`w-4.5 h-4.5 ${p.color}`} />
                </div>
              ))}
            </motion.div>

            {/* Title */}
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="space-y-4"
            >
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white text-balance">
                Download Videos from{' '}
                <span className="text-accent">Any Platform</span>
              </h1>
              <p className="text-lg sm:text-xl text-neutral-400 max-w-xl mx-auto text-balance">
                Extract and download videos, audio, and entire playlists from
                YouTube, Facebook, Instagram, and TikTok.
              </p>
            </motion.div>

            {/* URL Input */}
            <UrlInput onSubmit={handleSubmit} isLoading={isLoading} />

            {/* Supported platforms note */}
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="text-xs text-neutral-600"
            >
              Supports single videos, playlists, and audio extraction
            </motion.p>
          </div>
        </div>
      </section>

      {/* ----------------------------------------------------------------
          Results Section
          ---------------------------------------------------------------- */}
      <section className="container-main pb-16 space-y-6" id="results-section">
        {/* Error */}
        <ErrorMessage message={error} onDismiss={reset} />

        {/* Active downloads progress */}
        {activeDownloadList.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-3"
          >
            <div className="flex items-center gap-2 px-1">
              <div className="w-2 h-2 rounded-full bg-accent animate-pulse" />
              <span className="text-sm font-medium text-white">
                Active Downloads ({activeDownloadList.length})
              </span>
            </div>
            {activeDownloadList.map((dl) => (
              <ProgressBar
                key={dl.download_id}
                percentage={dl.percentage}
                status={dl.status}
                speed={dl.speed}
                eta={dl.eta}
                title={dl.title}
                quality={dl.quality}
              />
            ))}
          </motion.div>
        )}

        {/* Playlist view */}
        {playlistInfo && (
          <PlaylistView
            playlistInfo={playlistInfo}
            onDownloadSelected={handlePlaylistDownload}
          />
        )}

        {/* Single video card + format table */}
        {mediaInfo && !playlistInfo && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
            className="space-y-4"
          >
            <VideoCard mediaInfo={mediaInfo} />
            <FormatTable
              formats={mediaInfo.formats}
              onDownload={handleDownload}
              activeDownloadFormats={activeDownloadFormats}
            />
          </motion.div>
        )}

        {/* Loading skeleton */}
        {isLoading && !mediaInfo && !playlistInfo && (
          <div className="space-y-4">
            <div className="card overflow-hidden">
              <div className="flex flex-col sm:flex-row">
                <div className="sm:w-72 lg:w-80 aspect-video sm:aspect-auto sm:h-44 animate-shimmer" />
                <div className="flex-1 p-5 space-y-4">
                  <div className="h-5 w-3/4 rounded animate-shimmer" />
                  <div className="h-4 w-1/3 rounded animate-shimmer" />
                  <div className="h-4 w-1/4 rounded animate-shimmer" />
                </div>
              </div>
            </div>
            <div className="card p-5 space-y-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-12 rounded animate-shimmer" />
              ))}
            </div>
          </div>
        )}
      </section>

      {/* ----------------------------------------------------------------
          Features Section
          ---------------------------------------------------------------- */}
      <section className="border-t border-border" id="features-section">
        <div className="container-main py-20">
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-100px' }}
            transition={{ duration: 0.5 }}
            className="text-center mb-12"
          >
            <h2 className="text-2xl sm:text-3xl font-bold text-white">
              Why Choose Cortexa?
            </h2>
            <p className="mt-3 text-neutral-400 max-w-md mx-auto">
              The fastest and most reliable media downloader on the web.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {features.map((feature, index) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 15 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-50px' }}
                transition={{ duration: 0.4, delay: index * 0.1 }}
                className="card-hover p-6 text-center"
              >
                <div className="w-12 h-12 mx-auto mb-4 rounded-xl bg-accent/10 border border-accent/20 flex items-center justify-center">
                  <feature.icon className="w-6 h-6 text-accent" />
                </div>
                <h3 className="text-sm font-semibold text-white mb-2">
                  {feature.title}
                </h3>
                <p className="text-xs text-neutral-500 leading-relaxed">
                  {feature.desc}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

