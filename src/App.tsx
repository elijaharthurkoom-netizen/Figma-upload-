import React, { useState, useEffect, useRef } from 'react';
import { 
  MousePointer2, 
  Square, 
  Type, 
  Layers, 
  Settings, 
  Maximize2, 
  ChevronRight,
  Menu,
  X,
  Keyboard,
  Smartphone
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// Shortcut mapping for Figma
const SHORTCUTS = [
  { id: 'v', label: 'Move', icon: MousePointer2, key: 'v' },
  { id: 'r', label: 'Rect', icon: Square, key: 'r' },
  { id: 't', label: 'Text', icon: Type, key: 't' },
  { id: 'l', label: 'Layer', icon: Layers, key: 'l' },
];

export default function App() {
  const [url, setUrl] = useState('');
  const [activeUrl, setActiveUrl] = useState('');
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isFocusMode, setIsFocusMode] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const handleLoadUrl = (e: React.FormEvent) => {
    e.preventDefault();
    if (url.includes('figma.com/file/')) {
      // Use our proxy endpoint
      setActiveUrl(`/api/proxy?url=${encodeURIComponent(url)}`);
    } else {
      alert('Please enter a valid Figma file URL');
    }
  };

  const sendShortcut = (key: string) => {
    iframeRef.current?.contentWindow?.postMessage({ type: 'shortcut', key }, '*');
  };

  const toggleFocus = () => {
    setIsFocusMode(!isFocusMode);
    iframeRef.current?.contentWindow?.postMessage('toggle-focus', '*');
  };

  return (
    <div className="fixed inset-0 bg-[#1e1e1e] flex flex-col overflow-hidden font-sans text-white">
      {/* Header / URL Bar */}
      {!activeUrl && (
        <div className="flex-1 flex flex-col items-center justify-center p-6 space-y-8 bg-gradient-to-b from-[#2c2c2c] to-[#1e1e1e]">
          <div className="text-center space-y-2">
            <div className="inline-flex p-4 bg-[#0acf83] rounded-2xl mb-4 shadow-lg shadow-[#0acf83]/20">
              <Smartphone size={48} className="text-white" />
            </div>
            <h1 className="text-4xl font-bold tracking-tight">Figma Mobile Pro</h1>
            <p className="text-zinc-400 max-w-xs mx-auto">
              Professional desktop-grade Figma editing on your mobile device.
            </p>
          </div>

          <form onSubmit={handleLoadUrl} className="w-full max-w-md space-y-4">
            <div className="relative">
              <input
                type="text"
                placeholder="Paste Figma File URL..."
                className="w-full bg-[#383838] border border-white/10 rounded-xl px-4 py-4 text-sm focus:outline-none focus:ring-2 focus:ring-[#0acf83] transition-all"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
              />
            </div>
            <button
              type="submit"
              className="w-full bg-[#0acf83] hover:bg-[#09b874] text-black font-bold py-4 rounded-xl transition-colors shadow-lg shadow-[#0acf83]/10"
            >
              Launch Editor
            </button>
          </form>

          <div className="grid grid-cols-2 gap-4 w-full max-w-md text-xs text-zinc-500">
            <div className="p-4 rounded-xl bg-white/5 border border-white/5">
              <h3 className="font-bold text-zinc-300 mb-1">UA Spoofing</h3>
              Forces Desktop mode to bypass mobile redirects.
            </div>
            <div className="p-4 rounded-xl bg-white/5 border border-white/5">
              <h3 className="font-bold text-zinc-300 mb-1">Touch Bridge</h3>
              Long-press translates to right-click context menus.
            </div>
          </div>
        </div>
      )}

      {/* Main Editor Iframe */}
      {activeUrl && (
        <div className="relative flex-1 w-full h-full overflow-hidden">
          <iframe
            ref={iframeRef}
            src={activeUrl}
            className="w-full h-full border-none"
            title="Figma Editor"
            allow="clipboard-read; clipboard-write"
          />

          {/* Floating Action Button (FAB) Menu */}
          <div className="absolute bottom-8 right-8 flex flex-col items-end space-y-4">
            <AnimatePresence>
              {isMenuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 20, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 20, scale: 0.9 }}
                  className="flex flex-col space-y-3 mb-2"
                >
                  {SHORTCUTS.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => sendShortcut(s.key)}
                      className="flex items-center space-x-3 bg-[#2c2c2c] border border-white/10 p-3 rounded-2xl shadow-2xl hover:bg-[#383838] transition-colors group"
                    >
                      <span className="text-xs font-medium text-zinc-400 group-hover:text-white">{s.label}</span>
                      <div className="bg-[#0acf83] p-2 rounded-lg text-black">
                        <s.icon size={20} />
                      </div>
                    </button>
                  ))}
                  
                  <button
                    onClick={toggleFocus}
                    className={`flex items-center space-x-3 p-3 rounded-2xl shadow-2xl transition-colors border ${
                      isFocusMode 
                        ? 'bg-[#0acf83] text-black border-[#0acf83]' 
                        : 'bg-[#2c2c2c] text-white border-white/10 hover:bg-[#383838]'
                    }`}
                  >
                    <span className="text-xs font-medium">Focus Mode</span>
                    <div className={`${isFocusMode ? 'bg-black/20' : 'bg-[#0acf83]'} p-2 rounded-lg`}>
                      <Maximize2 size={20} />
                    </div>
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className={`p-5 rounded-3xl shadow-2xl transition-all transform active:scale-95 ${
                isMenuOpen ? 'bg-white text-black rotate-90' : 'bg-[#0acf83] text-black'
              }`}
            >
              {isMenuOpen ? <X size={28} /> : <Menu size={28} />}
            </button>
          </div>

          {/* Back Button */}
          <button
            onClick={() => setActiveUrl('')}
            className="absolute top-4 left-4 p-2 bg-black/50 backdrop-blur-md rounded-full text-white/70 hover:text-white transition-colors"
          >
            <X size={20} />
          </button>
        </div>
      )}
    </div>
  );
}
