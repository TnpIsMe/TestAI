"use client";
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  BrainCircuit, 
  Home, 
  LineChart, 
  GraduationCap, 
  Upload, 
  FileText 
} from 'lucide-react';
import React, { useState, useEffect, useRef } from 'react';
import clsx from 'clsx';
import { createPortal } from 'react-dom';
import { updateAuthHeaders, initAuthHeadersFromStorage } from '../services/api';

export default function Navbar() {
  const pathname = usePathname();

  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const ignoreDocClickRef = useRef(false);
  const [menuPos, setMenuPos] = useState<{ left: number; top: number } | null>(null);
  const [currentRole, setCurrentRole] = useState<'student' | 'teacher'>('student');
  const [portalEl, setPortalEl] = useState<HTMLDivElement | null>(null);

  // Initialize headers and role after mount to avoid SSR/client hydration mismatch
  useEffect(() => {
    initAuthHeadersFromStorage();
    const role = (localStorage.getItem('X-User-Role') as 'student' | 'teacher') || 'student';
    setCurrentRole(role);
  }, []);

  // create a portal container attached to document.body to avoid layout clipping
  useEffect(() => {
    const el = document.createElement('div');
    document.body.appendChild(el);
    setPortalEl(el);
    return () => {
      try { document.body.removeChild(el); } catch {}
    };
  }, []);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (ignoreDocClickRef.current) return;
      if (!menuRef.current) return;
      if (!(e.target instanceof Node)) return;
      if (!menuRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('click', onDocClick);
    return () => document.removeEventListener('click', onDocClick);
  }, []);

  // removed debug logs

  const handleSelectRole = (role: 'student' | 'teacher') => {
    setCurrentRole(role);
    updateAuthHeaders((localStorage.getItem('X-User-Id') || '1'), role, (localStorage.getItem('X-User-Name') || 'localuser'));
    setOpen(false);
  };

  // Danh sách điều hướng
  const navs = [
    { name: 'Trang chủ', href: '/', icon: Home },
    { name: 'Gia sư AI', href: '/adaptive', icon: GraduationCap },
    { name: 'Kết quả học tập', href: '/evaluation', icon: LineChart },
    { name: 'Tài liệu', href: '/upload', icon: Upload },
    { name: 'Kiểm tra', href: '/assessment', icon: FileText },
  ];

  return (
    <nav className="border-b border-gray-200 bg-white/80 backdrop-blur-md sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          
          <Link href="/" className="flex items-center gap-2 group">
            <div className="bg-blue-600 p-2 rounded-lg group-hover:bg-blue-700 transition">
              <BrainCircuit className="h-6 w-6 text-white" />
            </div>
            <span className="font-bold text-xl text-slate-800">AI Learning Agent</span>
          </Link>
          
          {/* Menu điều hướng*/}
          <div className="hidden md:flex space-x-1">
            {navs.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={clsx(
                    "flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all",
                    isActive 
                      ? "bg-blue-50 text-blue-600 shadow-sm ring-1 ring-blue-200" 
                      : "text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                  )}
                >
                  <item.icon size={18} />
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </div>
          
          
          <div className="flex items-center gap-3 relative">
            <button
              onClick={(e: React.MouseEvent) => {
                e.stopPropagation();
                try { (e.nativeEvent as Event).stopImmediatePropagation(); } catch {}
                ignoreDocClickRef.current = true;
                setTimeout(() => { ignoreDocClickRef.current = false; }, 0);
                const btn = e.currentTarget as HTMLElement;
                const r = btn.getBoundingClientRect();
                // menu width (w-44 = 11rem = 176px). Clamp so it won't overflow viewport
                const menuWidth = 176;
                const margin = 8;
                const rawLeft = Math.round(r.left);
                const clampedLeft = Math.max(margin, Math.min(rawLeft, (window.innerWidth - menuWidth - margin)));
                const topOffset = 8; // small gap below the button
                const clampedTop = Math.round(r.bottom + topOffset);
                setMenuPos({ left: clampedLeft, top: clampedTop });
                setOpen(prev => !prev);
              }}
              className="h-9 w-9 rounded-full bg-gradient-to-tr from-blue-500 to-purple-500 flex items-center justify-center text-white font-bold text-sm shadow-md focus:outline-none cursor-pointer"
              aria-haspopup="true"
              aria-expanded={open}
              title={`Role: ${currentRole}`}
            >
              {currentRole === 'teacher' ? 'T' : 'S'}
            </button>

            {portalEl && createPortal(
              <div
                ref={menuRef}
                data-test="role-menu"
                className="w-44 bg-white border border-gray-100 rounded-md shadow-lg z-[9999] p-3"
                style={{
                  display: open ? 'block' : 'none',
                  position: 'fixed',
                  left: menuPos ? `${menuPos.left}px` : '-9999px',
                  top: menuPos ? `${menuPos.top + 4}px` : '-9999px',
                  transform: 'none'
                }}
              >
                <div className="text-xs text-gray-600 font-bold mb-2">Chọn vai trò</div>
                <div className="flex flex-col gap-2">
                  <button
                    onClick={() => handleSelectRole('student')}
                    className={clsx(
                      'text-left p-2 rounded text-sm',
                      currentRole === 'student'
                        ? 'bg-indigo-50 text-indigo-700 font-bold'
                        : 'text-slate-700 hover:bg-gray-50'
                    )}
                  >
                    Student
                  </button>
                  <button
                    onClick={() => handleSelectRole('teacher')}
                    className={clsx(
                      'text-left p-2 rounded text-sm',
                      currentRole === 'teacher'
                        ? 'bg-indigo-50 text-indigo-700 font-bold'
                        : 'text-slate-700 hover:bg-gray-50'
                    )}
                  >
                    Teacher
                  </button>
                </div>
              </div>
            , portalEl)}
          </div>
        </div>
      </div>
    </nav>
  );
}