import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Eye, EyeOff, Search, X, Check } from 'lucide-react';

const getCode = (c) => c.classCode || c.ClassCode;
const getName = (c) => c.className || c.ClassName;
const sameCode = (a, b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase();

export default function CreateUserCard({ classesList, onCreateUser, isSubmitting }) {
    const [fullName, setFullName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [role, setRole] = useState('Student');
    // Danh sách mã lớp gán cho học sinh, lớp đầu tiên là lớp mặc định
    const [userClassCodes, setUserClassCodes] = useState([]);
    const [classSearch, setClassSearch] = useState('');
    const [isClassDropdownOpen, setIsClassDropdownOpen] = useState(false);
    const classPickerRef = useRef(null);

    // Đóng dropdown chọn lớp khi bấm ra ngoài
    useEffect(() => {
        if (!isClassDropdownOpen) return undefined;
        const handleClickOutside = (event) => {
            if (classPickerRef.current && !classPickerRef.current.contains(event.target)) {
                setIsClassDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [isClassDropdownOpen]);

    const filteredClasses = useMemo(() => {
        const keyword = classSearch.trim().toLowerCase();
        if (!keyword) return classesList;
        return classesList.filter(c =>
            String(getCode(c) || '').toLowerCase().includes(keyword) ||
            String(getName(c) || '').toLowerCase().includes(keyword)
        );
    }, [classesList, classSearch]);

    const isSelected = (code) => userClassCodes.some(selected => sameCode(selected, code));

    const toggleClass = (code) => {
        setUserClassCodes(prev =>
            prev.some(selected => sameCode(selected, code))
                ? prev.filter(selected => !sameCode(selected, code))
                : [...prev, code]
        );
    };

    const getClassLabel = (code) => {
        const found = classesList.find(c => sameCode(getCode(c), code));
        return found ? `${getCode(found)} - ${getName(found)}` : code;
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        onCreateUser({
            fullName,
            email,
            password,
            role,
            classCodes: role === 'Student' ? userClassCodes : []
        }, () => {
            // Callback reset form khi tạo thành công
            setFullName('');
            setEmail('');
            setPassword('');
            setShowPassword(false);
            setUserClassCodes([]);
            setClassSearch('');
            setIsClassDropdownOpen(false);
        });
    };

    return (
        <div className="bg-white p-8 rounded-3xl border border-pink-100 shadow-sm">
            <h2 className="text-base font-bold text-pink-900 mb-4">Tạo Tài Khoản Mới</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                    <label className="block text-xs font-bold uppercase text-slate-400 mb-1">Họ và tên</label>
                    <input 
                        type="text" 
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Ví dụ: Nguyễn Văn A"
                        className="w-full px-4 py-3 bg-pink-50/50 rounded-2xl border border-pink-100 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-pink-400"
                    />
                </div>

                <div>
                    <label className="block text-xs font-bold uppercase text-slate-400 mb-1">Email đăng nhập</label>
                    <input 
                        type="email" 
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="nguyenvana@gmail.com"
                        className="w-full px-4 py-3 bg-pink-50/50 rounded-2xl border border-pink-100 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-pink-400"
                    />
                </div>

                <div>
                    <label className="block text-xs font-bold uppercase text-slate-400 mb-1">Mật khẩu</label>
                    <div className="relative">
                        <input 
                            type={showPassword ? 'text' : 'password'}
                            required
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="••••••••"
                            autoComplete="new-password"
                            className="w-full pl-4 pr-11 py-3 bg-pink-50/50 rounded-2xl border border-pink-100 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-pink-400"
                        />
                        <button
                            type="button"
                            onClick={() => setShowPassword(visible => !visible)}
                            aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiển thị mật khẩu'}
                            title={showPassword ? 'Ẩn mật khẩu' : 'Hiển thị mật khẩu'}
                            className="absolute inset-y-0 right-0 flex items-center px-4 text-slate-400 hover:text-pink-600 transition cursor-pointer"
                        >
                            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                    </div>
                </div>

                <div>
                    <label className="block text-xs font-bold uppercase text-slate-400 mb-1">Vai trò</label>
                    <select 
                        value={role}
                        onChange={(e) => setRole(e.target.value)}
                        className="w-full px-4 py-3 bg-pink-50/50 rounded-2xl border border-pink-100 text-xs font-bold text-pink-700 focus:outline-none focus:ring-2 focus:ring-pink-400 cursor-pointer"
                    >
                        <option value="Student">Học sinh</option>
                        <option value="Teacher">Giáo viên</option>
                    </select>
                </div>

                {role === 'Student' && (
                    <div ref={classPickerRef}>
                        <div className="flex justify-between items-center mb-1">
                            <label className="block text-xs font-bold uppercase text-slate-400">Gán Lớp Học</label>
                            <span className="text-[11px] text-slate-400">Đã chọn {userClassCodes.length} lớp</span>
                        </div>

                        {/* Các lớp đã chọn (lớp đầu tiên là lớp mặc định) */}
                        {userClassCodes.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 mb-2">
                                {userClassCodes.map((code, index) => (
                                    <span
                                        key={code}
                                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-[11px] font-bold ${
                                            index === 0 ? 'bg-pink-100 border-pink-300 text-pink-700' : 'bg-white border-pink-200 text-slate-700'
                                        }`}
                                        title={index === 0 ? 'Lớp mặc định khi học sinh đăng nhập' : undefined}
                                    >
                                        {getClassLabel(code)}
                                        {index === 0 && <span className="text-[10px] font-extrabold text-pink-500">(mặc định)</span>}
                                        <button
                                            type="button"
                                            onClick={() => toggleClass(code)}
                                            aria-label={`Bỏ lớp ${code}`}
                                            className="text-slate-400 hover:text-rose-500 cursor-pointer"
                                        >
                                            <X size={12} />
                                        </button>
                                    </span>
                                ))}
                            </div>
                        )}

                        <div className="relative">
                            <Search size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                            <input
                                type="text"
                                value={classSearch}
                                onChange={(e) => {
                                    setClassSearch(e.target.value);
                                    setIsClassDropdownOpen(true);
                                }}
                                onFocus={() => setIsClassDropdownOpen(true)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Escape') setIsClassDropdownOpen(false);
                                    if (e.key === 'Enter') e.preventDefault();
                                }}
                                placeholder="Tìm và chọn lớp theo mã hoặc tên..."
                                className="w-full pl-10 pr-4 py-3 bg-pink-50/50 rounded-2xl border border-pink-100 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-pink-400"
                            />

                            {isClassDropdownOpen && (
                                <div className="absolute left-0 right-0 top-full z-20 mt-1 max-h-56 overflow-y-auto rounded-2xl border border-pink-200 bg-white p-1 shadow-lg">
                                    {filteredClasses.length === 0 ? (
                                        <p className="px-3 py-2 text-center text-xs text-slate-400">Không tìm thấy lớp phù hợp</p>
                                    ) : (
                                        filteredClasses.map(c => {
                                            const code = getCode(c);
                                            const selected = isSelected(code);
                                            return (
                                                <button
                                                    type="button"
                                                    key={c.id || c.Id || code}
                                                    onClick={() => toggleClass(code)}
                                                    className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs hover:bg-pink-50 cursor-pointer ${
                                                        selected ? 'bg-pink-50 font-bold text-pink-700' : 'text-slate-700'
                                                    }`}
                                                >
                                                    <span className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                                                        selected ? 'bg-pink-500 border-pink-500 text-white' : 'border-pink-200 bg-white'
                                                    }`}>
                                                        {selected && <Check size={12} />}
                                                    </span>
                                                    <span>{code} - {getName(c)}</span>
                                                </button>
                                            );
                                        })
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                )}

                <button 
                    type="submit" 
                    disabled={isSubmitting}
                    className="w-full py-3.5 bg-pink-500 hover:bg-pink-600 text-white font-black text-xs rounded-2xl shadow-md shadow-pink-500/20 transition cursor-pointer mt-2"
                >
                    {isSubmitting ? 'Đang tạo...' : ' Tạo Tài Khoản'}
                </button>
            </form>
        </div>
    );
}
