import { Book, Student, BorrowRecord, Category, Language } from '../types';
import { translations } from '../utils/translations';
import { BookOpen, Calendar, AlertTriangle, CheckCircle, Users, Activity, BellRing, Phone, Send, Check, Clock, Mail, MessageSquare, Smartphone, X, TrendingUp } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, PieChart, Pie, LineChart, Line, Legend } from 'recharts';
import CategoryDistributionSummary from './CategoryDistributionSummary';
import LowQuantityWarning from './LowQuantityWarning';
import LowStockAlerts from './LowStockAlerts';
import BorrowingActivityTrend from './BorrowingActivityTrend';
import DailyAttendanceActivity from './DailyAttendanceActivity';
import LibraryMap from './LibraryMap';
import { useState, useMemo, useEffect } from 'react';
import { useToast } from '../context/ToastContext';
import schoolLogo from '../assets/images/school_logo_1783221279657.jpg';
import { motion, AnimatePresence } from 'motion/react';

interface DashboardProps {
  books: Book[];
  students: Student[];
  records: BorrowRecord[];
  categories: Category[];
  language: Language;
}

export default function Dashboard({ books, students, records, categories, language }: DashboardProps) {
  const t = translations[language];

  const [currentTime, setCurrentTime] = useState<Date>(new Date());
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const toKhmerDigits = (numStr: string | number): string => {
    const khmerNums = ['០', '១', '២', '៣', '៤', '៥', '៦', '៧', '៨', '៩'];
    return String(numStr).replace(/[0-9]/g, (w) => khmerNums[parseInt(w)]);
  };

  const getKhmerWeekday = (day: number) => {
    const days = ['ថ្ងៃអាទិត្យ', 'ថ្ងៃច័ន្ទ', 'ថ្ងៃអង្គារ', 'ថ្ងៃពុធ', 'ថ្ងៃព្រហស្បតិ៍', 'ថ្ងៃសុក្រ', 'ថ្ងៃសៅរ៍'];
    return days[day];
  };

  const getKhmerMonth = (month: number) => {
    const months = ['មករា', 'កុម្ភៈ', 'មីនា', 'មេសា', 'ឧសភា', 'មិថុនា', 'កក្កដា', 'សីហា', 'កញ្ញា', 'តុលា', 'វិច្ឆិកា', 'ធ្នូ'];
    return months[month];
  };

  const formatKhmerDate = (date: Date) => {
    const dayName = getKhmerWeekday(date.getDay());
    const dayNum = toKhmerDigits(date.getDate());
    const monthName = getKhmerMonth(date.getMonth());
    const yearNum = toKhmerDigits(date.getFullYear());
    return `${dayName} ទី${dayNum} ខែ${monthName} ឆ្នាំ${yearNum}`;
  };

  const formatEnglishDate = (date: Date) => {
    const options: Intl.DateTimeFormatOptions = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    return date.toLocaleDateString('en-US', options);
  };

  const formatTime = (date: Date, lang: 'kh' | 'en') => {
    let hours = date.getHours();
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12;
    const hoursStr = String(hours).padStart(2, '0');
    
    if (lang === 'kh') {
      const ampmKh = ampm === 'AM' ? 'ព្រឹក' : 'ល្ងាច';
      return `${toKhmerDigits(hoursStr)}:${toKhmerDigits(minutes)}:${toKhmerDigits(seconds)} ${ampmKh}`;
    } else {
      return `${hoursStr}:${minutes}:${seconds} ${ampm}`;
    }
  };

  const { showSuccess } = useToast();
  const [activeTab, setActiveTab] = useState<'due' | 'overdue'>('due');
  const [sendingReminders, setSendingReminders] = useState<{ [key: string]: boolean }>({});
  const [sentReminders, setSentReminders] = useState<{ [key: string]: boolean }>({});

  const [activeReminder, setActiveReminder] = useState<{
    record: BorrowRecord;
    book: Book;
    student: Student;
  } | null>(null);
  const [reminderMode, setReminderMode] = useState<'sms' | 'email'>('sms');
  const [reminderPhone, setReminderPhone] = useState('');
  const [reminderEmail, setReminderEmail] = useState('');
  const [reminderMessage, setReminderMessage] = useState('');
  const [reminderSubject, setReminderSubject] = useState('');
  const [isSendingSimulated, setIsSendingSimulated] = useState(false);
  const [simulationStep, setSimulationStep] = useState<number>(0);
  const [availabilityBarView, setAvailabilityBarView] = useState<'overall' | 'category'>('overall');

  const todayStr = new Date().toISOString().split('T')[0];

  function getDaysBetween(startStr: string, endStr: string): number {
    if (!startStr || !endStr) return 0;
    const start = new Date(startStr);
    const end = new Date(endStr);
    start.setHours(12, 0, 0, 0);
    end.setHours(12, 0, 0, 0);
    const diffTime = end.getTime() - start.getTime();
    return Math.floor(diffTime / (1000 * 60 * 60 * 24));
  }

  const openReminderModal = (rec: BorrowRecord) => {
    const book = books.find(b => b.id === rec.bookId);
    const student = students.find(s => s.id === rec.studentId);
    if (!book || !student) return;

    setActiveReminder({ record: rec, book, student });
    setReminderMode('sms');
    setReminderPhone(student.phoneNumber || '012 345 678');
    setReminderEmail(`${student.studentId.toLowerCase()}@student.edu.kh`);
    
    const days = Math.max(1, getDaysBetween(rec.dueDate, todayStr));
    const msg = language === 'kh'
      ? `ជម្រាបសួរ ${student.name}! នេះជាសាររំលឹកពីបណ្ណាល័យវិទ្យាល័យ ហ៊ុន សែន អណ្ដូងមាស។ សៀវភៅ «${book.title}» ដែលអ្នកបានខ្ចីគឺហួសកាលកំណត់ចំនួន ${days} ថ្ងៃហើយ។ សូមមេត្តាយកសៀវភៅមកសងវិញឱ្យបានឆាប់បំផុត។ សូមអរគុណ!`
      : `Hello ${student.name}, this is a reminder from the Hun Sen Andoung Meas High School Library. The book "${book.title}" you borrowed is overdue by ${days} days. Please return it as soon as possible. Thank you!`;
    
    const subject = language === 'kh'
      ? `សេចក្តីជូនដំណឹងអំពីការហួសកាលកំណត់សងសៀវភៅ - ${student.name}`
      : `Overdue Book Notice - ${student.name}`;

    setReminderMessage(msg);
    setReminderSubject(subject);
  };

  const handleTriggerSimulatedReminder = () => {
    if (!activeReminder) return;
    setIsSendingSimulated(true);
    setSimulationStep(1);

    // Step 1: Connecting (500ms)
    setTimeout(() => {
      setSimulationStep(2);
      // Step 2: Auth / Relay (500ms)
      setTimeout(() => {
        setSimulationStep(3);
        // Step 3: Delivering (500ms)
        setTimeout(() => {
          setIsSendingSimulated(false);
          setSimulationStep(0);
          
          const recordId = activeReminder.record.id;
          setSentReminders(prev => ({ ...prev, [recordId]: true }));
          
          const channelLabel = reminderMode === 'sms'
            ? (language === 'kh' ? `SMS ទៅកាន់លេខ ${reminderPhone}` : `SMS to ${reminderPhone}`)
            : (language === 'kh' ? `Email ទៅកាន់ ${reminderEmail}` : `Email to ${reminderEmail}`);
            
          const msg = language === 'kh'
            ? `បានផ្ញើសាររំលឹក (${channelLabel}) ទៅកាន់ ${activeReminder.student.name} ដោយជោគជ័យ!`
            : `Overdue reminder (${channelLabel}) sent successfully to ${activeReminder.student.name}!`;
            
          showSuccess(msg);
          setActiveReminder(null);
        }, 500);
      }, 500);
    }, 500);
  };

  const activeRecords = records.filter(r => r.status === 'borrowed' || r.status === 'overdue' || !r.returnDate);
  const dueTodayRecords = activeRecords.filter(r => r.dueDate === todayStr);
  const overdueRecords = activeRecords.filter(r => r.dueDate < todayStr);

  const formatDaysOverdue = (days: number) => {
    if (language === 'kh') {
      return `ហួសកំណត់ ${days} ថ្ងៃ`;
    }
    return `${days} ${days === 1 ? 'day' : 'days'} overdue`;
  };

  const handleSendReminder = (recordId: string, studentName: string, bookTitle: string, phoneNumber?: string) => {
    setSendingReminders(prev => ({ ...prev, [recordId]: true }));
    
    setTimeout(() => {
      setSendingReminders(prev => ({ ...prev, [recordId]: false }));
      setSentReminders(prev => ({ ...prev, [recordId]: true }));
      
      const channelText = phoneNumber 
        ? (language === 'kh' ? `តាមរយៈលេខទូរសព្ទ ${phoneNumber}` : `to phone ${phoneNumber}`)
        : (language === 'kh' ? `តាមរយៈប្រព័ន្ធក្នុងសាលា` : `via in-app notification`);
        
      const msg = language === 'kh'
        ? `បានផ្ញើសាររំលឹកទៅកាន់សិស្ស "${studentName}" (${channelText}) សម្រាប់សៀវភៅ "${bookTitle}" ដោយជោគជ័យ!`
        : `Reminder notification dispatched successfully to ${studentName} (${channelText}) for "${bookTitle}"!`;
        
      showSuccess(msg);
    }, 800);
  };

  // Dynamic statistics calculations
  const totalBooks = books.length;
  const borrowedBooks = books.filter(b => b.status === 'borrowed').length;
  const returnedRecords = records.filter(r => r.status === 'returned').length;
  const overdueBooks = books.filter(b => b.status === 'overdue').length;
  const totalStudents = students.length;

  // Pie chart data for Book Status
  const statusCounts = {
    available: books.filter(b => b.status === 'available').length,
    borrowed: books.filter(b => b.status === 'borrowed').length,
    overdue: books.filter(b => b.status === 'overdue').length,
    lost: books.filter(b => b.status === 'lost').length,
  };

  const statusPieData = [
    { name: t.available, value: statusCounts.available, color: '#10B981' }, // Green
    { name: t.borrowed, value: statusCounts.borrowed, color: '#3B82F6' }, // Blue
    { name: t.overdue, value: statusCounts.overdue, color: '#EF4444' }, // Red
    { name: t.lost, value: statusCounts.lost, color: '#F59E0B' }, // Amber
  ].filter(d => d.value > 0);

  // Bar chart data for Book Categories
  const categoryStats = categories.map(cat => {
    const count = books.filter(b => b.categoryId === cat.id).length;
    return {
      name: language === 'kh' ? cat.nameKh : cat.nameEn,
      count,
    };
  });

  // Borrowed vs. Available books comparison data
  const overallBorrowedVsAvailableData = useMemo(() => {
    const availableCount = books.filter(b => b.status === 'available').length;
    const borrowedCount = books.filter(b => b.status === 'borrowed' || b.status === 'overdue').length;
    return [
      {
        name: language === 'kh' ? 'អាចខ្ចីបាន' : 'Available',
        count: availableCount,
        fill: '#10B981',
      },
      {
        name: language === 'kh' ? 'កំពុងខ្ចី' : 'Borrowed',
        count: borrowedCount,
        fill: '#3B82F6',
      }
    ];
  }, [books, language]);

  const categoryBorrowedVsAvailableData = useMemo(() => {
    return categories.map(cat => {
      const catBooks = books.filter(b => b.categoryId === cat.id);
      const available = catBooks.filter(b => b.status === 'available').length;
      const borrowed = catBooks.filter(b => b.status === 'borrowed' || b.status === 'overdue').length;
      return {
        name: language === 'kh' ? cat.nameKh : cat.nameEn,
        [language === 'kh' ? 'អាចខ្ចីបាន' : 'Available']: available,
        [language === 'kh' ? 'កំពុងខ្ចី' : 'Borrowed']: borrowed,
      };
    });
  }, [books, categories, language]);

  // Monthly borrowing trends for the current year
  const monthlyTrendData = useMemo(() => {
    const currentYear = new Date().getFullYear();
    const monthsKh = [
      'មករា', 'កុម្ភៈ', 'មីនា', 'មេសា', 'ឧសភា', 'មិថុនា',
      'កក្កដា', 'សីហា', 'កញ្ញា', 'តុលា', 'វិច្ឆិកា', 'ធ្នូ'
    ];
    const monthsEn = [
      'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
      'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
    ];

    return Array.from({ length: 12 }, (_, index) => {
      const monthStr = String(index + 1).padStart(2, '0');
      const yearMonthPrefix = `${currentYear}-${monthStr}`;
      
      const monthRecords = records.filter(r => r.borrowDate.startsWith(yearMonthPrefix));
      const borrowedCount = monthRecords.length;

      return {
        monthLabel: language === 'kh' ? monthsKh[index] : monthsEn[index],
        borrowed: borrowedCount,
      };
    });
  }, [records, language]);

  // Recent activity logs (mapping actual records for chronological authenticity)
  const recentActivities = [...records]
    .sort((a, b) => {
      const dateA = a.returnDate || a.borrowDate;
      const dateB = b.returnDate || b.borrowDate;
      return new Date(dateB).getTime() - new Date(dateA).getTime();
    })
    .slice(0, 5)
    .map(rec => {
      const book = books.find(b => b.id === rec.bookId);
      const student = students.find(s => s.id === rec.studentId);
      return {
        id: rec.id,
        bookTitle: book?.title || 'Unknown Book',
        studentName: student?.name || 'Unknown Student',
        action: rec.status === 'returned' 
          ? (language === 'kh' ? 'សងត្រឡប់មកវិញ' : 'Returned')
          : rec.status === 'overdue'
          ? (language === 'kh' ? 'ហួសកាលកំណត់' : 'Marked Overdue')
          : (language === 'kh' ? 'បានខ្ចី' : 'Borrowed'),
        date: rec.returnDate || rec.borrowDate,
        status: rec.status,
      };
    });

  return (
    <div id="dashboard-view" className="space-y-6">
      {/* Page Title & Welcome Banner */}
      <div className="bg-gradient-to-r from-blue-900/95 to-indigo-950/95 rounded-3xl p-6 text-white shadow-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border border-white/10">
        <div>
          <h1 className="text-2xl font-black tracking-tight flex items-center gap-2">
            <div className="w-8 h-8 rounded-full overflow-hidden border border-white/20">
              <img src={schoolLogo} alt="School Logo" className="w-full h-full object-cover" />
            </div>
            {t.appName}
          </h1>
          <p className="text-xs text-blue-200 font-bold mt-1">
            {language === 'kh' 
              ? 'សូមស្វាគមន៍មកកាន់ប្រព័ន្ធគ្រប់គ្រងបណ្ណាល័យសាលាជាផ្លូវការរបស់វិទ្យាល័យអណ្ដូងមាស'
              : 'Welcome to the official library management software for Hun Sen Andoung Meas High School.'}
          </p>
        </div>
        <div className="bg-white/15 backdrop-blur border border-white/20 px-4 py-2.5 rounded-2xl flex items-center gap-3 shadow-inner">
          <div className="p-1.5 bg-white/10 rounded-lg text-white shrink-0">
            <Clock className="w-4 h-4 text-blue-200" />
          </div>
          <div className="text-left">
            <p className="text-xs font-black font-mono tracking-tight leading-none text-white">
              {formatTime(currentTime, language)}
            </p>
            <p className="text-[10px] text-blue-200 font-bold mt-1 leading-none">
              {language === 'kh' ? formatKhmerDate(currentTime) : formatEnglishDate(currentTime)}
            </p>
          </div>
        </div>
      </div>

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Total Books Card */}
        <div id="metric-total-books" className="glass-card p-5 rounded-2xl hover:bg-white/65 transition-all flex items-center gap-4 hover:shadow-md border border-white/70">
          <div className="p-3 bg-blue-100/50 text-blue-600 rounded-xl border border-blue-200/40">
            <BookOpen className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">{t.totalBooks}</p>
            <h3 className="text-2xl font-black text-slate-800 leading-tight mt-0.5">{totalBooks}</h3>
          </div>
        </div>

        {/* Borrowed Books Card */}
        <div id="metric-borrowed-books" className="glass-card p-5 rounded-2xl hover:bg-white/65 transition-all flex items-center gap-4 hover:shadow-md border border-white/70">
          <div className="p-3 bg-amber-100/50 text-amber-600 rounded-xl border border-amber-200/40">
            <Calendar className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">{t.borrowedBooks}</p>
            <h3 className="text-2xl font-black text-slate-800 leading-tight mt-0.5">{borrowedBooks}</h3>
          </div>
        </div>

        {/* Returned Books Card */}
        <div id="metric-returned-books" className="glass-card p-5 rounded-2xl hover:bg-white/65 transition-all flex items-center gap-4 hover:shadow-md border border-white/70">
          <div className="p-3 bg-green-100/50 text-green-600 rounded-xl border border-green-200/40">
            <CheckCircle className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">{t.returnedBooks}</p>
            <h3 className="text-2xl font-black text-slate-800 leading-tight mt-0.5">{returnedRecords}</h3>
          </div>
        </div>

        {/* Overdue Books Card */}
        <div id="metric-overdue-books" className="glass-card p-5 rounded-2xl hover:bg-white/65 transition-all flex items-center gap-4 hover:shadow-md border border-white/70">
          <div className="p-3 bg-red-100/50 text-red-600 rounded-xl border border-red-200/40 animate-pulse">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">{t.overdueBooks}</p>
            <h3 className="text-2xl font-black text-slate-800 leading-tight mt-0.5">{overdueBooks}</h3>
          </div>
        </div>

        {/* Total Students Card */}
        <div id="metric-total-students" className="glass-card p-5 rounded-2xl hover:bg-white/65 transition-all flex items-center gap-4 col-span-2 lg:col-span-1 hover:shadow-md border border-white/70">
          <div className="p-3 bg-indigo-100/50 text-indigo-600 rounded-xl border border-indigo-200/40">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">{t.totalStudents}</p>
            <h3 className="text-2xl font-black text-slate-800 leading-tight mt-0.5">{totalStudents}</h3>
          </div>
        </div>
      </div>

      {/* Due Today & Overdue Alerts Desk */}
      <div id="alerts-desk-section" className="glass-panel rounded-3xl p-6 border border-white/60 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-rose-50 border border-rose-100 text-rose-600 rounded-2xl">
              <BellRing className="w-5 h-5 animate-bounce" />
            </div>
            <div>
              <h2 className="text-sm font-black text-slate-800 uppercase tracking-wider">
                {language === 'kh' ? 'ផ្ទាំងគ្រប់គ្រងការរំលឹកកាលបរិច្ឆេទ & ហួសកំណត់' : 'Due & Overdue Alerts Desk'}
              </h2>
              <p className="text-[10px] font-bold text-slate-400 mt-0.5">
                {language === 'kh' ? 'ពិនិត្យមើលសៀវភៅដែលត្រូវសងថ្ងៃនេះ និងសៀវភៅហួសកាលកំណត់សង' : 'Monitor books due today and actively manage overdue borrowings'}
              </p>
            </div>
          </div>

          {/* Tab Toggles */}
          <div className="flex gap-1 bg-slate-100/80 p-1 rounded-xl self-start">
            <button
              onClick={() => setActiveTab('due')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
                activeTab === 'due' 
                  ? 'bg-white text-slate-800 shadow-sm' 
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <span>{language === 'kh' ? 'ត្រូវសងថ្ងៃនេះ' : 'Due Today'}</span>
              <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${
                dueTodayRecords.length > 0 
                  ? 'bg-amber-100 text-amber-700' 
                  : 'bg-slate-200/60 text-slate-500'
              }`}>
                {dueTodayRecords.length}
              </span>
            </button>
            <button
              onClick={() => setActiveTab('overdue')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
                activeTab === 'overdue' 
                  ? 'bg-white text-slate-800 shadow-sm' 
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <span>{language === 'kh' ? 'ហួសកំណត់សង' : 'Overdue'}</span>
              <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${
                overdueRecords.length > 0 
                  ? 'bg-red-100 text-red-700' 
                  : 'bg-slate-200/60 text-slate-500'
              }`}>
                {overdueRecords.length}
              </span>
            </button>
          </div>
        </div>

        {/* List of alerts */}
        <div className="space-y-4">
          {activeTab === 'due' ? (
            dueTodayRecords.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {dueTodayRecords.map(rec => {
                  const book = books.find(b => b.id === rec.bookId);
                  const student = students.find(s => s.id === rec.studentId);
                  const isSending = sendingReminders[rec.id];
                  const isSent = sentReminders[rec.id];

                  return (
                    <div key={rec.id} className="flex flex-col justify-between bg-amber-50/40 border border-amber-100 p-4 rounded-2xl shadow-sm hover:shadow-md transition">
                      <div className="space-y-3">
                        <div className="flex justify-between items-start gap-2">
                          <span className="inline-flex px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-black border border-amber-200/30">
                            {language === 'kh' ? 'ថ្ងៃនេះ' : 'Today'}
                          </span>
                          <span className="text-[10px] font-mono font-bold text-slate-400">
                            ID: {student?.studentId || '-'}
                          </span>
                        </div>

                        <div>
                          <p className="text-xs font-black text-slate-800 line-clamp-1">
                            {book?.title || 'Unknown Book'}
                          </p>
                          <p className="text-[10px] text-slate-400 font-bold font-mono">
                            Barcode: {book?.barcode || '-'}
                          </p>
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-[11px] bg-white/60 p-2.5 rounded-xl border border-slate-100">
                          <div>
                            <span className="text-slate-400 font-medium block">{language === 'kh' ? 'ឈ្មោះសិស្ស' : 'Student'}</span>
                            <span className="font-bold text-slate-700">{student?.name || 'Unknown'}</span>
                          </div>
                          <div>
                            <span className="text-slate-400 font-medium block">{language === 'kh' ? 'ថ្នាក់/បន្ទប់' : 'Class'}</span>
                            <span className="font-bold font-mono text-slate-700">{student?.classGrade || 'N/A'}</span>
                          </div>
                          {student?.phoneNumber && (
                            <div className="col-span-2 border-t border-slate-100 pt-1.5 mt-0.5 flex items-center gap-1.5 text-slate-600 font-bold">
                              <Phone className="w-3.5 h-3.5 text-slate-400" />
                              <span className="font-mono">{student.phoneNumber}</span>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="mt-4 pt-3 border-t border-slate-100/60 flex justify-end">
                        <button
                          type="button"
                          disabled={isSending || isSent}
                          onClick={() => openReminderModal(rec)}
                          className={`w-full sm:w-auto px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer border ${
                            isSent 
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-700 cursor-not-allowed'
                              : isSending
                              ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                              : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-700 hover:text-slate-900 shadow-sm hover:border-slate-300'
                          }`}
                        >
                          {isSent ? (
                            <>
                              <Check className="w-4 h-4" />
                              <span>{language === 'kh' ? 'បានផ្ញើ ✓' : 'Sent ✓'}</span>
                            </>
                          ) : isSending ? (
                            <>
                              <span className="w-3.5 h-3.5 border-2 border-slate-400 border-t-transparent rounded-full animate-spin"></span>
                              <span>{language === 'kh' ? 'កំពុងផ្ញើ...' : 'Sending...'}</span>
                            </>
                          ) : (
                            <>
                              <Send className="w-3.5 h-3.5" />
                              <span>{language === 'kh' ? 'ផ្ញើសាររំលឹក' : 'Send Reminder'}</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="bg-slate-50/50 border border-slate-200/50 rounded-2xl py-12 px-6 text-center flex flex-col items-center gap-3">
                <CheckCircle className="w-10 h-10 text-emerald-500" />
                <div>
                  <h4 className="text-xs font-black text-slate-800 uppercase tracking-widest">{language === 'kh' ? 'មិនមានសៀវភៅត្រូវសងថ្ងៃនេះទេ' : 'No books due today'}</h4>
                  <p className="text-[10px] font-bold text-slate-400 mt-1">{language === 'kh' ? 'ការងារល្អ! គណនីទាំងអស់មានសភាពធម្មតា។' : 'Outstanding! All borrowings are currently in good standing.'}</p>
                </div>
              </div>
            )
          ) : (
            overdueRecords.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {overdueRecords.map(rec => {
                  const book = books.find(b => b.id === rec.bookId);
                  const student = students.find(s => s.id === rec.studentId);
                  const isSending = sendingReminders[rec.id];
                  const isSent = sentReminders[rec.id];
                  const days = getDaysBetween(rec.dueDate, todayStr);

                  return (
                    <div key={rec.id} className="flex flex-col justify-between bg-rose-50/40 border border-rose-100 p-4 rounded-2xl shadow-sm hover:shadow-md transition">
                      <div className="space-y-3">
                        <div className="flex justify-between items-start gap-2">
                          <span className="inline-flex px-2 py-0.5 rounded bg-rose-100 text-rose-800 text-[10px] font-black border border-rose-200/30">
                            {formatDaysOverdue(days)}
                          </span>
                          <span className="text-[10px] font-mono font-bold text-slate-400">
                            ID: {student?.studentId || '-'}
                          </span>
                        </div>

                        <div>
                          <p className="text-xs font-black text-slate-800 line-clamp-1">
                            {book?.title || 'Unknown Book'}
                          </p>
                          <p className="text-[10px] text-slate-400 font-bold font-mono">
                            Barcode: {book?.barcode || '-'}
                          </p>
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-[11px] bg-white/60 p-2.5 rounded-xl border border-slate-100">
                          <div>
                            <span className="text-slate-400 font-medium block">{language === 'kh' ? 'ឈ្មោះសិស្ស' : 'Student'}</span>
                            <span className="font-bold text-slate-700">{student?.name || 'Unknown'}</span>
                          </div>
                          <div>
                            <span className="text-slate-400 font-medium block">{language === 'kh' ? 'ថ្នាក់/បន្ទប់' : 'Class'}</span>
                            <span className="font-bold font-mono text-slate-700">{student?.classGrade || 'N/A'}</span>
                          </div>
                          <div className="col-span-2 border-t border-slate-100 pt-1.5 mt-0.5 flex flex-col gap-1 text-[10px] font-semibold text-slate-500">
                            <span className="flex items-center gap-1.5 font-bold text-rose-600">
                              <Clock className="w-3.5 h-3.5" />
                              <span>{language === 'kh' ? `កាលកំណត់៖ ${rec.dueDate}` : `Due: ${rec.dueDate}`}</span>
                            </span>
                            {student?.phoneNumber && (
                              <span className="flex items-center gap-1.5 font-bold text-slate-600 mt-1 font-mono text-[11px]">
                                <Phone className="w-3.5 h-3.5 text-slate-400" />
                                <span>{student.phoneNumber}</span>
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 pt-3 border-t border-slate-100/60 flex justify-end">
                        <button
                          type="button"
                          disabled={isSending || isSent}
                          onClick={() => openReminderModal(rec)}
                          className={`w-full sm:w-auto px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer border ${
                            isSent 
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-700 cursor-not-allowed'
                              : isSending
                              ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                              : 'bg-rose-600 hover:bg-rose-700 border-rose-600 hover:border-rose-700 text-white shadow-sm'
                          }`}
                        >
                          {isSent ? (
                            <>
                              <Check className="w-4 h-4" />
                              <span>{language === 'kh' ? 'បានផ្ញើ ✓' : 'Sent ✓'}</span>
                            </>
                          ) : isSending ? (
                            <>
                              <span className="w-3.5 h-3.5 border-2 border-slate-400 border-t-transparent rounded-full animate-spin"></span>
                              <span>{language === 'kh' ? 'កំពុងផ្ញើ...' : 'Sending...'}</span>
                            </>
                          ) : (
                            <>
                              <Send className="w-3.5 h-3.5" />
                              <span>{language === 'kh' ? 'ផ្ញើសាររំលឹក' : 'Send Reminder'}</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="bg-slate-50/50 border border-slate-200/50 rounded-2xl py-12 px-6 text-center flex flex-col items-center gap-3">
                <CheckCircle className="w-10 h-10 text-emerald-500" />
                <div>
                  <h4 className="text-xs font-black text-slate-800 uppercase tracking-widest">{language === 'kh' ? 'មិនមានសៀវភៅហួសកំណត់សងទេ' : 'No overdue books'}</h4>
                  <p className="text-[10px] font-bold text-slate-400 mt-1">{language === 'kh' ? 'ការងារល្អ! គណនីទាំងអស់មានសភាពធម្មតា។' : 'Outstanding! All borrowings are currently in good standing.'}</p>
                </div>
              </div>
            )
          )}
        </div>
      </div>

      {/* Library Map Section */}
      <LibraryMap 
        books={books} 
        categories={categories} 
        language={language} 
      />

      {/* Category Inventory Summary Component */}
      <CategoryDistributionSummary 
        books={books} 
        categories={categories} 
        language={language} 
      />

      {/* 30-Day Borrowing & Return Trends */}
      <BorrowingActivityTrend 
        records={records} 
        language={language} 
      />

      {/* Daily Attendance & Activity */}
      <DailyAttendanceActivity 
        records={records} 
        language={language} 
      />

      {/* Graphical Insights section */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Books by Category Bar Chart */}
        <div className="glass-panel p-6 rounded-2xl border border-white/60 shadow-sm lg:col-span-2 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-black text-slate-800 uppercase tracking-wider mb-4 flex items-center gap-2">
              <Activity className="w-4 h-4 text-blue-600" />
              {language === 'kh' ? 'ស្ថិតិសៀវភៅតាមមុខវិជ្ជា/ប្រភេទ' : 'Books Distribution by Subject Category'}
            </h3>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryStats} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0/50" />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748B' }} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#64748B' }} tickLine={false} axisLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: 'rgba(255, 255, 255, 0.85)', backdropFilter: 'blur(12px)', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.6)', fontSize: '12px' }}
                />
                <Bar dataKey="count" fill="#3B82F6" radius={[4, 4, 0, 0]}>
                  {categoryStats.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={index % 2 === 0 ? '#3B82F6' : '#6366F1'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Book Availability Status Pie Chart */}
        <div className="glass-panel p-6 rounded-2xl border border-white/60 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-black text-slate-800 uppercase tracking-wider mb-4 flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-600" />
              {language === 'kh' ? 'អត្រាស្ថានភាពសៀវភៅបច្ចុប្បន្ន' : 'Book Availability Rates'}
            </h3>
          </div>
          {statusPieData.length > 0 ? (
            <div className="h-44 relative flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusPieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={75}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {statusPieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute text-center">
                <p className="text-2xl font-black text-slate-800">{totalBooks}</p>
                <p className="text-[10px] text-slate-400 uppercase font-black tracking-wider">{language === 'kh' ? 'សៀវភៅសរុប' : 'Total Items'}</p>
              </div>
            </div>
          ) : (
            <div className="h-44 flex items-center justify-center text-xs text-slate-400">
              No status records to visualize
            </div>
          )}
          <div className="grid grid-cols-2 gap-2 text-xs pt-4 border-t border-white/50">
            {statusPieData.map((d, i) => (
              <div key={i} className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: d.color }}></span>
                <span className="text-slate-500 font-bold truncate">{d.name}: <b>{d.value}</b></span>
              </div>
            ))}
          </div>
        </div>

        {/* Book Category Distribution Pie Chart */}
        <div className="glass-panel p-6 rounded-2xl border border-white/60 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-black text-slate-800 uppercase tracking-wider mb-4 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-indigo-600" />
              {language === 'kh' ? 'ចំណែកតាមប្រភេទសៀវភៅ' : 'Category Distribution'}
            </h3>
          </div>
          {categoryStats.length > 0 ? (
            <div className="h-44 relative flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryStats}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={75}
                    paddingAngle={3}
                    dataKey="count"
                  >
                    {categoryStats.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={['#3B82F6', '#6366F1', '#8B5CF6', '#A78BFA', '#C4B5FD'][index % 5]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-44 flex items-center justify-center text-xs text-slate-400">
              No categories to visualize
            </div>
          )}
          <div className="grid grid-cols-2 gap-2 text-xs pt-4 border-t border-white/50 max-h-24 overflow-y-auto">
            {categoryStats.map((d, i) => (
              <div key={i} className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: ['#3B82F6', '#6366F1', '#8B5CF6', '#A78BFA', '#C4B5FD'][i % 5] }}></span>
                <span className="text-slate-500 font-bold truncate">{d.name}: <b>{d.count}</b></span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Advanced Analytical Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Borrowed vs. Available Books Bar Chart */}
        <div id="borrowed-vs-available-chart" className="glass-panel p-6 rounded-3xl border border-white/60 shadow-sm flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
            <div>
              <h3 className="text-sm font-black text-slate-800 uppercase tracking-wider flex items-center gap-2">
                <BarChart className="w-4.5 h-4.5 text-blue-600" />
                {language === 'kh' ? 'ការប្រៀបធៀប សៀវភៅអាចខ្ចីបាន VS កំពុងខ្ចី' : 'Available vs. Borrowed Books'}
              </h3>
              <p className="text-[10px] font-bold text-slate-400 mt-0.5">
                {language === 'kh' ? 'ស្ថិតិប្រៀបធៀបសៀវភៅក្នុងបណ្ណាល័យ និងសៀវភៅដែលសិស្សកំពុងខ្ចី' : 'Comparison of stock availability and active borrowings'}
              </p>
            </div>
            
            {/* View Toggle */}
            <div className="flex gap-1 bg-slate-100 p-1 rounded-xl shrink-0 self-start sm:self-center">
              <button
                type="button"
                onClick={() => setAvailabilityBarView('overall')}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold transition cursor-pointer ${
                  availabilityBarView === 'overall'
                    ? 'bg-white text-slate-800 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {language === 'kh' ? 'សរុប' : 'Overall'}
              </button>
              <button
                type="button"
                onClick={() => setAvailabilityBarView('category')}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold transition cursor-pointer ${
                  availabilityBarView === 'category'
                    ? 'bg-white text-slate-800 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {language === 'kh' ? 'តាមប្រភេទ' : 'By Category'}
              </button>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              {availabilityBarView === 'overall' ? (
                <BarChart data={overallBorrowedVsAvailableData} margin={{ top: 15, right: 15, left: -20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748B', fontWeight: 'bold' }} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: '#64748B' }} tickLine={false} axisLine={false} />
                  <Tooltip 
                    cursor={{ fill: 'rgba(0, 0, 0, 0.02)' }}
                    contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.95)', color: '#fff', borderRadius: '12px', border: 'none', fontSize: '11px' }}
                  />
                  <Bar dataKey="count" radius={[8, 8, 0, 0]} maxBarSize={60}>
                    {overallBorrowedVsAvailableData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              ) : (
                <BarChart data={categoryBorrowedVsAvailableData} margin={{ top: 15, right: 15, left: -20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                  <XAxis dataKey="name" tick={{ fontSize: 9, fill: '#64748B' }} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: '#64748B' }} tickLine={false} axisLine={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.95)', color: '#fff', borderRadius: '12px', border: 'none', fontSize: '11px' }}
                  />
                  <Legend verticalAlign="top" height={36} iconType="circle" iconSize={8} wrapperStyle={{ fontSize: '10px', fontWeight: 'bold' }} />
                  <Bar dataKey={language === 'kh' ? 'ដែលអាចខ្ចីបាន' : 'Available'} fill="#10B981" radius={[4, 4, 0, 0]} />
                  <Bar dataKey={language === 'kh' ? 'កំពុងខ្ចី' : 'Borrowed'} fill="#3B82F6" radius={[4, 4, 0, 0]} />
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>

        {/* Monthly Borrowing Trends Line Chart */}
        <div id="monthly-borrowing-trends-chart" className="glass-panel p-6 rounded-3xl border border-white/60 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-black text-slate-800 uppercase tracking-wider mb-1 flex items-center gap-2">
              <TrendingUp className="w-4.5 h-4.5 text-indigo-600" />
              {language === 'kh' ? `និន្នាការខ្ចីសៀវភៅប្រចាំខែ ឆ្នាំ ${new Date().getFullYear()}` : `Monthly Borrowing Trends (${new Date().getFullYear()})`}
            </h3>
            <p className="text-[10px] font-bold text-slate-400 mt-0.5 mb-4">
              {language === 'kh' ? 'ការតាមដានការខ្ចីសៀវភៅប្រចាំខែក្នុងឆ្នាំនេះ ដើម្បីវិភាគពីតម្រូវការសិស្ស' : 'Monthly overview of library checkout performance and volume throughout the current year'}
            </p>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyTrendData} margin={{ top: 15, right: 15, left: -20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis dataKey="monthLabel" tick={{ fontSize: 9, fill: '#64748B', fontWeight: 'bold' }} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#64748B' }} tickLine={false} axisLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.95)', color: '#fff', borderRadius: '12px', border: 'none', fontSize: '11px' }}
                />
                <Legend verticalAlign="top" height={36} iconType="circle" iconSize={8} wrapperStyle={{ fontSize: '10px', fontWeight: 'bold' }} />
                <Line 
                  type="monotone" 
                  dataKey="borrowed" 
                  name={language === 'kh' ? 'ការខ្ចីសៀវភៅ' : 'Books Borrowed'} 
                  stroke="#6366F1" 
                  strokeWidth={3} 
                  dot={{ r: 4, strokeWidth: 2, fill: '#fff' }} 
                  activeDot={{ r: 6, strokeWidth: 0 }} 
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Alerts and Activity Logs Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Low Stock & Borrow Alerts Widget */}
        <div className="lg:col-span-3">
          <LowStockAlerts 
            books={books} 
            records={records}
            students={students}
            categories={categories} 
            language={language} 
            onRemindStudent={openReminderModal}
          />
        </div>

        {/* Recent Activities Section */}
        <div className="lg:col-span-2 glass-panel rounded-3xl p-6 border border-white/60 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-black text-slate-800 uppercase tracking-wider mb-5 flex items-center gap-2">
              <Activity className="w-4.5 h-4.5 text-blue-600" />
              {t.recentActivity}
            </h3>
            <div id="recent-activities-list" className="flow-root max-h-[380px] overflow-y-auto pr-1">
              <ul className="-mb-8">
                <AnimatePresence initial={false}>
                  {recentActivities.length > 0 ? (
                    recentActivities.map((activity, activityIdx) => (
                      <motion.li
                        key={activity.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        transition={{ type: "spring", stiffness: 350, damping: 25 }}
                        layout
                      >
                        <div className="relative pb-8">
                          {activityIdx !== recentActivities.length - 1 ? (
                            <span className="absolute top-4 left-4 -ml-px h-full w-0.5 bg-slate-100" aria-hidden="true" />
                          ) : null}
                          <div className="relative flex space-x-3">
                            <div>
                              <span className={`h-8 w-8 rounded-full flex items-center justify-center ring-8 ring-white ${
                                activity.status === 'returned'
                                  ? 'bg-green-50 text-green-600'
                                  : activity.status === 'overdue'
                                  ? 'bg-red-50 text-red-600'
                                  : 'bg-blue-50 text-blue-600'
                              }`}>
                                {activity.status === 'returned' ? (
                                  <CheckCircle className="w-4 h-4" />
                                ) : activity.status === 'overdue' ? (
                                  <AlertTriangle className="w-4 h-4" />
                                ) : (
                                  <BookOpen className="w-4 h-4" />
                                )}
                              </span>
                            </div>
                            <div className="flex-1 min-w-0 pt-1.5 flex justify-between space-x-4">
                              <div>
                                <p className="text-xs text-slate-600 font-medium">
                                  <span className="font-semibold text-slate-800">{activity.studentName}</span>{' '}
                                  {activity.action}{' '}
                                  {activity.status === 'overdue' && (
                                      <span className="ml-1 inline-flex items-center px-1.5 py-0.5 rounded-md text-[9px] font-bold bg-red-100 text-red-700">
                                          {language === 'kh' ? 'ហួសកំណត់' : 'Overdue'}
                                      </span>
                                  )}
                                  <span className="font-semibold text-blue-600">{activity.bookTitle}</span>
                                </p>
                              </div>
                              <div className="text-right text-[10px] whitespace-nowrap text-slate-400 font-medium">
                                {activity.date}
                              </div>
                            </div>
                          </div>
                        </div>
                      </motion.li>
                    ))
                  ) : (
                    <motion.div
                      key="empty-activity"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="text-center py-6 text-slate-400 text-xs font-medium"
                    >
                      {language === 'kh' ? 'មិនទាន់មានកំណត់ត្រាសកម្មភាពនៅឡើយទេ' : 'No library actions recorded yet.'}
                    </motion.div>
                  )}
                </AnimatePresence>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive SMS/Email Reminder Dialog */}
      {activeReminder && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-100 overflow-hidden transform transition-all duration-300">
            {/* Header */}
            <div className="bg-slate-900 text-white px-6 py-4 flex justify-between items-center">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 bg-blue-500/20 text-blue-400 rounded-lg">
                  <BellRing className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black uppercase tracking-wider">
                    {language === 'kh' ? 'ផ្ញើសាររំលឹកកាលកំណត់សង' : 'Dispatch Overdue Reminder'}
                  </h3>
                  <p className="text-[10px] text-slate-400 font-bold mt-0.5">
                    {language === 'kh' ? 'ជ្រើសរើសជម្រើស SMS ឬ Email សម្រាប់សិស្ស' : 'Choose SMS or Email communication for student'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveReminder(null)}
                className="p-1.5 text-slate-400 hover:text-white rounded-xl hover:bg-white/10 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-5">
              {/* Student Summary Panel */}
              <div className="p-4 bg-slate-50 border border-slate-200/60 rounded-2xl flex items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5">
                    <span className="font-extrabold text-xs text-slate-900">{activeReminder.student.name}</span>
                    <span className="text-[10px] font-mono font-bold bg-slate-200 text-slate-700 px-1.5 py-0.5 rounded">
                      {activeReminder.student.studentId}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 font-bold truncate max-w-[240px]">
                    {language === 'kh' ? 'ខ្ចីសៀវភៅ៖' : 'Borrowed:'} <span className="text-slate-800">«{activeReminder.book.title}»</span>
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-[10px] font-black text-rose-600 bg-rose-50 border border-rose-100 px-2 py-1 rounded-lg inline-block">
                    {language === 'kh' 
                      ? `ហួសកំណត់៖ ${Math.max(1, getDaysBetween(activeReminder.record.dueDate, todayStr))} ថ្ងៃ`
                      : `${Math.max(1, getDaysBetween(activeReminder.record.dueDate, todayStr))} days overdue`}
                  </span>
                  <p className="text-[9px] text-slate-400 font-semibold font-mono mt-0.5">
                    {language === 'kh' ? `កាលកំណត់៖ ${activeReminder.record.dueDate}` : `Due date: ${activeReminder.record.dueDate}`}
                  </p>
                </div>
              </div>

              {/* Mode Toggle (SMS vs Email) */}
              <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-2xl">
                <button
                  type="button"
                  onClick={() => setReminderMode('sms')}
                  className={`py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition ${
                    reminderMode === 'sms'
                      ? 'bg-white text-blue-600 shadow-md'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>{language === 'kh' ? 'សារទូរសព្ទ (SMS)' : 'SMS Text'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setReminderMode('email')}
                  className={`py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition ${
                    reminderMode === 'email'
                      ? 'bg-white text-indigo-600 shadow-md'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Mail className="w-4 h-4" />
                  <span>{language === 'kh' ? 'អុីម៉ែល (Email)' : 'Email'}</span>
                </button>
              </div>

              {/* Fields */}
              <div className="space-y-3.5">
                {reminderMode === 'sms' ? (
                  <div>
                    <label className="block text-[10px] font-extrabold text-slate-400 uppercase tracking-wider mb-1">
                      {language === 'kh' ? 'លេខទូរសព្ទអ្នកទទួល' : 'Recipient Phone Number'}
                    </label>
                    <div className="relative">
                      <Smartphone className="absolute left-3.5 top-2.5 w-4.5 h-4.5 text-slate-400" />
                      <input
                        type="tel"
                        value={reminderPhone}
                        onChange={(e) => setReminderPhone(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 focus:border-blue-500 focus:bg-white rounded-xl text-xs font-bold text-slate-800 outline-none transition"
                        placeholder="e.g. 012 345 678"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3.5">
                    <div>
                      <label className="block text-[10px] font-extrabold text-slate-400 uppercase tracking-wider mb-1">
                        {language === 'kh' ? 'អាសយដ្ឋានអុីម៉ែលសិស្ស' : 'Recipient Email Address'}
                      </label>
                      <div className="relative">
                        <Mail className="absolute left-3.5 top-2.5 w-4.5 h-4.5 text-slate-400" />
                        <input
                          type="email"
                          value={reminderEmail}
                          onChange={(e) => setReminderEmail(e.target.value)}
                          className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white rounded-xl text-xs font-bold text-slate-800 outline-none transition"
                          placeholder="e.g. student@school.edu.kh"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[10px] font-extrabold text-slate-400 uppercase tracking-wider mb-1">
                        {language === 'kh' ? 'ប្រធានបទអុីម៉ែល' : 'Email Subject Line'}
                      </label>
                      <input
                        type="text"
                        value={reminderSubject}
                        onChange={(e) => setReminderSubject(e.target.value)}
                        className="w-full px-4 py-2 bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white rounded-xl text-xs font-bold text-slate-800 outline-none transition"
                        placeholder="Subject"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-[10px] font-extrabold text-slate-400 uppercase tracking-wider mb-1">
                    {language === 'kh' ? 'ខ្លឹមសារសាររំលឹក' : 'Notification Message Template'}
                  </label>
                  <textarea
                    value={reminderMessage}
                    onChange={(e) => setReminderMessage(e.target.value)}
                    rows={4}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 focus:border-slate-400 focus:bg-white rounded-xl text-xs font-bold text-slate-700 outline-none transition resize-none leading-relaxed"
                  />
                </div>
              </div>

              {/* Simulation steps animation overlay */}
              {isSendingSimulated && (
                <div className="p-4 rounded-2xl bg-slate-900 text-slate-100 space-y-3 shadow-inner animate-pulse">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black tracking-wider uppercase text-blue-400">
                      {language === 'kh' ? 'បច្ចេកវិទ្យាកំពុងដំណើរការ...' : 'Simulated Gateway Dispatching...'}
                    </span>
                    <span className="w-3.5 h-3.5 border-2 border-blue-400 border-t-transparent rounded-full animate-spin"></span>
                  </div>
                  <div className="space-y-1.5 font-mono text-[10px] text-slate-300">
                    <div className="flex items-center gap-2">
                      <span className={simulationStep >= 1 ? "text-emerald-400 font-black" : "text-slate-600"}>
                        {simulationStep >= 1 ? "✓" : "○"}
                      </span>
                      <span className={simulationStep === 1 ? "text-white" : "text-slate-400"}>
                        {reminderMode === 'sms'
                          ? (language === 'kh' ? 'កំពុងភ្ជាប់ទៅកាន់ប្រព័ន្ធ SMS Gateway API...' : 'Connecting to high-speed SMS Gateway API...')
                          : (language === 'kh' ? 'កំពុងបើកការភ្ជាប់ទៅកាន់ប្រព័ន្ធ SMTP Server...' : 'Establishing secure handshake with school SMTP Server...')}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={simulationStep >= 2 ? "text-emerald-400 font-black" : "text-slate-600"}>
                        {simulationStep >= 2 ? "✓" : "○"}
                      </span>
                      <span className={simulationStep === 2 ? "text-white" : "text-slate-400"}>
                        {reminderMode === 'sms'
                          ? (language === 'kh' ? 'កំពុងផ្ទៀងផ្ទាត់សោសម្ងាត់ API Credentials...' : 'Validating SMS developer API credentials...')
                          : (language === 'kh' ? 'កំពុងដោះស្រាយកំណត់ត្រា MX Domains...' : 'Resolving recipient email MX records and domain host...')}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={simulationStep >= 3 ? "text-emerald-400 font-black" : "text-slate-600"}>
                        {simulationStep >= 3 ? "✓" : "○"}
                      </span>
                      <span className={simulationStep === 3 ? "text-white" : "text-slate-400"}>
                        {reminderMode === 'sms'
                          ? (language === 'kh' ? `កំពុងផ្ញើសារទូរសព្ទទៅកាន់ ${reminderPhone}...` : `Delivering SMS payload to +855 ${reminderPhone}...`)
                          : (language === 'kh' ? `កំពុងផ្ញើខ្លឹមសារអុីម៉ែលទៅកាន់ ${reminderEmail}...` : `Transmitting SMTP packet body to ${reminderEmail}...`)}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="bg-slate-50 px-6 py-4 flex justify-between gap-3 border-t border-slate-100">
              <button
                type="button"
                disabled={isSendingSimulated}
                onClick={() => setActiveReminder(null)}
                className="px-4 py-2 border border-slate-200 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-xl text-xs font-bold transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {language === 'kh' ? 'បដិសេធ' : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={isSendingSimulated || (reminderMode === 'sms' && !reminderPhone) || (reminderMode === 'email' && !reminderEmail)}
                onClick={handleTriggerSimulatedReminder}
                className={`px-5 py-2 text-white rounded-xl text-xs font-black transition flex items-center gap-1.5 cursor-pointer shadow-md shadow-blue-500/10 ${
                  reminderMode === 'sms' 
                    ? 'bg-blue-600 hover:bg-blue-700' 
                    : 'bg-indigo-600 hover:bg-indigo-700'
                } disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                <Send className="w-3.5 h-3.5" />
                <span>
                  {reminderMode === 'sms'
                    ? (language === 'kh' ? 'ផ្ញើសារ SMS រំលឹក' : 'Simulate SMS Dispatch')
                    : (language === 'kh' ? 'ផ្ញើអុីម៉ែលរំលឹក' : 'Simulate SMTP Send')}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
