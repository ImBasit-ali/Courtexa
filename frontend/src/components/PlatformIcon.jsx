import { FaYoutube, FaFacebook, FaInstagram, FaTiktok } from 'react-icons/fa';

const platformConfig = {
  youtube: {
    icon: FaYoutube,
    label: 'YouTube',
    className: 'platform-youtube',
  },
  facebook: {
    icon: FaFacebook,
    label: 'Facebook',
    className: 'platform-facebook',
  },
  instagram: {
    icon: FaInstagram,
    label: 'Instagram',
    className: 'platform-instagram',
  },
  tiktok: {
    icon: FaTiktok,
    label: 'TikTok',
    className: 'platform-tiktok',
  },
};

export default function PlatformIcon({ platform, showLabel = true, size = 'sm' }) {
  const config = platformConfig[platform];
  if (!config) return null;

  const Icon = config.icon;
  const iconSize = size === 'sm' ? 'w-3 h-3' : 'w-4 h-4';

  return (
    <span className={`${config.className} inline-flex items-center gap-1.5`}>
      <Icon className={iconSize} />
      {showLabel && <span>{config.label}</span>}
    </span>
  );
}
