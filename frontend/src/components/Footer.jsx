import { Link } from 'react-router-dom';
import { HiOutlineDownload } from 'react-icons/hi';

const footerLinks = [
  { label: 'About', href: '#' },
  { label: 'Privacy Policy', href: '#' },
  { label: 'Terms of Service', href: '#' },
];

export default function Footer() {
  return (
    <footer className="border-t border-border bg-[#0a0a0a]">
      <div className="container-main py-8">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          {/* Brand */}
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 bg-accent rounded-lg flex items-center justify-center">
              <HiOutlineDownload className="w-4 h-4 text-white" />
            </div>
            <span className="text-sm font-semibold text-white">Cortexa</span>
          </div>

          {/* Links */}
          <div className="flex items-center gap-6" id="footer-links">
            {footerLinks.map((link) => (
              <a
                key={link.label}
                href={link.href}
                className="text-sm text-neutral-500 hover:text-neutral-300 transition-colors duration-200"
              >
                {link.label}
              </a>
            ))}
          </div>

          {/* Copyright */}
          <p className="text-xs text-neutral-600">
            © {new Date().getFullYear()} Cortexa. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
