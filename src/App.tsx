/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  MessageSquare, 
  Hash, 
  Settings, 
  RefreshCw, 
  Monitor,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  Sun,
  Moon,
  Download,
  Plus
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// Tauri API imports (will only work in a native Tauri environment)
const isTauri = !!(window as any).__TAURI_METADATA__;

type Theme = 'dark' | 'light';

interface Service {
  id: string;
  name: string;
  url: string;
  icon: React.ReactNode;
  activeColor: string;
  accentColor: string;
}

const SERVICES: Service[] = [
  {
    id: 'whatsapp',
    name: 'WhatsApp',
    url: 'https://web.whatsapp.com',
    icon: <MessageSquare size={24} />,
    activeColor: 'bg-emerald-500/10 text-emerald-500',
    accentColor: 'text-emerald-500'
  },
  {
    id: 'discord',
    name: 'Discord',
    url: 'https://discord.com/app',
    icon: <Hash size={24} />,
    activeColor: 'bg-indigo-500/10 text-indigo-500',
    accentColor: 'text-indigo-500'
  }
];

export default function App() {
  const [activeServiceId, setActiveServiceId] = useState<string>(SERVICES[0].id);
  const [viewMode, setViewMode] = useState<'single' | 'split'>('single');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(true);
  const [theme, setTheme] = useState<Theme>('dark');
  const [tauriReady, setTauriReady] = useState(false);
  
  // Refs to store window instances dynamically
  const windows = useRef<Record<string, any>>({});

  useEffect(() => {
    if (isTauri) {
      initTauriWindows();
    }
    
    return () => {
      Object.values(windows.current).forEach((win: any) => win.close());
    };
  }, []);

  useEffect(() => {
    if (isTauri && tauriReady) {
      updateWindowLayout();
    }
  }, [activeServiceId, viewMode, isSidebarCollapsed, tauriReady]);

  const initTauriWindows = async () => {
    const { Webview } = await import('@tauri-apps/api/webview');
    const { getCurrentWindow } = await import('@tauri-apps/api/window');
    const appWindow = getCurrentWindow();
    
    for (const service of SERVICES) {
      // In Tauri v2, we create Webviews as children of the current window
      windows.current[service.id] = new Webview(appWindow, `${service.id}-view`, {
        url: service.url,
        x: 0,
        y: 0,
        width: 800,
        height: 600,
      });
      
      // Initially hide all webviews
      await windows.current[service.id].hide();
    }

    setTauriReady(true);
  };

  const updateWindowLayout = async () => {
    const { getCurrentWindow, LogicalSize, LogicalPosition } = await import('@tauri-apps/api/window');
    const appWindow = getCurrentWindow();
    
    const factor = await appWindow.scaleFactor();
    const sidebarWidth = isSidebarCollapsed ? 72 : 240;
    const outerSize = await appWindow.innerSize();

    const contentWidth = (outerSize.width / factor) - sidebarWidth;
    const contentHeight = (outerSize.height / factor);
    const startX = sidebarWidth; // Relative to the window
    const startY = 0; // Relative to the window

    if (viewMode === 'single') {
      for (const service of SERVICES) {
        const wv = windows.current[service.id];
        if (service.id === activeServiceId) {
          await wv?.show();
          await wv?.setSize(new LogicalSize(contentWidth, contentHeight));
          await wv?.setPosition(new LogicalPosition(startX, startY));
          await wv?.setFocus();
        } else {
          await wv?.hide();
        }
      }
    } else if (viewMode === 'split') {
      const halfWidth = contentWidth / 2;
      const waWv = windows.current['whatsapp'];
      const dsWv = windows.current['discord'];

      if (waWv) {
        await waWv.show();
        await waWv.setSize(new LogicalSize(halfWidth, contentHeight));
        await waWv.setPosition(new LogicalPosition(startX, startY));
      }

      if (dsWv) {
        await dsWv.show();
        await dsWv.setSize(new LogicalSize(halfWidth, contentHeight));
        await dsWv.setPosition(new LogicalPosition(startX + halfWidth, startY));
      }
    }
  };

  const toggleTheme = () => setTheme(prev => prev === 'dark' ? 'light' : 'dark');

  const handleRefresh = async () => {
    const activeWin = windows.current[activeServiceId];
    if (activeWin) await activeWin.emit('refresh');
  };

  const activeService = SERVICES.find(s => s.id === activeServiceId) || SERVICES[0];

  return (
    <div className={`flex h-screen w-full transition-colors duration-300 font-sans overflow-hidden select-none ${
      theme === 'dark' ? 'bg-[#0a0a0a] text-zinc-300' : 'bg-[#f5f5f5] text-zinc-800'
    }`}>
      {/* Sidebar */}
      <motion.aside 
        initial={false}
        animate={{ width: isSidebarCollapsed ? '72px' : '240px' }}
        className={`flex flex-col border-r transition-colors duration-300 z-20 shadow-2xl ${
          theme === 'dark' ? 'bg-[#0f0f0f] border-white/5' : 'bg-white border-black/5'
        }`}
      >
        {/* Sidebar Header with Toggle */}
        <div className={`p-4 flex items-center h-16 border-b transition-colors duration-300 ${
          theme === 'dark' ? 'border-white/5' : 'border-black/5'
        } ${isSidebarCollapsed ? 'justify-center' : 'justify-between'}`}>
          {!isSidebarCollapsed && (
            <motion.span 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className={`font-bold tracking-tight flex items-center gap-2 ${
                theme === 'dark' ? 'text-white' : 'text-black'
              }`}
            >
              <Monitor size={20} className="text-sky-500" />
              Unichat
            </motion.span>
          )}
          <button 
            onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
            className={`p-2 rounded-xl transition-colors ${
              theme === 'dark' ? 'hover:bg-white/5 text-zinc-500 hover:text-white' : 'hover:bg-black/5 text-zinc-400 hover:text-black'
            }`}
          >
            {isSidebarCollapsed ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
          </button>
        </div>

        {/* Main Navigation */}
        <nav className="flex-1 p-3 flex flex-col items-center gap-4 mt-4">
          {SERVICES.map(service => (
            <SidebarItem 
              key={service.id}
              icon={service.icon} 
              label={service.name} 
              active={activeServiceId === service.id && viewMode === 'single'} 
              collapsed={isSidebarCollapsed}
              onClick={() => {
                setActiveServiceId(service.id);
                setViewMode('single');
              }}
              activeColor={service.activeColor}
              theme={theme}
            />
          ))}
          
          <SidebarItem 
            icon={<LayoutGrid size={24} />} 
            label="Split View" 
            active={viewMode === 'split'} 
            collapsed={isSidebarCollapsed}
            onClick={() => setViewMode('split')}
            activeColor="bg-sky-500/10 text-sky-500"
            theme={theme}
          />
        </nav>

        {/* Bottom Utility Group */}
        <div className={`p-3 border-t transition-colors duration-300 ${
          theme === 'dark' ? 'border-white/5' : 'border-black/5'
        }`}>
          <div className={`grid gap-2 ${isSidebarCollapsed ? 'grid-cols-1' : 'grid-cols-3'}`}>
            <UtilityButton 
              icon={<Plus size={20} />}
              label="Novo"
              collapsed={isSidebarCollapsed}
              theme={theme}
              onClick={() => {}}
            />
            <UtilityButton 
              icon={theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
              label="Modo"
              collapsed={isSidebarCollapsed}
              theme={theme}
              onClick={toggleTheme}
            />
            <UtilityButton 
              icon={<Download size={20} />}
              label="App"
              collapsed={isSidebarCollapsed}
              theme={theme}
              onClick={() => {}}
            />
          </div>
        </div>
      </motion.aside>

      {/* Main Content Area */}
      <main className={`flex-1 flex flex-col relative transition-colors duration-300 ${
        theme === 'dark' ? 'bg-black' : 'bg-white'
      }`}>
        {/* Placeholder for Preview Environment */}
        {!isTauri && (
          <div className="flex-1 flex flex-col items-center justify-center p-12 text-center">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className={`w-24 h-24 rounded-[2.5rem] flex items-center justify-center mb-8 border shadow-2xl ${
                theme === 'dark' ? 'bg-zinc-900 border-white/5' : 'bg-white border-black/5'
              }`}
            >
              <Monitor size={48} className="text-sky-500" />
            </motion.div>
            
            <h1 className={`text-4xl font-bold mb-4 tracking-tight ${
              theme === 'dark' ? 'text-white' : 'text-black'
            }`}>
              Unichat <span className="text-sky-500">Native</span>
            </h1>
            
            <p className={`max-w-md leading-relaxed mb-12 text-lg ${
              theme === 'dark' ? 'text-zinc-500' : 'text-zinc-400'
            }`}>
              Seu workspace unificado para {SERVICES.map(s => s.name).join(', ')} e muito mais.
            </p>
            
            <div className="grid grid-cols-2 gap-6 w-full max-w-2xl">
              {SERVICES.map(service => (
                <div 
                  key={service.id}
                  className={`p-8 rounded-[2rem] border transition-all duration-500 ${
                    (viewMode === 'split' || (viewMode === 'single' && activeServiceId === service.id))
                      ? `${theme === 'dark' ? 'bg-zinc-900/50' : 'bg-zinc-50'} border-sky-500/30 shadow-xl scale-105` 
                      : `${theme === 'dark' ? 'bg-zinc-900/20' : 'bg-zinc-100/50'} border-transparent opacity-40`
                  }`}
                >
                  <div className={`mb-4 ${service.accentColor}`}>{service.icon}</div>
                  <h3 className={`font-bold text-lg ${theme === 'dark' ? 'text-white' : 'text-black'}`}>{service.name}</h3>
                  <p className="text-[10px] text-zinc-500 mt-2 uppercase tracking-[0.2em]">Webview Instance</p>
                </div>
              ))}
            </div>

            <div className={`mt-16 p-6 rounded-2xl border max-w-lg transition-colors ${
              theme === 'dark' ? 'bg-amber-500/5 border-amber-500/20 text-amber-200/60' : 'bg-amber-50/50 border-amber-500/20 text-amber-700/80'
            }`}>
              <p className="text-xs leading-relaxed">
                <strong>Tauri Mode:</strong> Esta é uma simulação da arquitetura nativa. O código gerado gerencia janelas reais do sistema para evitar bloqueios de segurança.
              </p>
            </div>
          </div>
        )}

        {/* Developer Note for Web Preview */}
        <div className={`absolute bottom-6 right-6 px-4 py-2 rounded-full border shadow-lg backdrop-blur-md z-30 pointer-events-none transition-colors ${
          theme === 'dark' ? 'bg-zinc-900/80 border-white/10 text-zinc-500' : 'bg-white/80 border-black/10 text-zinc-400'
        }`}>
          <p className="text-[10px] uppercase tracking-[0.3em] font-bold">
            Unichat v0.1.0
          </p>
        </div>
      </main>
    </div>
  );
}

function SidebarItem({ 
  icon, 
  label, 
  active, 
  collapsed, 
  onClick,
  activeColor,
  theme
}: { 
  icon: React.ReactNode; 
  label: string; 
  active: boolean; 
  collapsed: boolean; 
  onClick: () => void;
  activeColor: string;
  theme: Theme;
  key?: string | number;
}) {
  return (
    <button
      onClick={onClick}
      className={`
        relative group w-full flex items-center gap-3 p-3 rounded-2xl transition-all duration-300
        ${active ? activeColor : `${theme === 'dark' ? 'text-zinc-500 hover:bg-white/5 hover:text-zinc-300' : 'text-zinc-400 hover:bg-black/5 hover:text-zinc-700'}`}
        ${collapsed ? 'justify-center' : 'justify-start'}
      `}
    >
      <div className="relative z-10">{icon}</div>
      {!collapsed && (
        <motion.span 
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          className="text-sm font-semibold tracking-tight"
        >
          {label}
        </motion.span>
      )}
      
      {active && (
        <motion.div 
          layoutId="sidebar-active"
          className={`absolute left-0 w-1 h-8 rounded-r-full ${
            label === 'WhatsApp' ? 'bg-emerald-500' : label === 'Discord' ? 'bg-indigo-500' : 'bg-sky-500'
          }`}
        />
      )}

      {collapsed && (
        <div className={`absolute left-full ml-4 px-3 py-2 text-[10px] rounded-lg opacity-0 group-hover:opacity-100 pointer-events-none transition-all whitespace-nowrap z-50 border shadow-xl ${
          theme === 'dark' ? 'bg-zinc-800 text-white border-white/10' : 'bg-white text-black border-black/10'
        }`}>
          {label}
        </div>
      )}
    </button>
  );
}

function UtilityButton({ 
  icon, 
  label, 
  collapsed, 
  theme, 
  onClick 
}: { 
  icon: React.ReactNode; 
  label: string; 
  collapsed: boolean; 
  theme: Theme; 
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`
        flex flex-col items-center justify-center p-2 rounded-xl transition-all duration-300
        ${theme === 'dark' ? 'hover:bg-white/5 text-zinc-500 hover:text-white' : 'hover:bg-black/5 text-zinc-400 hover:text-black'}
      `}
    >
      <div className="mb-1">{icon}</div>
      {!collapsed && (
        <span className="text-[9px] font-medium uppercase tracking-tighter opacity-60">
          {label}
        </span>
      )}
    </button>
  );
}
