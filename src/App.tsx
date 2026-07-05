import React, { useState, useEffect } from 'react';
import { Book, Category, Student, BorrowRecord, User, Language, Role, WishlistItem } from './types';
import { defaultCategories, defaultBooks, defaultStudents, defaultBorrowRecords, defaultUsers, defaultRoles, defaultWishlist } from './data/defaultData';
import { translations } from './utils/translations';
import { motion, AnimatePresence } from 'motion/react';
import schoolLogo from './assets/images/school_logo_1783221279657.jpg';

// Firebase imports
import {
  collection,
  doc,
  setDoc,
  getDoc,
  deleteDoc,
  onSnapshot
} from 'firebase/firestore';
import {
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
  onAuthStateChanged
} from 'firebase/auth';
import { db, auth, handleFirestoreError, OperationType } from './utils/firebase';

// Components
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import BookManagement from './components/BookManagement';
import StudentManagement from './components/StudentManagement';
import BorrowReturnSystem from './components/BorrowReturnSystem';
import Reports from './components/Reports';
import DeploymentCenter from './components/DeploymentCenter';
import RoleManagement from './components/RoleManagement';
import { useToast } from './context/ToastContext';
import CameraScanner from './components/CameraScanner';
import GlobalScanResultModal from './components/GlobalScanResultModal';

// Icons
import {
  Library,
  LayoutDashboard,
  BookMarked,
  Users2,
  ArrowRightLeft,
  FileBarChart2,
  DatabaseBackup,
  LogOut,
  Globe,
  Download,
  Upload,
  Shield,
  Menu,
  X,
  CloudLightning,
  Cloud,
  Scan,
  Camera,
  AlertTriangle,
  BookOpenCheck,
  CheckCircle,
  Check,
  Sparkles,
  AlertCircle,
  Search,
  Clock
} from 'lucide-react';

export default function App() {
  const { showSuccess, showError, showInfo, showWarning } = useToast();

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

  // Localization: Default to Khmer for Hun Sen Andoung Meas HS!
  const [language, setLanguage] = useState<Language>(() => {
    const saved = localStorage.getItem('library_lang');
    return (saved as Language) || 'kh';
  });

  const t = translations[language];

  // Auth state
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('library_user');
    return saved ? JSON.parse(saved) : null;
  });

  // Database / Inventory State
  const [books, setBooks] = useState<Book[]>(defaultBooks);
  const [students, setStudents] = useState<Student[]>(defaultStudents);
  const [records, setRecords] = useState<BorrowRecord[]>(defaultBorrowRecords);
  const [categories, setCategories] = useState<Category[]>(() => {
    const saved = localStorage.getItem('library_categories');
    return saved ? JSON.parse(saved) : defaultCategories;
  });
  const [wishlist, setWishlist] = useState<WishlistItem[]>(() => {
    const saved = localStorage.getItem('library_wishlist');
    return saved ? JSON.parse(saved) : defaultWishlist;
  });

  // Roles and users state
  const [roles, setRoles] = useState<Role[]>(() => {
    const saved = localStorage.getItem('library_roles');
    return saved ? JSON.parse(saved) : defaultRoles;
  });
  const [users, setUsers] = useState<User[]>(() => {
    const saved = localStorage.getItem('library_users');
    return saved ? JSON.parse(saved) : defaultUsers;
  });

  // Firebase integration indicators
  const [isCloud, setIsCloud] = useState(false);
  const [dbLoading, setDbLoading] = useState(false);

  // Navigation View Router
  const [activeView, setActiveView] = useState<'dashboard' | 'books' | 'students' | 'borrow' | 'reports' | 'deploy' | 'roles'>('dashboard');
  
  // Mobile Navigation Drawer Toggle
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Global Scanner States
  const [showGlobalScanner, setShowGlobalScanner] = useState(false);
  const [preselectedStudentId, setPreselectedStudentId] = useState<string>('');
  const [globalScannedResult, setGlobalScannedResult] = useState<{
    barcode: string;
    book: Book | null;
    mode: 'borrow' | 'return';
    studentId?: string;
    borrowRecord?: BorrowRecord | null;
    error?: string;
  } | null>(null);

  // Global Search State
  const [globalSearchQuery, setGlobalSearchQuery] = useState('');
  const [showGlobalSearchResults, setShowGlobalSearchResults] = useState(false);
  const [selectedSearchBook, setSelectedSearchBook] = useState<Book | null>(null);

  // MySQL check and loader
  const [isMysqlConnected, setIsMysqlConnected] = useState(false);
  const [mysqlError, setMysqlError] = useState<string | null>(null);

  const syncToMysql = async (endpoint: string, method: 'POST' | 'PUT' | 'DELETE', body?: any) => {
    if (!isMysqlConnected) return;
    try {
      await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: body ? JSON.stringify(body) : undefined
      });
    } catch (err) {
      console.error(`Failed to sync to MySQL backend at ${endpoint}:`, err);
    }
  };

  const loadMysqlData = async () => {
    try {
      const res = await fetch('/api/mysql-status');
      const data = await res.json();
      if (data.connected) {
        setIsMysqlConnected(true);
        setDbLoading(true);
        try {
          const [catsRes, booksRes, studentsRes, recordsRes, wishlistRes, rolesRes, usersRes] = await Promise.all([
            fetch('/api/categories').then(r => r.json()),
            fetch('/api/books').then(r => r.json()),
            fetch('/api/students').then(r => r.json()),
            fetch('/api/records').then(r => r.json()),
            fetch('/api/wishlist').then(r => r.json()),
            fetch('/api/roles').then(r => r.json()),
            fetch('/api/users').then(r => r.json()),
          ]);
          setCategories(catsRes);
          setBooks(booksRes);
          setStudents(studentsRes);
          setRecords(recordsRes);
          setWishlist(wishlistRes);
          setRoles(rolesRes);
          setUsers(usersRes);
          setMysqlError(null);
        } catch (err) {
          console.error("Failed to load data from MySQL backend:", err);
        } finally {
          setDbLoading(false);
        }
      } else {
        setIsMysqlConnected(false);
        setMysqlError(data.error);
      }
    } catch (err) {
      console.log("MySQL backend not running or not accessible, using client-side fallback.");
      setIsMysqlConnected(false);
    }
  };

  useEffect(() => {
    let active = true;
    if (active) {
      loadMysqlData();
    }
    return () => {
      active = false;
    };
  }, []);

  // Sync state with localStorage on change
  useEffect(() => {
    localStorage.setItem('library_lang', language);
  }, [language]);

  // Firebase auth & data listeners
  useEffect(() => {
    let active = true;
    let unsubscribes: (() => void)[] = [];

    const unsubscribeAuth = onAuthStateChanged(auth, async (fbUser) => {
      // Unsubscribe existing listeners
      unsubscribes.forEach(unsub => unsub());
      unsubscribes = [];

      if (fbUser) {
        if (!active) return;
        setIsCloud(true);
        setDbLoading(true);

        try {
          const userDocRef = doc(db, 'users', fbUser.uid);
          const userSnap = await getDoc(userDocRef);
          
          let appUser: User;
          if (userSnap.exists()) {
            appUser = userSnap.data() as User;
          } else {
            const role = fbUser.email === 'kakatmslv@gmail.com' ? 'admin' : 'librarian';
            appUser = {
              id: fbUser.uid,
              username: fbUser.email?.split('@')[0] || 'google_user',
              name: fbUser.displayName || fbUser.email || 'Librarian',
              role: role,
              lastLogin: new Date().toLocaleString()
            };
            await setDoc(userDocRef, appUser);
          }
          
          if (active) {
            setCurrentUser(appUser);
            localStorage.setItem('library_user', JSON.stringify(appUser));
          }

          if (isMysqlConnected) {
            await syncToMysql('/api/users', 'POST', appUser);
          }

          // If connected to MySQL, use the MySQL backend API instead of Firestore snapshot listeners
          if (isMysqlConnected) {
            setDbLoading(false);
            return;
          }

          // Listeners for collections
          const unsubBooks = onSnapshot(collection(db, 'books'), (snap) => {
            if (!active) return;
            const bList: Book[] = [];
            snap.forEach(d => bList.push(d.data() as Book));
            
            if (snap.empty) {
              defaultBooks.forEach(b => setDoc(doc(db, 'books', b.id), b));
            } else {
              setBooks(bList);
            }
          }, (err) => {
            handleFirestoreError(err, OperationType.LIST, 'books');
          });
          unsubscribes.push(unsubBooks);

          const unsubStudents = onSnapshot(collection(db, 'students'), (snap) => {
            if (!active) return;
            const sList: Student[] = [];
            snap.forEach(d => sList.push(d.data() as Student));
            
            if (snap.empty) {
              defaultStudents.forEach(s => setDoc(doc(db, 'students', s.id), s));
            } else {
              setStudents(sList);
            }
          }, (err) => {
            handleFirestoreError(err, OperationType.LIST, 'students');
          });
          unsubscribes.push(unsubStudents);

          const unsubRecords = onSnapshot(collection(db, 'borrowRecords'), (snap) => {
            if (!active) return;
            const rList: BorrowRecord[] = [];
            snap.forEach(d => rList.push(d.data() as BorrowRecord));
            
            if (snap.empty) {
              defaultBorrowRecords.forEach(r => setDoc(doc(db, 'borrowRecords', r.id), r));
            } else {
              setRecords(rList);
            }
          }, (err) => {
            handleFirestoreError(err, OperationType.LIST, 'borrowRecords');
          });
          unsubscribes.push(unsubRecords);

          const unsubCategories = onSnapshot(collection(db, 'categories'), (snap) => {
            if (!active) return;
            const cList: Category[] = [];
            snap.forEach(d => cList.push(d.data() as Category));
            
            if (snap.empty) {
              defaultCategories.forEach(c => setDoc(doc(db, 'categories', c.id), c));
            } else {
              setCategories(cList);
            }
          }, (err) => {
            handleFirestoreError(err, OperationType.LIST, 'categories');
          });
          unsubscribes.push(unsubCategories);

          const unsubRoles = onSnapshot(collection(db, 'roles'), (snap) => {
            if (!active) return;
            const rList: Role[] = [];
            snap.forEach(d => rList.push(d.data() as Role));
            
            if (snap.empty) {
              defaultRoles.forEach(r => setDoc(doc(db, 'roles', r.id), r));
            } else {
              setRoles(rList);
            }
          }, (err) => {
            handleFirestoreError(err, OperationType.LIST, 'roles');
          });
          unsubscribes.push(unsubRoles);

          const unsubUsers = onSnapshot(collection(db, 'users'), (snap) => {
            if (!active) return;
            const uList: User[] = [];
            snap.forEach(d => uList.push(d.data() as User));
            
            if (snap.empty) {
              defaultUsers.forEach(u => setDoc(doc(db, 'users', u.id), u));
            } else {
              setUsers(uList);
            }
          }, (err) => {
            handleFirestoreError(err, OperationType.LIST, 'users');
          });
          unsubscribes.push(unsubUsers);

          const unsubWishlist = onSnapshot(collection(db, 'wishlist'), (snap) => {
            if (!active) return;
            const wList: WishlistItem[] = [];
            snap.forEach(d => wList.push(d.data() as WishlistItem));
            
            if (snap.empty) {
              defaultWishlist.forEach(w => setDoc(doc(db, 'wishlist', w.id), w));
            } else {
              setWishlist(wList);
            }
          }, (err) => {
            handleFirestoreError(err, OperationType.LIST, 'wishlist');
          });
          unsubscribes.push(unsubWishlist);

          if (active) setDbLoading(false);

        } catch (error) {
          console.error("Firebase startup error: ", error);
          if (active) setDbLoading(false);
        }
      } else {
        if (!active) return;
        setIsCloud(false);
        setDbLoading(false);
        
        // Load offline fallback from localStorage
        const savedUser = localStorage.getItem('library_user');
        if (savedUser) {
          setCurrentUser(JSON.parse(savedUser));
        } else {
          setCurrentUser(null);
        }
        
        const savedBooks = localStorage.getItem('library_books');
        setBooks(savedBooks ? JSON.parse(savedBooks) : defaultBooks);

        const savedStudents = localStorage.getItem('library_students');
        setStudents(savedStudents ? JSON.parse(savedStudents) : defaultStudents);

        const savedRecords = localStorage.getItem('library_records');
        setRecords(savedRecords ? JSON.parse(savedRecords) : defaultBorrowRecords);

        const savedCategories = localStorage.getItem('library_categories');
        setCategories(savedCategories ? JSON.parse(savedCategories) : defaultCategories);

        const savedRoles = localStorage.getItem('library_roles');
        setRoles(savedRoles ? JSON.parse(savedRoles) : defaultRoles);

        const savedUsers = localStorage.getItem('library_users');
        setUsers(savedUsers ? JSON.parse(savedUsers) : defaultUsers);

        const savedWishlist = localStorage.getItem('library_wishlist');
        setWishlist(savedWishlist ? JSON.parse(savedWishlist) : defaultWishlist);
      }
    });

    return () => {
      active = false;
      unsubscribeAuth();
      unsubscribes.forEach(unsub => unsub());
    };
  }, []);

  // Sync state to local storage ONLY if not in cloud mode (avoid conflict with firestore)
  useEffect(() => {
    if (!isCloud) {
      localStorage.setItem('library_books', JSON.stringify(books));
    }
  }, [books, isCloud]);

  useEffect(() => {
    if (!isCloud) {
      localStorage.setItem('library_students', JSON.stringify(students));
    }
  }, [students, isCloud]);

  useEffect(() => {
    if (!isCloud) {
      localStorage.setItem('library_records', JSON.stringify(records));
    }
  }, [records, isCloud]);

  useEffect(() => {
    if (!isCloud) {
      localStorage.setItem('library_categories', JSON.stringify(categories));
    }
  }, [categories, isCloud]);

  useEffect(() => {
    if (!isCloud) {
      localStorage.setItem('library_roles', JSON.stringify(roles));
    }
  }, [roles, isCloud]);

  useEffect(() => {
    if (!isCloud) {
      localStorage.setItem('library_users', JSON.stringify(users));
    }
  }, [users, isCloud]);

  useEffect(() => {
    if (!isCloud) {
      localStorage.setItem('library_wishlist', JSON.stringify(wishlist));
    }
  }, [wishlist, isCloud]);

  // Resolve current user's permissions
  const currentPermissions = (() => {
    if (!currentUser) {
      return {
        manageBooks: false,
        manageStudents: false,
        borrowReturn: false,
        viewReports: false,
        manageRoles: false,
        systemBackup: false
      };
    }
    // Admin has absolute permissions
    if (currentUser.role === 'admin') {
      return {
        manageBooks: true,
        manageStudents: true,
        borrowReturn: true,
        viewReports: true,
        manageRoles: true,
        systemBackup: true
      };
    }
    const roleObj = roles.find(r => r.id === currentUser.role);
    return roleObj?.permissions || {
      manageBooks: false,
      manageStudents: false,
      borrowReturn: false,
      viewReports: false,
      manageRoles: false,
      systemBackup: false
    };
  })();

  // Role Management handlers
  const handleAddRole = async (newRole: Role) => {
    setRoles(prev => [...prev, newRole]);
    showSuccess(
      language === 'kh' 
        ? `បានបង្កើតតួនាទីថ្មី "${newRole.nameKh}" ដោយជោគជ័យ!` 
        : `Role "${newRole.nameEn}" created successfully!`
    );
    if (isMysqlConnected) {
      await syncToMysql('/api/roles', 'POST', newRole);
    }
    if (auth.currentUser) {
      try {
        await setDoc(doc(db, 'roles', newRole.id), newRole);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `roles/${newRole.id}`);
      }
    }
  };

  const handleUpdateRole = async (updatedRole: Role) => {
    setRoles(prev => prev.map(r => r.id === updatedRole.id ? updatedRole : r));
    if (isMysqlConnected) {
      await syncToMysql(`/api/roles/${updatedRole.id}`, 'PUT', updatedRole);
    }
    if (auth.currentUser) {
      try {
        await setDoc(doc(db, 'roles', updatedRole.id), updatedRole);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `roles/${updatedRole.id}`);
      }
    }
  };

  const handleDeleteRole = async (roleId: string) => {
    setRoles(prev => prev.filter(r => r.id !== roleId));
    showSuccess(
      language === 'kh' 
        ? 'បានលុបតួនាទីដោយជោគជ័យ!' 
        : 'Role deleted successfully!'
    );
    if (isMysqlConnected) {
      await syncToMysql(`/api/roles/${roleId}`, 'DELETE');
    }
    if (auth.currentUser) {
      try {
        await deleteDoc(doc(db, 'roles', roleId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `roles/${roleId}`);
      }
    }
  };

  const handleUpdateUserRole = async (userId: string, roleId: string) => {
    setUsers(prev => prev.map(u => u.id === userId ? { ...u, role: roleId } : u));
    
    // Also update current operator's session role if they changed their own
    if (currentUser && currentUser.id === userId) {
      const updatedUser = { ...currentUser, role: roleId };
      setCurrentUser(updatedUser);
      localStorage.setItem('library_user', JSON.stringify(updatedUser));
    }

    showSuccess(
      language === 'kh' 
        ? 'បានធ្វើបច្ចុប្បន្នភាពតួនាទីសមាជិកដោយជោគជ័យ!' 
        : 'User role updated successfully!'
    );

    if (isMysqlConnected) {
      const targetUser = users.find(u => u.id === userId);
      if (targetUser) {
        await syncToMysql(`/api/users/${userId}`, 'PUT', { ...targetUser, role: roleId });
      }
    }

    if (auth.currentUser) {
      try {
        const userDocRef = doc(db, 'users', userId);
        const userSnap = await getDoc(userDocRef);
        if (userSnap.exists()) {
          const uData = userSnap.data() as User;
          await setDoc(userDocRef, { ...uData, role: roleId });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${userId}`);
      }
    }
  };

  const handleUpdateUserName = async (userId: string, newName: string) => {
    setUsers(prev => prev.map(u => u.id === userId ? { ...u, name: newName } : u));
    
    if (currentUser && currentUser.id === userId) {
      const updatedUser = { ...currentUser, name: newName };
      setCurrentUser(updatedUser);
      localStorage.setItem('library_user', JSON.stringify(updatedUser));
    }

    showSuccess(
      language === 'kh' 
        ? 'បានធ្វើបច្ចុប្បន្នភាពឈ្មោះដោយជោគជ័យ!' 
        : 'User name updated successfully!'
    );

    if (isMysqlConnected) {
      const targetUser = users.find(u => u.id === userId);
      if (targetUser) {
        await syncToMysql(`/api/users/${userId}`, 'PUT', { ...targetUser, name: newName });
      }
    }

    if (auth.currentUser) {
      try {
        const userDocRef = doc(db, 'users', userId);
        const userSnap = await getDoc(userDocRef);
        if (userSnap.exists()) {
          const uData = userSnap.data() as User;
          await setDoc(userDocRef, { ...uData, name: newName });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${userId}`);
      }
    }
  };

  // Actions
  const handleLogin = (user: User) => {
    setCurrentUser(user);
    localStorage.setItem('library_user', JSON.stringify(user));
    setActiveView('dashboard');
  };

  const handleGoogleLogin = async () => {
    const provider = new GoogleAuthProvider();
    setDbLoading(true);
    try {
      await signInWithPopup(auth, provider);
      setActiveView('dashboard');
      showSuccess(language === 'kh' ? 'ការចូលតាមរយៈ Google បានជោគជ័យ!' : 'Google sign in successful!');
    } catch (err) {
      console.error("Google sign in failed:", err);
      showError(language === 'kh' ? 'ការចូលតាមរយៈ Google បានបរាជ័យ!' : 'Google sign in failed!');
    } finally {
      setDbLoading(false);
    }
  };

  const handleLogout = async () => {
    if (confirm(language === 'kh' ? 'តើអ្នកពិតជាចង់ចាកចេញមែនទេ?' : 'Are you sure you want to log out?')) {
      if (auth.currentUser) {
        await signOut(auth);
      }
      setCurrentUser(null);
      localStorage.removeItem('library_user');
      showSuccess(language === 'kh' ? 'បានចាកចេញដោយជោគជ័យ!' : 'Logged out successfully!');
    }
  };

  // Add / Edit Book
  const handleAddBook = async (newBook: Book) => {
    setBooks(prev => [newBook, ...prev]);
    showSuccess(
      language === 'kh' 
        ? `បានបន្ថែមសៀវភៅ "${newBook.title}" ដោយជោគជ័យ!` 
        : `Book "${newBook.title}" added successfully!`
    );
    if (isMysqlConnected) {
      await syncToMysql('/api/books', 'POST', newBook);
    }
    if (auth.currentUser) {
      try {
        await setDoc(doc(db, 'books', newBook.id), newBook);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `books/${newBook.id}`);
      }
    }
  };

  const handleUpdateBook = async (updatedBook: Book) => {
    setBooks(prev => prev.map(b => (b.id === updatedBook.id ? updatedBook : b)));
    showSuccess(
      language === 'kh' 
        ? `បានកែសម្រួលសៀវភៅ "${updatedBook.title}" រួចរាល់!` 
        : `Book "${updatedBook.title}" updated successfully!`
    );
    
    // Auto sync records if status was altered in books manager
    let updatedRecords = [...records];
    if (updatedBook.status === 'lost') {
      updatedRecords = records.map(rec => {
        if (rec.bookId === updatedBook.id && (rec.status === 'borrowed' || rec.status === 'overdue')) {
          return { ...rec, status: 'lost' };
        }
        return rec;
      });
      setRecords(updatedRecords);
    }

    if (isMysqlConnected) {
      await syncToMysql(`/api/books/${updatedBook.id}`, 'PUT', updatedBook);
      if (updatedBook.status === 'lost') {
        for (const rec of updatedRecords) {
          if (rec.bookId === updatedBook.id && rec.status === 'lost') {
            await syncToMysql(`/api/records/${rec.id}`, 'PUT', rec);
          }
        }
      }
    }

    if (auth.currentUser) {
      try {
        await setDoc(doc(db, 'books', updatedBook.id), updatedBook);
        if (updatedBook.status === 'lost') {
          // Sync updated records
          for (const rec of updatedRecords) {
            if (rec.bookId === updatedBook.id && rec.status === 'lost') {
              await setDoc(doc(db, 'borrowRecords', rec.id), rec);
            }
          }
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `books/${updatedBook.id}`);
      }
    }
  };

  const handleDeleteBook = async (id: string) => {
    const targetBook = books.find(b => b.id === id);
    setBooks(prev => prev.filter(b => b.id !== id));
    setRecords(prev => prev.filter(r => r.bookId !== id));
    showSuccess(
      language === 'kh' 
        ? `បានលុបសៀវភៅ "${targetBook?.title || ''}" ជាស្ថាពរ!` 
        : `Book "${targetBook?.title || ''}" deleted successfully!`
    );

    if (isMysqlConnected) {
      await syncToMysql(`/api/books/${id}`, 'DELETE');
      const associated = records.filter(r => r.bookId === id);
      for (const r of associated) {
        await syncToMysql(`/api/records/${r.id}`, 'DELETE');
      }
    }

    if (auth.currentUser) {
      try {
        await deleteDoc(doc(db, 'books', id));
        // Delete associated records from firestore
        const associated = records.filter(r => r.bookId === id);
        for (const r of associated) {
          await deleteDoc(doc(db, 'borrowRecords', r.id));
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `books/${id}`);
      }
    }
  };

  // Category Actions
  const handleAddCategory = async (newCategory: Category) => {
    setCategories(prev => [newCategory, ...prev]);
    showSuccess(
      language === 'kh' 
        ? `បានបន្ថែមប្រភេទសៀវភៅ "${newCategory.nameKh}" ដោយជោគជ័យ!` 
        : `Category "${newCategory.nameEn}" added successfully!`
    );
    if (isMysqlConnected) {
      await syncToMysql('/api/categories', 'POST', newCategory);
    }
    if (auth.currentUser) {
      try {
        await setDoc(doc(db, 'categories', newCategory.id), newCategory);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `categories/${newCategory.id}`);
      }
    }
  };

  const handleUpdateCategory = async (updatedCategory: Category) => {
    setCategories(prev => prev.map(c => (c.id === updatedCategory.id ? updatedCategory : c)));
    showSuccess(
      language === 'kh' 
        ? `បានកែសម្រួលប្រភេទសៀវភៅ "${updatedCategory.nameKh}" រួចរាល់!` 
        : `Category "${updatedCategory.nameEn}" updated successfully!`
    );
    if (auth.currentUser) {
      try {
        await setDoc(doc(db, 'categories', updatedCategory.id), updatedCategory);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `categories/${updatedCategory.id}`);
      }
    }
  };

  const handleDeleteCategory = async (id: string) => {
    const targetCat = categories.find(c => c.id === id);
    setCategories(prev => prev.filter(c => c.id !== id));
    showSuccess(
      language === 'kh' 
        ? `បានលុបប្រភេទសៀវភៅ "${targetCat?.nameKh || ''}" ជាស្ថាពរ!` 
        : `Category "${targetCat?.nameEn || ''}" deleted successfully!`
    );
    if (auth.currentUser) {
      try {
        await deleteDoc(doc(db, 'categories', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `categories/${id}`);
      }
    }
  };

  // Wishlist Actions
  const handleAddWishlist = async (newItem: WishlistItem) => {
    setWishlist(prev => [newItem, ...prev]);
    showSuccess(
      language === 'kh' 
        ? `បានបន្ថែមទៅបញ្ជីចង់បានសៀវភៅ "${newItem.title}" ដោយជោគជ័យ!` 
        : `Added "${newItem.title}" to wishlist successfully!`
    );
    if (isMysqlConnected) {
      await syncToMysql('/api/wishlist', 'POST', newItem);
    }
    if (auth.currentUser) {
      try {
        await setDoc(doc(db, 'wishlist', newItem.id), newItem);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `wishlist/${newItem.id}`);
      }
    }
  };

  const handleUpdateWishlist = async (updatedItem: WishlistItem) => {
    setWishlist(prev => prev.map(w => (w.id === updatedItem.id ? updatedItem : w)));
    showSuccess(
      language === 'kh' 
        ? `បានធ្វើបច្ចុប្បន្នភាពសៀវភៅក្នុងបញ្ជីចង់បាន!` 
        : `Wishlist item updated successfully!`
    );
    if (isMysqlConnected) {
      await syncToMysql(`/api/wishlist/${updatedItem.id}`, 'PUT', updatedItem);
    }
    if (auth.currentUser) {
      try {
        await setDoc(doc(db, 'wishlist', updatedItem.id), updatedItem);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `wishlist/${updatedItem.id}`);
      }
    }
  };

  const handleDeleteWishlist = async (id: string) => {
    const targetItem = wishlist.find(w => w.id === id);
    setWishlist(prev => prev.filter(w => w.id !== id));
    showSuccess(
      language === 'kh' 
        ? `បានលុបសៀវភៅ "${targetItem?.title || ''}" ពីបញ្ជីចង់បាន!` 
        : `Wishlist item "${targetItem?.title || ''}" deleted successfully!`
    );
    if (isMysqlConnected) {
      await syncToMysql(`/api/wishlist/${id}`, 'DELETE');
    }
    if (auth.currentUser) {
      try {
        await deleteDoc(doc(db, 'wishlist', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `wishlist/${id}`);
      }
    }
  };

  // Student Actions
  const handleAddStudent = async (newStudent: Student) => {
    setStudents(prev => [newStudent, ...prev]);
    showSuccess(
      language === 'kh' 
        ? `បានចុះឈ្មោះសិស្ស "${newStudent.name}" ដោយជោគជ័យ!` 
        : `Student "${newStudent.name}" registered successfully!`
    );
    if (isMysqlConnected) {
      await syncToMysql('/api/students', 'POST', newStudent);
    }
    if (auth.currentUser) {
      try {
        await setDoc(doc(db, 'students', newStudent.id), newStudent);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `students/${newStudent.id}`);
      }
    }
  };

  const handleUpdateStudent = async (updatedStudent: Student) => {
    setStudents(prev => prev.map(s => (s.id === updatedStudent.id ? updatedStudent : s)));
    showSuccess(
      language === 'kh' 
        ? `បានកែសម្រួលព័ត៌មានសិស្ស "${updatedStudent.name}" រួចរាល់!` 
        : `Student "${updatedStudent.name}" updated successfully!`
    );
    if (isMysqlConnected) {
      await syncToMysql(`/api/students/${updatedStudent.id}`, 'PUT', updatedStudent);
    }
    if (auth.currentUser) {
      try {
        await setDoc(doc(db, 'students', updatedStudent.id), updatedStudent);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `students/${updatedStudent.id}`);
      }
    }
  };

  const handleDeleteStudent = async (id: string) => {
    const targetStudent = students.find(s => s.id === id);
    setStudents(prev => prev.filter(s => s.id !== id));
    setRecords(prev => prev.filter(r => r.studentId !== id));
    showSuccess(
      language === 'kh' 
        ? `បានលុបសិស្ស "${targetStudent?.name || ''}" รួចរាល់!` 
        : `Student "${targetStudent?.name || ''}" deleted successfully!`
    );

    if (isMysqlConnected) {
      await syncToMysql(`/api/students/${id}`, 'DELETE');
      const associated = records.filter(r => r.studentId === id);
      for (const rec of associated) {
        await syncToMysql(`/api/records/${rec.id}`, 'DELETE');
      }
    }

    if (auth.currentUser) {
      try {
        await deleteDoc(doc(db, 'students', id));
        const associated = records.filter(r => r.studentId === id);
        for (const rec of associated) {
          await deleteDoc(doc(db, 'borrowRecords', rec.id));
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `students/${id}`);
      }
    }
  };

  // Borrow Transaction Action
  const handleBorrowBook = async (recordData: Omit<BorrowRecord, 'id'>) => {
    const newRecord: BorrowRecord = {
      ...recordData,
      id: `rec-${Date.now()}`,
    };
    
    setRecords(prev => [newRecord, ...prev]);
    
    // Update Book status to 'borrowed'
    setBooks(prev => prev.map(b => {
      if (b.id === recordData.bookId) {
        return { ...b, status: 'borrowed' };
      }
      return b;
    }));

    const bk = books.find(b => b.id === recordData.bookId);
    const stu = students.find(s => s.id === recordData.studentId);
    showSuccess(
      language === 'kh'
        ? `បានខ្ចីសៀវភៅ "${bk?.title || ''}" ទៅកាន់ "${stu?.name || ''}"!`
        : `Successfully checked out "${bk?.title || ''}" to ${stu?.name || ''}!`
    );

    if (isMysqlConnected) {
      await syncToMysql('/api/records', 'POST', newRecord);
      const targetBook = books.find(b => b.id === recordData.bookId);
      if (targetBook) {
        await syncToMysql(`/api/books/${targetBook.id}`, 'PUT', { ...targetBook, status: 'borrowed' });
      }
    }

    if (auth.currentUser) {
      try {
        await setDoc(doc(db, 'borrowRecords', newRecord.id), newRecord);
        const targetBook = books.find(b => b.id === recordData.bookId);
        if (targetBook) {
          await setDoc(doc(db, 'books', targetBook.id), { ...targetBook, status: 'borrowed' });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `borrowRecords/${newRecord.id}`);
      }
    }
  };

  // Return Transaction Action
  const handleReturnBook = (barcode: string, returnDate: string, notes?: string): boolean => {
    const book = books.find(b => b.barcode.toUpperCase() === barcode.toUpperCase());
    if (!book) {
      showError(
        language === 'kh'
          ? 'រកមិនឃើញសៀវភៅដែលមានបារកូដនេះទេ!'
          : 'No book found with this barcode!'
      );
      return false;
    }

    // Find the latest active loan record for this book
    const activeRecordIndex = records.findIndex(r => r.bookId === book.id && (r.status === 'borrowed' || r.status === 'overdue'));
    if (activeRecordIndex === -1) {
      showWarning(
        language === 'kh'
          ? 'សៀវភៅនេះមិនមានប្រវត្តិខ្ចីសកម្មទេ!'
          : 'This book has no active borrowing record!'
      );
      return false;
    }

    const activeRecord = records[activeRecordIndex];
    const updatedRecord: BorrowRecord = {
      ...activeRecord,
      returnDate,
      status: 'returned',
      notes: notes ? `${activeRecord.notes || ''} | Return note: ${notes}` : activeRecord.notes,
    };

    // Update the record to returned
    setRecords(prev => {
      const updated = [...prev];
      updated[activeRecordIndex] = updatedRecord;
      return updated;
    });

    // Check if there is an email notification set
    if (book.notificationEmail) {
      const email = book.notificationEmail;
      const notes = book.notificationNotes ? ` (${book.notificationNotes})` : '';
      setTimeout(() => {
        showInfo(
          language === 'kh'
            ? `📧 ប្រព័ន្ធផ្ញើសារស្វ័យប្រវត្តិ៖ បានផ្ញើទៅកាន់ ${email}! សៀវភៅ "${book.title}" ត្រូវបានសងវិញហើយ${notes}។`
            : `📧 Automated return email sent to: ${email}! Book "${book.title}" has been returned${notes}.`,
          8000
        );
      }, 600);
    }

    // Update book status to available
    setBooks(prev => prev.map(b => {
      if (b.id === book.id) {
        return { 
          ...b, 
          status: 'available',
          notificationEmail: undefined,
          notificationNotes: undefined
        };
      }
      return b;
    }));

    showSuccess(
      language === 'kh'
        ? `បានសងសៀវភៅ "${book.title}" ដោយជោគជ័យ!`
        : `Book "${book.title}" returned successfully!`
    );

    if (isMysqlConnected) {
      syncToMysql(`/api/records/${updatedRecord.id}`, 'PUT', updatedRecord);
      syncToMysql(`/api/books/${book.id}`, 'PUT', { ...book, status: 'available', notificationEmail: undefined, notificationNotes: undefined });
    }

    if (auth.currentUser) {
      setDoc(doc(db, 'borrowRecords', updatedRecord.id), updatedRecord).catch((err) => {
        handleFirestoreError(err, OperationType.WRITE, `borrowRecords/${updatedRecord.id}`);
      });
      setDoc(doc(db, 'books', book.id), { ...book, status: 'available', notificationEmail: undefined, notificationNotes: undefined }).catch((err) => {
        handleFirestoreError(err, OperationType.WRITE, `books/${book.id}`);
      });
    }

    return true;
  };

  // Global Scanner Action Handlers
  const handleGlobalScanSuccess = (decodedText: string) => {
    setShowGlobalScanner(false);

    // 1. Check if the scanned QR code matches a Student ID card
    const matchedStudent = students.find(
      (s) => s.studentId.toUpperCase() === decodedText.trim().toUpperCase()
    );

    if (matchedStudent) {
      setPreselectedStudentId(matchedStudent.id);
      setActiveView('borrow');
      showSuccess(
        language === 'kh'
          ? `បានរកឃើញ និងជ្រើសរើសសិស្ស៖ ${matchedStudent.name} (${matchedStudent.studentId})`
          : `Scanned and selected Student: ${matchedStudent.name} (${matchedStudent.studentId})`
      );
      return;
    }
    
    // 2. Otherwise process as a Book Barcode/QR
    const matchedBook = books.find(
      (b) => b.barcode.toUpperCase() === decodedText.trim().toUpperCase()
    );

    if (!matchedBook) {
      setGlobalScannedResult({
        barcode: decodedText,
        book: null,
        mode: 'borrow',
        error: language === 'kh' ? `រកមិនឃើញសៀវភៅ ឬសិស្សដែលមានលេខបារកូដ/QR "${decodedText}" ទេ!` : `No book or student found with barcode/QR: "${decodedText}"`
      });
      return;
    }

    if (matchedBook.status === 'borrowed' || matchedBook.status === 'overdue') {
      const record = records.find(
        (r) => r.bookId === matchedBook.id && (r.status === 'borrowed' || r.status === 'overdue')
      );
      setGlobalScannedResult({
        barcode: decodedText,
        book: matchedBook,
        mode: 'return',
        borrowRecord: record || null
      });
    } else {
      setGlobalScannedResult({
        barcode: decodedText,
        book: matchedBook,
        mode: 'borrow'
      });
    }
  };

  const handleGlobalBorrowSubmit = (studentId: string, borrowDate: string, dueDate: string, notes?: string) => {
    if (!globalScannedResult || !globalScannedResult.book) return;
    
    handleBorrowBook({
      bookId: globalScannedResult.book.id,
      studentId,
      borrowDate,
      dueDate,
      status: 'borrowed',
      notes
    });

    setGlobalScannedResult(null);
  };

  const handleGlobalReturnSubmit = (notes?: string) => {
    if (!globalScannedResult || !globalScannedResult.book) return;
    
    const todayStr = new Date().toISOString().split('T')[0];
    handleReturnBook(globalScannedResult.book.barcode, todayStr, notes);
    setGlobalScannedResult(null);
  };

  // Backup and Restore JSON file database feature (highly useful offline/preview features!)
  const handleBackupDatabase = () => {
    showInfo(
      language === 'kh'
        ? 'ការទាញយកទិន្នន័យបម្រុងបានចាប់ផ្តើម...'
        : 'Database backup started...'
    );
    const backupData = {
      books,
      students,
      records,
      backupDate: new Date().toISOString(),
      school: 'Hun Sen Andoung Meas High School'
    };

    const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `library_backup_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleRestoreDatabase = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target?.result as string);
        if (data.books && data.students && data.records) {
          setBooks(data.books);
          setStudents(data.students);
          setRecords(data.records);
          showSuccess(language === 'kh' ? 'បានស្តារមូលដ្ឋានទិន្នន័យដោយជោគជ័យ!' : 'Database restored successfully!');
        } else {
          showError(language === 'kh' ? 'ឯកសារមិនត្រឹមត្រូវឡើយ!' : 'Invalid backup file format!');
        }
      } catch (err) {
        showError(language === 'kh' ? 'កំហុសក្នុងការអានឯកសារ!' : 'Error parsing backup file!');
      }
    };
    reader.readAsText(file);
  };


  // Render core views dynamically depending on activeView router
  const renderActiveView = () => {
    switch (activeView) {
      case 'books':
        return (
          <BookManagement
            books={books}
            categories={categories}
            language={language}
            onAddBook={handleAddBook}
            onUpdateBook={handleUpdateBook}
            onDeleteBook={handleDeleteBook}
            onAddCategory={handleAddCategory}
            onUpdateCategory={handleUpdateCategory}
            onDeleteCategory={handleDeleteCategory}
            wishlist={wishlist}
            onAddWishlist={handleAddWishlist}
            onUpdateWishlist={handleUpdateWishlist}
            onDeleteWishlist={handleDeleteWishlist}
          />
        );
      case 'students':
        return (
          <StudentManagement
            students={students}
            records={records}
            books={books}
            language={language}
            onAddStudent={handleAddStudent}
            onUpdateStudent={handleUpdateStudent}
            onDeleteStudent={handleDeleteStudent}
          />
        );
      case 'borrow':
        return (
          <BorrowReturnSystem
            books={books}
            students={students}
            records={records}
            language={language}
            onBorrowBook={handleBorrowBook}
            onReturnBook={handleReturnBook}
            preselectedStudentId={preselectedStudentId}
            onClearPreselectedStudent={() => setPreselectedStudentId('')}
          />
        );
      case 'reports':
        return (
          <Reports
            books={books}
            students={students}
            records={records}
            language={language}
            categories={categories}
          />
        );
      case 'deploy':
        return (
          <DeploymentCenter
            language={language}
            isMysqlConnected={isMysqlConnected}
            mysqlError={mysqlError}
            onRefreshConnection={loadMysqlData}
            categories={categories}
            books={books}
            students={students}
            records={records}
            wishlist={wishlist}
            roles={roles}
            users={users}
          />
        );
      case 'roles':
        return (
          <RoleManagement
            roles={roles}
            users={users}
            currentUser={currentUser}
            language={language}
            onAddRole={handleAddRole}
            onUpdateRole={handleUpdateRole}
            onDeleteRole={handleDeleteRole}
            onUpdateUserRole={handleUpdateUserRole}
            onUpdateUserName={handleUpdateUserName}
          />
        );
      case 'dashboard':
      default:
        return (
          <Dashboard
            books={books}
            students={students}
            records={records}
            categories={categories}
            language={language}
          />
        );
    }
  };

  // Redirect to login if user session is not found
  if (!currentUser) {
    return (
      <Login
        onLogin={handleLogin}
        onGoogleLogin={handleGoogleLogin}
        students={students}
        language={language}
        setLanguage={setLanguage}
        isLoading={dbLoading}
      />
    );
  }

  const sidebarItems = [
    { id: 'dashboard', label: t.dashboard, icon: LayoutDashboard, visible: true },
    { id: 'books', label: t.bookManage, icon: BookMarked, visible: currentPermissions.manageBooks },
    { id: 'students', label: t.studentManage, icon: Users2, visible: currentPermissions.manageStudents },
    { id: 'borrow', label: `${t.borrowBook} / ${t.returnBook}`, icon: ArrowRightLeft, visible: currentPermissions.borrowReturn },
    { id: 'reports', label: t.reports, icon: FileBarChart2, visible: currentPermissions.viewReports },
    { id: 'roles', label: language === 'kh' ? 'គ្រប់គ្រងតួនាទី' : 'Role Management', icon: Shield, visible: currentPermissions.manageRoles },
  ].filter(item => item.visible);

  // Find current borrow details for the selected book in global header search
  const activeBookRecord = selectedSearchBook ? records.find(r => r.bookId === selectedSearchBook.id && (r.status === 'borrowed' || r.status === 'overdue')) : null;
  const activeBookBorrower = activeBookRecord ? students.find(s => s.id === activeBookRecord.studentId) : null;

  return (
    <div className="min-h-screen flex flex-col md:flex-row relative font-sans text-slate-800" style={{ background: 'linear-gradient(135deg, #dbeafe 0%, #ffffff 100%)' }}>
      {/* LEFT SIDEBAR - Desktop view */}
      <aside className="hidden md:flex md:w-64 flex-col glass-sidebar text-slate-100 min-h-screen shrink-0 sticky top-0 z-20 shadow-xl">
        {/* School Identity Header */}
        <div className="p-6 border-b border-white/10 flex items-center gap-3 bg-white/5">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center shadow-md border border-white/20 overflow-hidden bg-white">
            <img src={schoolLogo} alt="School Logo" className="w-full h-full object-cover" />
          </div>
          <div>
            <h2 className="text-xs font-black text-blue-200 uppercase tracking-widest leading-none">Hun Sen</h2>
            <h1 className="text-xs font-black text-white tracking-tight leading-normal mt-0.5">Andoung Meas HS</h1>
          </div>
        </div>

        {/* Navigation Sidebar List */}
        <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
          {sidebarItems.map(item => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveView(item.id as any)}
                className={`w-full flex items-center gap-3 px-4 py-3 text-xs font-bold rounded-xl transition duration-150 cursor-pointer ${
                  isActive
                    ? 'bg-white/20 text-white border border-white/20 shadow-lg'
                    : 'text-blue-100 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-blue-300'}`} />
                {item.label}
              </button>
            );
          })}

          {/* Quick Scan Action Button */}
          {currentPermissions.borrowReturn && (
            <div className="pt-4 border-t border-white/10 mt-4">
              <button
                onClick={() => setShowGlobalScanner(true)}
                className="w-full flex items-center justify-center gap-2.5 px-4 py-3.5 text-xs font-black rounded-xl text-white bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 shadow-lg shadow-emerald-500/20 border border-emerald-400/20 hover:scale-[1.02] active:scale-[0.98] transition-all duration-150 cursor-pointer relative overflow-hidden group"
              >
                <Scan className="w-4 h-4 text-white animate-pulse" />
                <span>{language === 'kh' ? 'ស្កែនរហ័ស (Quick Scan)' : 'Quick Scan'}</span>
              </button>
            </div>
          )}
        </nav>

        {/* Database Backup & Restore inside bottom drawer of sidebar */}
        {currentPermissions.systemBackup && (
          <div className="p-4 border-t border-white/10 space-y-2">
            <button
              onClick={handleBackupDatabase}
              className="w-full flex items-center gap-2 px-3 py-2 text-[10px] font-bold text-blue-100 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg transition text-left cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-blue-300" />
              {language === 'kh' ? 'ទាញយក Backup' : 'Backup Database'}
            </button>
          </div>
        )}

        {/* Cloud Sync Status Badge */}
        {isMysqlConnected ? (
          <div className="mx-4 my-2 p-2.5 bg-sky-500/10 border border-sky-500/20 rounded-xl flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-sky-500"></span>
            </span>
            <span className="text-[10px] font-bold text-sky-400">MySQL Database (Active)</span>
          </div>
        ) : isCloud ? (
          <div className="mx-4 my-2 p-2.5 bg-emerald-500/10 border border-emerald-500/20 rounded-xl flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <span className="text-[10px] font-bold text-emerald-400">Cloud Synced (Firestore)</span>
          </div>
        ) : (
          <div className="mx-4 my-2 p-2.5 bg-amber-500/10 border border-amber-500/20 rounded-xl flex flex-col gap-1.5">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-amber-500"></span>
              <span className="text-[10px] font-bold text-amber-400">Local Offline Demo Mode</span>
            </div>
            <button
              onClick={handleGoogleLogin}
              className="w-full py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-[9px] font-bold transition text-center cursor-pointer shadow"
            >
              Connect Cloud Database
            </button>
          </div>
        )}

        {/* Authenticated user badge */}
        <div className="p-4 border-t border-white/10 flex items-center justify-between bg-white/5">
          <div className="truncate pr-2">
            <p className="text-xs font-bold text-white truncate">{currentUser.name}</p>
            <p className="text-[10px] text-blue-200 font-bold capitalize">{currentUser.role}</p>
          </div>
          <button
            onClick={handleLogout}
            title={t.logoutBtn}
            className="p-1.5 hover:bg-red-500/20 text-blue-200 hover:text-red-300 rounded-lg transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* MOBILE HEADER & DRAWER */}
      <div className="md:hidden glass-panel border-b border-white/40 px-4 py-3 flex items-center justify-between sticky top-0 z-30 shadow-sm">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-blue-900 rounded-lg flex items-center justify-center text-white">
            <Library className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-[10px] font-black text-blue-900 leading-none">Hun Sen Andoung Meas</h2>
            <h1 className="text-xs font-black text-slate-800 mt-0.5 leading-none">Library System</h1>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => setLanguage(language === 'kh' ? 'en' : 'kh')}
            className="p-1.5 text-slate-500 hover:text-blue-900 transition"
          >
            <Globe className="w-4.5 h-4.5" />
          </button>
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-1.5 text-slate-600 hover:text-slate-900 transition"
          >
            {mobileMenuOpen ? <X className="w-5.5 h-5.5" /> : <Menu className="w-5.5 h-5.5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Menu overlay */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 top-[53px] glass-panel-heavy z-40 animate-slideDown flex flex-col justify-between">
          <div className="p-4 space-y-1">
            {/* Live Ticking Clock, Date, and Year Widget (Mobile) */}
            <div className="flex items-center gap-3 bg-white/60 border border-slate-200/50 rounded-2xl px-3 py-2.5 shadow-sm mb-3">
              <div className="p-2 bg-blue-600 text-white rounded-xl shrink-0 shadow-md">
                <Clock className="w-3.5 h-3.5 animate-pulse" />
              </div>
              <div className="text-left">
                <p className="text-xs font-black font-mono text-slate-800 tracking-tight leading-none">
                  {formatTime(currentTime, language)}
                </p>
                <p className="text-[9px] text-slate-500 font-bold mt-1 leading-none">
                  {language === 'kh' ? formatKhmerDate(currentTime) : formatEnglishDate(currentTime)}
                </p>
              </div>
            </div>

            {sidebarItems.map(item => {
              const Icon = item.icon;
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveView(item.id as any);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-4 py-3.5 text-xs font-bold rounded-xl transition ${
                    isActive ? 'bg-blue-900 text-white shadow-md' : 'text-slate-700 hover:bg-white/40'
                  }`}
                >
                  <Icon className="w-4.5 h-4.5" />
                  {item.label}
                </button>
              );
            })}
          </div>

          <div className="p-4 border-t border-white/60 bg-white/45 space-y-3">
            {currentPermissions.systemBackup && (
              <div className="flex">
                <button
                  onClick={() => {
                    handleBackupDatabase();
                    setMobileMenuOpen(false);
                  }}
                  className="w-full flex items-center justify-center gap-1.5 py-2.5 bg-white/75 border border-white text-slate-700 rounded-xl text-xs font-bold shadow-sm"
                >
                  <Download className="w-3.5 h-3.5 text-blue-600" />
                  Backup
                </button>
              </div>
            )}

            {/* Cloud Sync Status Badge Mobile */}
            {isMysqlConnected ? (
              <div className="p-2.5 bg-sky-50 border border-sky-100 rounded-xl flex items-center gap-2">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-sky-500"></span>
                </span>
                <span className="text-[10px] font-bold text-sky-700">MySQL Database (Active)</span>
              </div>
            ) : isCloud ? (
              <div className="p-2.5 bg-emerald-50 border border-emerald-100 rounded-xl flex items-center gap-2">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
                <span className="text-[10px] font-bold text-emerald-700">Cloud Synced (Firestore)</span>
              </div>
            ) : (
              <div className="p-2.5 bg-amber-50 border border-amber-100 rounded-xl flex items-center justify-between gap-1.5">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-amber-500"></span>
                  <span className="text-[10px] font-bold text-amber-700">Local Offline Demo</span>
                </div>
                <button
                  onClick={() => {
                    handleGoogleLogin();
                    setMobileMenuOpen(false);
                  }}
                  className="py-1 px-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-[9px] font-bold transition cursor-pointer"
                >
                  Connect Cloud
                </button>
              </div>
            )}

            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-slate-800">{currentUser.name}</p>
                <p className="text-[10px] text-slate-500 capitalize">{currentUser.role}</p>
              </div>
              <button
                onClick={() => {
                  handleLogout();
                  setMobileMenuOpen(false);
                }}
                className="flex items-center gap-1 px-3 py-1.5 border border-red-200 bg-red-50/50 hover:bg-red-50 text-red-600 rounded-lg text-xs font-bold transition"
              >
                <LogOut className="w-3.5 h-3.5" />
                {t.logoutBtn}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MAIN CONTAINER */}
      <main className="flex-1 p-4 md:p-8 overflow-y-auto max-w-7xl mx-auto w-full">
        {/* Top bar with simple notifications or actions - Desktop only */}
        <header className="hidden md:flex justify-between items-center mb-6 gap-6">
          <div className="shrink-0 flex items-center gap-5">
            <div>
              <span className="text-xs text-blue-600 font-extrabold uppercase tracking-widest">{t.schoolName}</span>
              <h1 className="text-base font-black text-slate-800 mt-0.5">{t.tagline}</h1>
            </div>

            {/* Live Ticking Clock, Date, and Year Widget */}
            <div className="flex items-center gap-3 bg-white/70 backdrop-blur border border-slate-200/50 rounded-2xl px-4 py-2 shadow-sm">
              <div className="p-2 bg-blue-600 text-white rounded-xl shadow-md shadow-blue-500/10 shrink-0">
                <Clock className="w-4 h-4 animate-pulse" />
              </div>
              <div className="text-left">
                <p className="text-xs font-black font-mono text-slate-800 tracking-tight leading-none">
                  {formatTime(currentTime, language)}
                </p>
                <p className="text-[9px] text-slate-400 font-bold mt-1 leading-none">
                  {language === 'kh' ? formatKhmerDate(currentTime) : formatEnglishDate(currentTime)}
                </p>
              </div>
            </div>
          </div>

          {/* Global Header Search Bar */}
          <div className="flex-1 max-w-md relative">
            <div className="relative">
              <input
                type="text"
                value={globalSearchQuery}
                onChange={(e) => {
                  setGlobalSearchQuery(e.target.value);
                  setShowGlobalSearchResults(true);
                }}
                onFocus={() => setShowGlobalSearchResults(true)}
                placeholder={language === 'kh' ? 'ស្វែងរកសៀវភៅតាម ចំណងជើង និពន្ធ ឬបារកូដ...' : 'Search books by title, author, or barcode...'}
                className="w-full pl-10 pr-4 py-2.5 bg-white/75 backdrop-blur-md border border-slate-200/80 rounded-2xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition-all text-slate-800 shadow-sm"
              />
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              {globalSearchQuery && (
                <button
                  onClick={() => {
                    setGlobalSearchQuery('');
                    setShowGlobalSearchResults(false);
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-black transition p-1 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Floating Dropdown Search Results */}
            {showGlobalSearchResults && globalSearchQuery.trim() !== '' && (
              <>
                <div 
                  className="fixed inset-0 z-30" 
                  onClick={() => setShowGlobalSearchResults(false)} 
                />
                <div className="absolute left-0 right-0 mt-2 bg-white rounded-2xl border border-slate-100 shadow-xl overflow-hidden z-40 max-h-96 overflow-y-auto">
                  {(() => {
                    const q = globalSearchQuery.toLowerCase().trim();
                    const matched = books.filter(b => 
                      b.title.toLowerCase().includes(q) ||
                      b.author.toLowerCase().includes(q) ||
                      b.barcode.toLowerCase().includes(q)
                    ).slice(0, 5);

                    if (matched.length === 0) {
                      return (
                        <div className="p-4 text-center text-xs font-semibold text-slate-400">
                          {language === 'kh' ? 'រកមិនឃើញសៀវភៅដែលត្រូវគ្នាឡើយ' : 'No matching books found'}
                        </div>
                      );
                    }

                    return (
                      <div className="divide-y divide-slate-100">
                        {matched.map(book => (
                          <button
                            key={book.id}
                            onClick={() => {
                              setSelectedSearchBook(book);
                              setGlobalSearchQuery('');
                              setShowGlobalSearchResults(false);
                            }}
                            className="w-full flex items-center gap-3 p-3 text-left hover:bg-slate-50/80 transition cursor-pointer"
                          >
                            <div className="w-9 h-12 bg-blue-50 rounded-lg flex items-center justify-center text-blue-500 overflow-hidden shadow-sm shrink-0 border border-slate-100/50">
                              {book.coverImage ? (
                                <img src={book.coverImage} alt={book.title} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                              ) : (
                                <BookMarked className="w-4 h-4" />
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <h5 className="text-xs font-extrabold text-slate-800 truncate leading-tight">{book.title}</h5>
                              <p className="text-[10px] text-slate-400 mt-0.5 truncate font-medium">{language === 'kh' ? 'និពន្ធដោយ' : 'By'}: {book.author}</p>
                              <p className="text-[9px] text-slate-400 font-mono mt-0.5">Barcode: {book.barcode}</p>
                            </div>
                            <span className={`text-[9px] font-black px-2 py-0.5 rounded-md uppercase tracking-wider shrink-0 ${
                              book.status === 'available'
                                ? 'bg-emerald-500/10 text-emerald-600'
                                : 'bg-amber-500/10 text-amber-600'
                            }`}>
                              {book.status === 'available'
                                ? (language === 'kh' ? 'អាចខ្ចី' : 'Available')
                                : (language === 'kh' ? 'កំពុងខ្ចី' : 'Borrowed')
                              }
                            </span>
                          </button>
                        ))}
                      </div>
                    );
                  })()}
                </div>
              </>
            )}
          </div>

          <div className="flex items-center gap-4 bg-white/50 backdrop-blur-md px-4 py-2 rounded-2xl border border-white/60 shadow-sm shrink-0">
            <div className="flex items-center gap-1.5 border-r border-slate-200/50 pr-3">
              <Globe className="w-4 h-4 text-slate-400" />
              <button
                onClick={() => setLanguage('kh')}
                className={`text-[10px] font-black px-2.5 py-1 rounded-lg transition ${
                  language === 'kh' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-600 hover:bg-white/40'
                }`}
              >
                ខ្មែរ
              </button>
              <button
                onClick={() => setLanguage('en')}
                className={`text-[10px] font-black px-2.5 py-1 rounded-lg transition ${
                  language === 'en' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-600 hover:bg-white/40'
                }`}
              >
                EN
              </button>
            </div>
            <div className="text-right">
              <p className="text-xs font-black text-slate-800 leading-none">{currentUser.name}</p>
              <p className="text-[9px] text-blue-600 font-extrabold uppercase mt-1 tracking-wider leading-none">{currentUser.role}</p>
            </div>
          </div>
        </header>

        {/* Render dynamic component based on Navigation state */}
        <div className="animate-fadeIn">
          {renderActiveView()}
        </div>

        {/* Footer info line */}
        <footer className="mt-12 text-center text-[10px] text-slate-400 font-semibold uppercase tracking-widest border-t border-white/20 pt-6 pb-4">
          &copy; {new Date().getFullYear()} {t.schoolName} &bull; {language === 'kh' ? 'រចនាឡើងសម្រាប់គម្រោងបណ្ណាល័យសាលា' : 'Designed for high school education projects'}
        </footer>
      </main>

      {/* Mobile Floating Quick Scan Action Button */}
      {currentPermissions.borrowReturn && (
        <div className="md:hidden fixed bottom-6 right-6 z-40">
          <button
            onClick={() => setShowGlobalScanner(true)}
            className="flex items-center justify-center w-14 h-14 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white rounded-full shadow-2xl shadow-emerald-500/40 border border-emerald-400/30 hover:scale-110 active:scale-95 transition-all duration-150 cursor-pointer animate-bounce"
            style={{ animationDuration: '3s' }}
            title={language === 'kh' ? 'ស្កែនរហ័ស' : 'Quick Scan'}
          >
            <Scan className="w-6 h-6 text-white animate-pulse" />
          </button>
        </div>
      )}

      {/* Global Camera Scanner Modal */}
      {showGlobalScanner && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-md">
          <div className="relative bg-white dark:bg-slate-950 rounded-3xl w-full max-w-md overflow-hidden shadow-2xl border border-slate-100 dark:border-slate-800">
            <div className="p-4 bg-slate-50 dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center">
              <div className="flex items-center gap-2">
                <Camera className="w-5 h-5 text-blue-600 animate-pulse" />
                <h3 className="text-xs font-black uppercase text-slate-800 dark:text-slate-100">
                  {language === 'kh' ? 'កាមេរ៉ាស្កែនបារកូដ និង QR Code' : 'Camera Barcode / QR Scanner'}
                </h3>
              </div>
              <button
                onClick={() => setShowGlobalScanner(false)}
                className="p-1.5 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4">
              <CameraScanner
                language={language}
                onScanSuccess={handleGlobalScanSuccess}
                onClose={() => setShowGlobalScanner(false)}
              />
            </div>
          </div>
        </div>
      )}

      {/* Global Scanned Result Approval / Action Modal */}
      <GlobalScanResultModal
        result={globalScannedResult}
        onClose={() => setGlobalScannedResult(null)}
        students={students}
        categories={categories}
        language={language}
        onBorrow={handleGlobalBorrowSubmit}
        onReturn={handleGlobalReturnSubmit}
        onToggleMode={(mode) => setGlobalScannedResult(prev => prev ? { ...prev, mode } : null)}
      />

      {/* Selected Searched Book Detail popup card */}
      {selectedSearchBook && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-md">
          <div className="relative bg-white dark:bg-slate-950 rounded-3xl w-full max-w-md overflow-hidden shadow-2xl border border-slate-100 dark:border-slate-800">
            <div className="p-4 bg-slate-50 dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center">
              <div className="flex items-center gap-2">
                <BookMarked className="w-5 h-5 text-blue-600" />
                <h3 className="text-xs font-black uppercase text-slate-800 dark:text-slate-100">
                  {language === 'kh' ? 'ព័ត៌មានលម្អិតសៀវភៅ' : 'Book Details'}
                </h3>
              </div>
              <button
                onClick={() => setSelectedSearchBook(null)}
                className="p-1.5 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Main book info layout */}
              <div className="flex gap-4 p-4 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-100 dark:border-slate-800">
                <div className="w-20 h-28 bg-blue-100 dark:bg-slate-700 rounded-xl flex items-center justify-center text-blue-500 overflow-hidden shadow-md shrink-0">
                  {selectedSearchBook.coverImage ? (
                    <img
                      src={selectedSearchBook.coverImage}
                      alt={selectedSearchBook.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Library className="w-8 h-8" />
                  )}
                </div>
                <div className="flex-1 min-w-0 flex flex-col justify-center">
                  <span className="text-[10px] font-extrabold uppercase px-2.5 py-1 bg-white dark:bg-slate-800 border border-slate-200/50 dark:border-slate-700 text-slate-500 dark:text-slate-400 rounded-lg self-start">
                    {(() => {
                      const cat = categories.find(c => c.id === selectedSearchBook.categoryId);
                      return cat ? (language === 'kh' ? cat.nameKh : cat.nameEn) : (language === 'kh' ? 'សៀវភៅទូទៅ' : 'General');
                    })()}
                  </span>
                  <h4 className="text-sm font-black text-slate-800 dark:text-white mt-2 leading-tight">
                    {selectedSearchBook.title}
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {language === 'kh' ? 'និពន្ធដោយ' : 'By'}: {selectedSearchBook.author}
                  </p>
                  <div className="flex items-center gap-2 mt-2">
                    <span className={`text-[10px] font-black px-2 py-0.5 rounded-md uppercase tracking-wider ${
                      selectedSearchBook.status === 'available'
                        ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                        : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                    }`}>
                      {selectedSearchBook.status === 'available'
                        ? (language === 'kh' ? 'អាចខ្ចីបាន' : 'Available')
                        : (language === 'kh' ? 'កំពុងខ្ចី' : 'Borrowed')
                    }
                    </span>
                    {selectedSearchBook.location && (
                      <span className="text-[10px] text-slate-400 font-bold">
                        {language === 'kh' ? `ថត៖ ${selectedSearchBook.location}` : `Shelf: ${selectedSearchBook.location}`}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Barcode badge block */}
              <div className="flex justify-between items-center text-xs p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-800 font-mono text-slate-600 dark:text-slate-300">
                <span>Barcode / ISBN:</span>
                <span className="font-bold text-slate-900 dark:text-white">{selectedSearchBook.barcode}</span>
              </div>

              {/* Active Borrower info if borrowed */}
              {selectedSearchBook.status !== 'available' && activeBookRecord && activeBookBorrower ? (
                <div className="p-4 bg-blue-50 dark:bg-slate-800 rounded-2xl border border-blue-100/30 dark:border-slate-700 space-y-2.5">
                  <h5 className="text-[10px] font-bold text-blue-600 uppercase tracking-widest">
                    {language === 'kh' ? 'ព័ត៌មានលម្អិតការខ្ចី' : 'Active Checkout Details'}
                  </h5>
                  <div className="grid grid-cols-2 gap-y-3 gap-x-2 text-xs">
                    <div>
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">{language === 'kh' ? 'ឈ្មោះសិស្ស' : 'Borrower'}</p>
                      <p className="font-extrabold text-slate-700 dark:text-white mt-0.5">{activeBookBorrower.name}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">{language === 'kh' ? 'ថ្នាក់ទី' : 'Class Grade'}</p>
                      <p className="font-extrabold text-slate-700 dark:text-white mt-0.5">{activeBookBorrower.classGrade}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">{language === 'kh' ? 'ថ្ងៃខ្ចី' : 'Borrow Date'}</p>
                      <p className="font-semibold text-slate-700 dark:text-white mt-0.5">{activeBookRecord.borrowDate}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">{language === 'kh' ? 'ថ្ងៃត្រូវសង' : 'Due Date'}</p>
                      <p className={`font-semibold mt-0.5 ${activeBookRecord.status === 'overdue' ? 'text-rose-500 font-bold animate-pulse' : 'text-slate-700 dark:text-white'}`}>
                        {activeBookRecord.dueDate}
                        {activeBookRecord.status === 'overdue' && (language === 'kh' ? ' (ហួសកំណត់!)' : ' (Overdue!)')}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl flex items-center gap-3">
                  <CheckCircle className="w-5 h-5 text-emerald-500 shrink-0" />
                  <p className="text-xs text-slate-600 dark:text-slate-400 font-semibold leading-normal">
                    {language === 'kh'
                      ? 'សៀវភៅនេះមាននៅលើធ្នើស្រាប់ និងអាចខ្ចីបានភ្លាមៗ។'
                      : 'This book is safe on the shelves and ready for instant checkout.'}
                  </p>
                </div>
              )}

              {/* Action triggers */}
              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setSelectedSearchBook(null);
                  }}
                  className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300 font-bold rounded-2xl transition text-xs shadow-sm cursor-pointer"
                >
                  {language === 'kh' ? 'បិទ' : 'Close'}
                </button>

                {currentPermissions.borrowReturn && (
                  selectedSearchBook.status === 'available' ? (
                    <button
                      onClick={() => {
                        setGlobalScannedResult({
                          barcode: selectedSearchBook.barcode,
                          book: selectedSearchBook,
                          mode: 'borrow'
                        });
                        setSelectedSearchBook(null);
                      }}
                      className="flex-1 py-3 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white font-bold rounded-2xl transition text-xs shadow-md shadow-emerald-500/20 flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <ArrowRightLeft className="w-4 h-4" />
                      <span>{language === 'kh' ? 'ខ្ចីសៀវភៅ' : 'Borrow Book'}</span>
                    </button>
                  ) : (
                    <button
                      onClick={() => {
                        setGlobalScannedResult({
                          barcode: selectedSearchBook.barcode,
                          book: selectedSearchBook,
                          mode: 'return',
                          borrowRecord: activeBookRecord
                        });
                        setSelectedSearchBook(null);
                      }}
                      className="flex-1 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold rounded-2xl transition text-xs shadow-md shadow-blue-500/20 flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <ArrowRightLeft className="w-4 h-4" />
                      <span>{language === 'kh' ? 'សងសៀវភៅ' : 'Return Book'}</span>
                    </button>
                  )
                )}
              </div>
            </div>
          </div>
        </div>
      )}
      <footer className="fixed bottom-4 left-0 right-0 text-center text-xs text-white/70">
        ធ្វើឡើងដោយ និស្សិត ឈ្មោះ សម្បត្តិ ឈុនហ៊ាង
      </footer>
    </div>
  );
}
