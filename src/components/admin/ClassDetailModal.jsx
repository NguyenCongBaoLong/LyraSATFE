import React, { useEffect, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import Pagination from '../Pagination';

export default function ClassDetailModal({
    selectedClass,
    onClose,
    classStudents,
    classStudentPage,
    classStudentCount,
    onClassStudentPageChange,
    availableStudents,
    availableStudentCount,
    onLoadMoreAvailableStudents,
    availableStudentSearch = '',
    onAvailableStudentSearchChange = () => {},
    studentToAddId,
    setStudentToAddId,
    isLoadingStudents,
    onAddStudent,
    onRemoveStudent = () => {},
    // Quản lý 2-4 giáo viên của lớp
    classTeachers = [],
    allTeachers = [],
    teacherToAddId = '',
    setTeacherToAddId = () => {},
    onAddTeacherToClass = () => {},
    onRemoveTeacherFromClass = () => {},
    onTransferLeadKey = null,
    onCoordinateClass = null
}) {
    const [isStudentDropdownOpen, setIsStudentDropdownOpen] = useState(false);
    // Nhớ nhãn học sinh đã chọn, vì khi đổi từ khoá tìm kiếm học sinh đó có thể không còn trong danh sách
    const [selectedStudentLabel, setSelectedStudentLabel] = useState('');
    const studentDropdownRef = useRef(null);
    const studentSearchInputRef = useRef(null);

    // Mở dropdown thì focus vào ô tìm kiếm; bấm ra ngoài thì đóng
    useEffect(() => {
        if (!isStudentDropdownOpen) return undefined;
        studentSearchInputRef.current?.focus();
        const handleClickOutside = (event) => {
            if (studentDropdownRef.current && !studentDropdownRef.current.contains(event.target)) {
                setIsStudentDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [isStudentDropdownOpen]);

    if (!selectedClass) return null;

    const classCode = selectedClass.classCode || selectedClass.ClassCode;
    const className = selectedClass.className || selectedClass.ClassName;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm animate-fadeIn p-4 font-sans select-none">
            <div className="bg-white rounded-3xl p-6 md:p-8 max-w-2xl w-full shadow-2xl border border-pink-100 relative max-h-[90vh] overflow-hidden flex flex-col">
                {/* Header Modal */}
                <div className="flex justify-between items-center mb-6 pb-4 border-b border-pink-100 shrink-0">
                    <div>
                        <span className="font-black text-pink-600 bg-pink-100 px-3 py-1 rounded-xl text-xs uppercase mr-2">
                            {classCode}
                        </span>
                        <h3 className="text-base font-extrabold text-slate-800 inline-block">
                            {className}
                        </h3>
                    </div>
                    <button 
                        onClick={() => {
                            setIsStudentDropdownOpen(false);
                            onClose();
                        }}
                        className="w-8 h-8 rounded-full bg-pink-50 hover:bg-pink-100 text-pink-600 font-bold flex items-center justify-center transition cursor-pointer"
                    >
                        ✕
                    </button>
                </div>

                <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pr-1">
                    {/* 1. MỤC QUẢN LÝ GIÁO VIÊN PHỤ TRÁCH (HỖ TRỢ 2-4 GIÁO VIÊN) */}
                    <div className="mb-6 p-4 bg-pink-50/40 rounded-2xl border border-pink-100">
                    <div className="flex justify-between items-center mb-3">
                        <h4 className="text-xs font-bold uppercase text-pink-800 flex items-center gap-1.5">
                            <span>👩‍🏫</span>
                            <span>Đội ngũ Giáo viên phụ trách ({classTeachers.length}/4)</span>
                        </h4>
                        <span className="text-[11px] text-pink-600 font-bold">Hỗ trợ phân công 2 - 4 giáo viên</span>
                    </div>

                    {/* Danh sách giáo viên đang phụ trách */}
                    <div className="flex flex-wrap gap-2 mb-3">
                        {classTeachers.length === 0 ? (
                            <span className="text-xs text-slate-400 italic">Chưa có giáo viên nào phụ trách lớp này.</span>
                        ) : (
                            classTeachers.map(t => {
                                const teacherId = t.id || t.Id;
                                const teacherName = t.fullName || t.FullName;
                                const isLead = t.isLead || selectedClass?.teacherId === teacherId;
                                return (
                                    <span key={teacherId} className={`inline-flex items-center gap-2 px-3 py-1.5 bg-white border rounded-xl text-xs font-bold text-slate-700 shadow-xs ${isLead ? 'border-amber-300 bg-amber-50/50' : 'border-pink-200'}`}>
                                        <span>{isLead ? '👑' : '👩‍🏫'} {teacherName}</span>
                                        {isLead ? (
                                            <span className="text-[10px] text-amber-800 font-extrabold bg-amber-100 px-1.5 py-0.5 rounded-md border border-amber-200">Key chính</span>
                                        ) : (
                                            onTransferLeadKey && (
                                                <button
                                                    type="button"
                                                    onClick={() => onTransferLeadKey(teacherId, teacherName)}
                                                    className="text-[10px] text-amber-700 hover:text-amber-900 bg-amber-50 hover:bg-amber-100 border border-amber-200 px-1.5 py-0.5 rounded-md font-bold cursor-pointer transition"
                                                    title="Chuyển quyền Giáo viên chính (nắm key) cho giáo viên này"
                                                >
                                                    🔑 Trao key
                                                </button>
                                            )
                                        )}
                                        <button
                                            type="button"
                                            onClick={() => onRemoveTeacherFromClass(teacherId, teacherName)}
                                            className="text-slate-400 hover:text-rose-500 font-black ml-0.5 cursor-pointer transition"
                                            title="Gỡ giáo viên này khỏi lớp"
                                        >
                                            ✕
                                        </button>
                                    </span>
                                );
                            })
                        )}
                    </div>

                    {/* Form thêm giáo viên mới vào lớp (nếu chưa đủ 4 giáo viên) */}
                    {classTeachers.length < 4 && (
                        <form onSubmit={onAddTeacherToClass} className="flex gap-2 items-center">
                            <select
                                value={teacherToAddId}
                                onChange={(e) => setTeacherToAddId(e.target.value)}
                                className="w-full px-3 py-2 bg-white rounded-xl border border-pink-200 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-pink-400 cursor-pointer"
                            >
                                <option value="">-- Thêm giáo viên cùng phụ trách (Tối đa 4 GV) --</option>
                                {allTeachers
                                    .filter(t => !classTeachers.some(ct => (ct.id || ct.Id) === (t.id || t.Id)))
                                    .map(t => (
                                        <option key={t.id || t.Id} value={t.id || t.Id}>
                                            {t.fullName || t.FullName} ({t.email || t.Email})
                                        </option>
                                    ))}
                            </select>
                            <button
                                type="submit"
                                disabled={!teacherToAddId}
                                className="px-4 py-2 bg-pink-500 hover:bg-pink-600 disabled:bg-slate-300 text-white font-bold text-xs rounded-xl shadow-xs transition cursor-pointer whitespace-nowrap"
                            >
                                + Thêm GV
                            </button>
                        </form>
                    )}
                    </div>

                    {/* 2. MỤC HỌC SINH CÓ THỂ THÊM VÀO LỚP */}
                    <div className="mb-6">
                    <div className="flex justify-between items-center mb-2">
                        <h4 className="text-xs font-bold uppercase text-slate-400">
                            Học sinh có thể thêm vào lớp
                        </h4>
                        <span className="text-[11px] text-slate-400">{availableStudentCount} học sinh</span>
                    </div>
                    <form onSubmit={onAddStudent} className="p-4 bg-pink-50/50 rounded-2xl border border-pink-100 flex gap-2 items-start">
                        <div className="relative w-full" ref={studentDropdownRef}>
                            <button
                                type="button"
                                onClick={() => setIsStudentDropdownOpen(prev => !prev)}
                                className="w-full px-4 py-2.5 bg-white rounded-xl border border-pink-200 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-pink-400 cursor-pointer text-left flex items-center justify-between"
                                aria-expanded={isStudentDropdownOpen}
                            >
                                <span className={studentToAddId ? 'text-slate-700' : 'text-slate-400'}>
                                    {studentToAddId && selectedStudentLabel
                                        ? selectedStudentLabel
                                        : '-- Chọn học sinh để thêm vào lớp --'}
                                </span>
                                <span className="ml-2">▾</span>
                            </button>
                            {isStudentDropdownOpen && (
                                <div className="absolute left-0 right-0 top-full z-10 mt-1 rounded-xl border border-pink-200 bg-white shadow-lg overflow-hidden">
                                <div className="relative border-b border-pink-100 p-1.5">
                                    <Search size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                                    <input
                                        ref={studentSearchInputRef}
                                        type="text"
                                        value={availableStudentSearch}
                                        onChange={(e) => onAvailableStudentSearchChange(e.target.value)}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Escape') setIsStudentDropdownOpen(false);
                                            if (e.key === 'Enter') e.preventDefault();
                                        }}
                                        placeholder="Tìm theo tên hoặc email..."
                                        className="w-full pl-8 pr-3 py-2 bg-pink-50/50 rounded-lg border border-pink-100 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-pink-400"
                                    />
                                </div>
                                <div
                                    className="max-h-52 overflow-y-auto p-1"
                                    onScroll={(e) => {
                                        const element = e.currentTarget;
                                        const isNearBottom = element.scrollTop + element.clientHeight >= element.scrollHeight - 24;
                                        if (isNearBottom && availableStudents.length < availableStudentCount && !isLoadingStudents) {
                                            onLoadMoreAvailableStudents();
                                        }
                                    }}
                                >
                                    {availableStudents.map(s => {
                                        const value = s.id ?? s.Id;
                                        return (
                                            <button
                                                type="button"
                                                key={value}
                                                onClick={() => {
                                                    setStudentToAddId(String(value));
                                                    setSelectedStudentLabel(`${s.fullName || s.FullName} (${s.email || s.Email})`);
                                                    setIsStudentDropdownOpen(false);
                                                }}
                                                className={`block w-full rounded-lg px-3 py-2 text-left text-xs hover:bg-pink-50 ${
                                                    String(studentToAddId) === String(value) ? 'bg-pink-50 font-bold text-pink-700' : 'text-slate-700'
                                                }`}
                                            >
                                                {s.fullName || s.FullName} ({s.email || s.Email})
                                            </button>
                                        );
                                    })}
                                    {!isLoadingStudents && availableStudents.length === 0 && (
                                        <p className="px-3 py-2 text-center text-xs text-slate-400">
                                            {availableStudentSearch.trim() ? 'Không tìm thấy học sinh phù hợp' : 'Không còn học sinh nào để thêm'}
                                        </p>
                                    )}
                                    {isLoadingStudents && (
                                        <p className="px-3 py-2 text-center text-xs text-slate-400">Đang tải thêm...</p>
                                    )}
                                    {!isLoadingStudents && availableStudents.length < availableStudentCount && (
                                        <p className="px-3 py-2 text-center text-[11px] text-slate-400">Cuộn xuống để tải thêm</p>
                                    )}
                                </div>
                                </div>
                            )}
                        </div>
                        <button 
                            type="submit" 
                            disabled={!studentToAddId || isLoadingStudents}
                            className="px-5 py-2.5 bg-pink-500 hover:bg-pink-600 disabled:bg-slate-300 text-white font-bold text-xs rounded-xl shadow-sm transition cursor-pointer whitespace-nowrap"
                        >
                            + Thêm
                        </button>
                    </form>
                    </div>

                    {/* 3. MỤC DANH SÁCH HỌC SINH TRONG LỚP */}
                    <div>
                    <div className="flex justify-between items-center mb-3">
                        <h4 className="text-xs font-bold uppercase text-slate-400">
                            Danh sách học sinh trong lớp ({classStudentCount})
                        </h4>
                    </div>

                    {isLoadingStudents ? (
                        <p className="text-xs text-slate-400 italic text-center py-6">Đang tải danh sách học sinh...</p>
                    ) : classStudents.length === 0 ? (
                        <p className="text-xs text-slate-400 italic text-center py-6 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                            Chưa có học sinh nào trong lớp này.
                        </p>
                    ) : (
                        <div className="space-y-2">
                            {classStudents.map(s => (
                                <div key={s.id ?? s.Id} className="p-3 bg-white border border-pink-100 rounded-xl flex justify-between items-center gap-3 text-xs shadow-2xs">
                                    <div className="min-w-0">
                                        <p className="font-bold text-slate-700 truncate">{s.fullName || s.FullName}</p>
                                        <p className="text-slate-400 text-[11px] truncate">{s.email || s.Email}</p>
                                    </div>
                                    <div className="flex items-center gap-2 shrink-0">
                                        <span className="text-[10px] font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-md">
                                            ID: {s.id ?? s.Id}
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => onRemoveStudent(s.id ?? s.Id, s.fullName || s.FullName)}
                                            className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 text-[11px] font-bold rounded-lg transition cursor-pointer"
                                            title="Gỡ học sinh khỏi lớp này, không xoá tài khoản và không mất lịch sử làm bài"
                                        >
                                            Gỡ khỏi lớp
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                    {!isLoadingStudents && (
                        <Pagination
                            page={classStudentPage}
                            pageSize={8}
                            totalCount={classStudentCount}
                            onPageChange={onClassStudentPageChange}
                            itemLabel="học sinh trong lớp"
                            ariaLabel="Phân trang học sinh trong lớp"
                        />
                    )}
                    </div>
                </div>

                <div className="mt-6 pt-4 border-t border-pink-100 flex flex-col sm:flex-row justify-between items-center gap-3 shrink-0">
                    {onCoordinateClass && (
                        <button 
                            type="button"
                            onClick={() => {
                                onClose();
                                onCoordinateClass(classCode);
                            }}
                            className="w-full sm:w-auto px-5 py-2.5 bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 text-white font-extrabold text-xs rounded-2xl shadow-md transition flex items-center justify-center gap-2 cursor-pointer active:scale-95"
                        >
                            <span>🎯</span>
                            <span>Vào điều phối đề thi & học sinh lớp này</span>
                            <span>➔</span>
                        </button>
                    )}
                    <button 
                        onClick={() => {
                            setIsStudentDropdownOpen(false);
                            onClose();
                        }}
                        className="w-full sm:w-auto px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-xs rounded-2xl transition cursor-pointer text-center"
                    >
                        Đóng
                    </button>
                </div>
            </div>
        </div>
    );
}
