import React, { useState } from 'react';
import { translations } from '../utils/translations';
import { Language, User, Student } from '../types';
import { BookOpen, UserCheck, Shield, KeyRound, Globe } from 'lucide-react';

interface LoginProps {
  onLogin: (user: User) => void;
  onGoogleLogin: () => Promise<void>;
  students: Student[];
  language: Language;
  setLanguage: (lang: Language) => void;
  isLoading?: boolean;
}

export default function Login({ onLogin, onGoogleLogin, students, language, setLanguage, isLoading }: LoginProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [studentPhone, setStudentPhone] = useState('');
  const [studentIdentifier, setStudentIdentifier] = useState(''); // Name or Card
  const [loginMode, setLoginMode] = useState<'staff' | 'student'>('staff');
  const [error, setError] = useState('');
  const t = translations[language];

  const handleStaffLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (username === 'admin' && password === 'admin123') {
      onLogin({
        id: 'u-1',
        username: 'admin',
        name: language === 'kh' ? 'ស៊ុន ពិសិដ្ឋ (Admin)' : 'Sun Piseth (Admin)',
        role: 'admin',
        lastLogin: new Date().toLocaleString(),
      });
    } else if (username === 'librarian' && password === 'lib123') {
      onLogin({
        id: 'u-2',
        username: 'librarian',
        name: language === 'kh' ? 'គង់ ធារី (Librarian)' : 'Kong Theary (Librarian)',
        role: 'librarian',
        lastLogin: new Date().toLocaleString(),
      });
    } else {
      setError(language === 'kh' ? 'ឈ្មោះអ្នកប្រើប្រាស់ ឬលេខកូដសម្ងាត់មិនត្រឹមត្រូវ!' : 'Invalid username or password!');
    }
  };

  const handleStudentLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const student = students.find(s => 
      (s.phoneNumber === studentPhone || s.phoneNumber === studentIdentifier) && 
      (s.name === studentIdentifier || s.studentId === studentIdentifier)
    );
    
    if (student) {
        onLogin({
          id: student.id,
          username: student.studentId,
          name: student.name,
          role: 'student',
          lastLogin: new Date().toLocaleString(),
        });
    } else {
      setError(language === 'kh' ? 'ព័ត៌មានសិស្សមិនត្រឹមត្រូវ!' : 'Invalid student information!');
    }
  };

  const quickLogin = (type: 'admin' | 'librarian') => {
    if (type === 'admin') {
      onLogin({
        id: 'u-1',
        username: 'admin',
        name: language === 'kh' ? 'ស៊ុន ពិសិដ្ឋ (Admin)' : 'Sun Piseth (Admin)',
        role: 'admin',
        lastLogin: new Date().toLocaleString(),
      });
    } else {
      onLogin({
        id: 'u-2',
        username: 'librarian',
        name: language === 'kh' ? 'គង់ ធារី (Librarian)' : 'Kong Theary (Librarian)',
        role: 'librarian',
        lastLogin: new Date().toLocaleString(),
      });
    }
  };

  return (
    <div id="login-container" className="min-h-screen flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden" style={{ background: 'linear-gradient(135deg, #dbeafe 0%, #ffffff 100%)' }}>
      {/* Absolute top bar for language change */}
      <div className="absolute top-4 right-4 flex items-center gap-2 bg-white/45 backdrop-blur-md px-3 py-1.5 rounded-full shadow-sm border border-white/60">
        <Globe className="w-4 h-4 text-slate-500" />
        <button
          onClick={() => setLanguage('kh')}
          className={`text-xs font-bold px-2 py-1 rounded-lg transition ${
            language === 'kh' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-600 hover:bg-white/40'
          }`}
        >
          ខ្មែរ
        </button>
        <button
          onClick={() => setLanguage('en')}
          className={`text-xs font-bold px-2 py-1 rounded-lg transition ${
            language === 'en' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-600 hover:bg-white/40'
          }`}
        >
          EN
        </button>
      </div>

      <div className="max-w-md w-full space-y-8 glass-panel-heavy p-8 rounded-2xl shadow-xl relative z-10 border border-white/80">
        {/* School Header */}
        <div className="text-center">
          <div className="mx-auto h-20 w-20 bg-blue-50/60 backdrop-blur rounded-2xl flex items-center justify-center border border-white mb-4 shadow-inner">
            <BookOpen className="h-10 w-10 text-blue-600 animate-pulse" />
          </div>
          <h2 className="text-xs font-extrabold text-blue-600 tracking-wider uppercase">
            {t.schoolName}
          </h2>
          <h1 className="mt-1 text-2xl font-black text-slate-900 tracking-tight leading-8">
            {t.tagline}
          </h1>
          <p className="mt-2 text-xs text-slate-500 font-medium">
            {t.loginTitle}
          </p>
        </div>

        <div className="flex bg-slate-100 rounded-xl p-1 mb-6">
          <button onClick={() => setLoginMode('staff')} className={`flex-1 py-2 text-xs font-bold rounded-lg transition ${loginMode === 'staff' ? 'bg-white shadow-sm text-blue-600' : 'text-slate-500'}`}>Staff</button>
          <button onClick={() => setLoginMode('student')} className={`flex-1 py-2 text-xs font-bold rounded-lg transition ${loginMode === 'student' ? 'bg-white shadow-sm text-blue-600' : 'text-slate-500'}`}>Student</button>
        </div>

        <form className="mt-6 space-y-5" onSubmit={loginMode === 'staff' ? handleStaffLogin : handleStudentLogin}>
          {error && (
            <div id="login-error" className="bg-red-50 border-l-4 border-red-500 p-3 rounded text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          <div className="space-y-4">
            {loginMode === 'staff' ? (
              <>
                <div>
                  <label htmlFor="username-input" className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    {t.username}
                  </label>
                  <input id="username-input" name="username" type="text" required value={username} onChange={(e) => setUsername(e.target.value)} placeholder="admin / librarian" className="px-3 py-2.5 block w-full rounded-xl text-slate-800 text-sm focus:outline-none transition glass-input" />
                </div>
                <div>
                  <label htmlFor="password-input" className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    {t.password}
                  </label>
                  <input id="password-input" name="password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="admin123 / lib123" className="px-3 py-2.5 block w-full rounded-xl text-slate-800 text-sm focus:outline-none transition glass-input" />
                </div>
              </>
            ) : (
              <>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Phone</label>
                  <input type="text" required value={studentPhone} onChange={(e) => setStudentPhone(e.target.value)} placeholder="012 345 678" className="px-3 py-2.5 block w-full rounded-xl text-slate-800 text-sm focus:outline-none transition glass-input" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Name / Card ID</label>
                  <input type="text" required value={studentIdentifier} onChange={(e) => setStudentIdentifier(e.target.value)} placeholder="Name or Student Card" className="px-3 py-2.5 block w-full rounded-xl text-slate-800 text-sm focus:outline-none transition glass-input" />
                </div>
              </>
            )}
          </div>

          <div>
            <button
              id="signin-btn"
              type="submit"
              disabled={isLoading}
              className="w-full flex justify-center py-3 px-4 border border-transparent rounded-xl text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-55 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition duration-150 shadow-md shadow-blue-500/20 cursor-pointer"
            >
              {isLoading ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                  {language === 'kh' ? 'កំពុងដំណើរការ...' : 'Processing...'}
                </span>
              ) : (
                t.loginBtn
              )}
            </button>
          </div>
        </form>

        <div className="relative flex py-2 items-center">
          <div className="flex-grow border-t border-slate-200/55"></div>
          <span className="flex-shrink mx-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">{language === 'kh' ? 'ឬចូលតាម' : 'OR CONNECT WITH'}</span>
          <div className="flex-grow border-t border-slate-200/55"></div>
        </div>

        <div>
          <button
            id="google-signin-btn"
            type="button"
            onClick={onGoogleLogin}
            disabled={isLoading}
            className="w-full flex items-center justify-center gap-2.5 py-3 px-4 border border-slate-200/80 hover:border-blue-500/50 rounded-xl text-sm font-bold text-slate-700 bg-white/70 hover:bg-blue-50/20 disabled:opacity-55 transition duration-150 shadow-sm cursor-pointer"
          >
            <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l3.66-2.85z" fill="#FBBC05" />
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.85c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
            </svg>
            <span>{language === 'kh' ? 'ចូលជាមួយ Google' : 'Sign in with Google'}</span>
          </button>
        </div>

        <div className="relative flex py-2 items-center">
          <div className="flex-grow border-t border-slate-200/55"></div>
          <span className="flex-shrink mx-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">{t.quickLogin}</span>
          <div className="flex-grow border-t border-slate-200/55"></div>
        </div>

        <div className="grid grid-cols-2 gap-3 mt-2">
          <button
            id="quick-admin-btn"
            onClick={() => quickLogin('admin')}
            className="flex items-center justify-center gap-1.5 py-2.5 px-3 border border-white/60 hover:border-blue-500 rounded-xl text-xs font-bold text-slate-700 bg-white/40 backdrop-blur hover:bg-blue-50/50 transition-all duration-150 cursor-pointer"
          >
            <Shield className="w-3.5 h-3.5 text-blue-600" />
            {language === 'kh' ? 'គណនី Admin' : 'Admin Login'}
          </button>
          <button
            id="quick-lib-btn"
            onClick={() => quickLogin('librarian')}
            className="flex items-center justify-center gap-1.5 py-2.5 px-3 border border-white/60 hover:border-blue-500 rounded-xl text-xs font-bold text-slate-700 bg-white/40 backdrop-blur hover:bg-blue-50/50 transition-all duration-150 cursor-pointer"
          >
            <UserCheck className="w-3.5 h-3.5 text-indigo-600" />
            {language === 'kh' ? 'គណនី បណ្ណារក្ស' : 'Librarian Login'}
          </button>
        </div>

        {/* Informative credentials footer */}
        <div className="text-center mt-6 text-[11px] text-slate-400 font-bold">
          <p>{language === 'kh' ? 'គណនីគំរូសាកល្បង៖' : 'Demo Credentials:'}</p>
          <div className="flex justify-center gap-4 mt-1 font-mono text-[10px]">
            <span>admin / admin123</span>
            <span>librarian / lib123</span>
          </div>
        </div>
      </div>
    </div>
  );
}
