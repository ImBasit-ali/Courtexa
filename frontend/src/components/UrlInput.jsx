import { useState, useCallback, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { HiOutlineLink, HiOutlineClipboard, HiOutlineSearch } from 'react-icons/hi';

export default function UrlInput({ onSubmit, isLoading }) {
  const [url, setUrl] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const inputRef = useRef(null);
  const debounceRef = useRef(null);

  // Paste from clipboard
  const handlePaste = useCallback(async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setUrl(text.trim());
        inputRef.current?.focus();
      }
    } catch {
      // Clipboard API not available
    }
  }, []);

  // Submit handler
  const handleSubmit = useCallback(
    (e) => {
      e.preventDefault();
      const trimmed = url.trim();
      if (!trimmed || isLoading) return;
      onSubmit(trimmed);
    },
    [url, isLoading, onSubmit]
  );

  // URL validation hint
  const isValidUrl = useCallback((value) => {
    try {
      const parsed = new URL(value);
      return ['http:', 'https:'].includes(parsed.protocol);
    } catch {
      return false;
    }
  }, []);

  const showHint = url.length > 0 && !isValidUrl(url);

  return (
    <motion.form
      onSubmit={handleSubmit}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.2 }}
      className="w-full max-w-2xl mx-auto"
      id="url-input-form"
    >
      <div
        className={`relative flex items-center gap-2 p-2 rounded-2xl border transition-all duration-300 ${
          isFocused
            ? 'border-accent bg-surface shadow-lg shadow-accent/5'
            : 'border-border bg-surface'
        }`}
      >
        <div className="pl-3 text-neutral-500">
          <HiOutlineLink className="w-5 h-5" />
        </div>

        <input
          ref={inputRef}
          type="text"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          placeholder="Paste a video URL from YouTube, Facebook, Instagram, or TikTok"
          className="flex-1 bg-transparent text-white placeholder-neutral-500 text-base outline-none py-2"
          disabled={isLoading}
          id="url-input-field"
          autoComplete="off"
          spellCheck="false"
        />

        {/* Paste button */}
        <button
          type="button"
          onClick={handlePaste}
          className="hidden sm:flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm text-neutral-400 hover:text-white hover:bg-surface-hover transition-colors"
          title="Paste from clipboard"
          id="paste-button"
        >
          <HiOutlineClipboard className="w-4 h-4" />
          <span>Paste</span>
        </button>

        {/* Submit button */}
        <motion.button
          type="submit"
          disabled={isLoading || !url.trim()}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          className="btn-primary rounded-xl px-5 py-2.5"
          id="submit-button"
        >
          {isLoading ? (
            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : (
            <>
              <HiOutlineSearch className="w-4 h-4" />
              <span className="hidden sm:inline">Extract</span>
            </>
          )}
        </motion.button>
      </div>

      {/* Validation hint */}
      {showHint && (
        <motion.p
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-2 ml-4 text-xs text-neutral-500"
        >
          Please enter a valid URL starting with http:// or https://
        </motion.p>
      )}
    </motion.form>
  );
}
