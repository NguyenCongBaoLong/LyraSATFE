import React, { useState, useEffect } from 'react';
import { useOutletContext, useNavigate } from 'react-router-dom';
import { Trash2, Eye, X } from 'lucide-react';
import api from '../../api';
import Pagination from '../../components/Pagination';
import { safeGetUser } from '../../utils/safeStorage';

const MANAGE_PAGE_SIZE = 8;
const WORD_PAGE_SIZE = 10;

export default function TeacherVocabUpload() {
    const { selectedClass } = useOutletContext(); // Lấy mã lớp giáo viên đang quản lý (VD: SAT01)
    const navigate = useNavigate();
    const currentUser = safeGetUser();
    const isAdmin = currentUser?.role === 'Admin';
    const isTeacher = currentUser?.role === 'Teacher';

    const [seriesName, setSeriesName] = useState('');
    // Phạm vi bộ từ: 'shared' = dùng chung cho tất cả lớp (mặc định), 'class' = riêng cho một lớp
    const [scope, setScope] = useState('shared');
    const [targetClassCode, setTargetClassCode] = useState(selectedClass || '');
    const [uploadMode, setUploadMode] = useState('text'); // 'text' (Nhập tay) hoặc 'file' (Tải lên file Word)
    const [vocabText, setVocabText] = useState('');
    const [vocabFile, setVocabFile] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [message, setMessage] = useState({ text: '', type: '' });

    // Danh sách bộ từ đã tải lên (dùng chung + riêng lớp đang chọn)
    const [managedSeries, setManagedSeries] = useState([]);
    const [managedPage, setManagedPage] = useState(1);
    const [managedCount, setManagedCount] = useState(0);
    const [isLoadingManaged, setIsLoadingManaged] = useState(false);
    const [manageNotice, setManageNotice] = useState({ text: '', type: '' });
    const [deletingKey, setDeletingKey] = useState('');
    const [refreshTick, setRefreshTick] = useState(0);

    // Modal xem & xóa lẻ từng từ trong một bộ
    const [inspectSeries, setInspectSeries] = useState(null); // { seriesName, classCode, wordCount }
    const [inspectWords, setInspectWords] = useState([]);
    const [inspectPage, setInspectPage] = useState(1);
    const [inspectCount, setInspectCount] = useState(0);
    const [isLoadingWords, setIsLoadingWords] = useState(false);
    const [deletingWordId, setDeletingWordId] = useState(null);

    const canDeleteSeries = (item) => {
        if (isAdmin) return true;
        if (isTeacher && item?.classCode) return true;
        return false;
    };

    // Tải danh sách bộ từ đã tải lên
    // biome-ignore lint/correctness/useExhaustiveDependencies: refreshTick triggers manual refetch
    useEffect(() => {
        const controller = new AbortController();
        api.get('/vocabularies/manage/series', {
            params: {
                classCode: selectedClass || undefined,
                page: managedPage,
                pageSize: MANAGE_PAGE_SIZE
            },
            signal: controller.signal
        })
            .then(res => {
                setManagedSeries(res.data.items || []);
                setManagedCount(res.data.totalCount || 0);
                setManagedPage(res.data.page || 1);
            })
            .catch(err => {
                if (err.code === 'ERR_CANCELED') return;
                console.error('Lỗi tải danh sách bộ từ vựng:', err);
                setManagedSeries([]);
                setManagedCount(0);
            })
            .finally(() => {
                if (!controller.signal.aborted) setIsLoadingManaged(false);
            });
        return () => controller.abort();
    }, [selectedClass, managedPage, refreshTick]);

    // Tải danh sách từ trong bộ đang xem để hỗ trợ xóa lẻ
    // biome-ignore lint/correctness/useExhaustiveDependencies: refreshTick triggers refetch when words change
    useEffect(() => {
        if (!inspectSeries) return undefined;
        const controller = new AbortController();
        api.get(`/vocabularies/series/${encodeURIComponent(inspectSeries.seriesName)}`, {
            params: {
                classCode: inspectSeries.classCode || undefined,
                page: inspectPage,
                pageSize: WORD_PAGE_SIZE
            },
            signal: controller.signal
        })
            .then(res => {
                setInspectWords(res.data.items || []);
                setInspectCount(res.data.totalCount || 0);
                setInspectPage(res.data.page || 1);
            })
            .catch(err => {
                if (err.code === 'ERR_CANCELED') return;
                console.error('Lỗi tải chi tiết từ vựng:', err);
                setInspectWords([]);
                setInspectCount(0);
            })
            .finally(() => {
                if (!controller.signal.aborted) setIsLoadingWords(false);
            });
        return () => controller.abort();
    }, [inspectSeries, inspectPage, refreshTick]);

    const handleOpenInspect = (item) => {
        setIsLoadingWords(true);
        setInspectWords([]);
        setInspectPage(1);
        setInspectCount(item.wordCount || 0);
        setInspectSeries(item);
    };

    const handleDeleteSeries = async (item) => {
        const scopeLabel = item.classCode ? `Lớp ${item.classCode}` : 'Dùng chung';
        const confirmed = window.confirm(
            `Xóa vĩnh viễn bộ từ "${item.seriesName}" (${scopeLabel}, ${item.wordCount} từ)?\n\nThao tác này không thể hoàn tác.`
        );
        if (!confirmed) return;

        const key = `${item.classCode || ''}::${item.seriesName}`;
        setDeletingKey(key);
        setManageNotice({ text: '', type: '' });

        try {
            const res = await api.delete(`/vocabularies/series/${encodeURIComponent(item.seriesName)}`, {
                params: {
                    classCode: item.classCode || undefined,
                    userId: currentUser?.id
                }
            });
            setManageNotice({ text: res.data?.message || `Đã xóa bộ từ "${item.seriesName}".`, type: 'success' });
            if (inspectSeries && inspectSeries.seriesName === item.seriesName && (inspectSeries.classCode || '') === (item.classCode || '')) {
                setInspectSeries(null);
            }
            setIsLoadingManaged(true);
            setRefreshTick(t => t + 1);
        } catch (error) {
            console.error('Lỗi xóa bộ từ vựng:', error);
            setManageNotice({
                text: error.response?.data?.message || 'Không thể xóa bộ từ vựng này.',
                type: 'error'
            });
        } finally {
            setDeletingKey('');
        }
    };

    const handleDeleteWord = async (wordItem) => {
        if (!inspectSeries) return;
        const confirmed = window.confirm(
            `Xóa từ "${wordItem.word}" khỏi bộ "${inspectSeries.seriesName}"?`
        );
        if (!confirmed) return;

        setDeletingWordId(wordItem.id);
        setManageNotice({ text: '', type: '' });

        try {
            const res = await api.delete(`/vocabularies/${wordItem.id}`, {
                params: { userId: currentUser?.id }
            });
            setManageNotice({ text: res.data?.message || `Đã xóa từ "${wordItem.word}".`, type: 'success' });
            const remaining = Math.max(0, inspectCount - 1);
            if (remaining === 0) {
                setInspectSeries(null);
            } else if (inspectWords.length === 1 && inspectPage > 1) {
                setIsLoadingWords(true);
                setInspectPage(p => p - 1);
            } else {
                setIsLoadingWords(true);
            }
            setIsLoadingManaged(true);
            setRefreshTick(t => t + 1);
        } catch (error) {
            console.error('Lỗi xóa từ vựng:', error);
            setManageNotice({
                text: error.response?.data?.message || 'Không thể xóa từ vựng này.',
                type: 'error'
            });
        } finally {
            setDeletingWordId(null);
        }
    };

    // Hàm xử lý khi giáo viên bấm nút tải lên
    const handleUploadVocab = async (e) => {
        e.preventDefault();
        if (!seriesName.trim()) {
            setMessage({ text: 'Vui lòng nhập tên bộ từ vựng.', type: 'error' });
            return;
        }

        const classCodeToSend = scope === 'class' ? targetClassCode.trim() : '';
        if (scope === 'class' && !classCodeToSend) {
            setMessage({ text: 'Vui lòng nhập mã lớp cho bộ từ vựng riêng.', type: 'error' });
            return;
        }
        const scopeLabel = classCodeToSend ? `riêng lớp ${classCodeToSend}` : 'dùng chung cho tất cả lớp';

        setIsSubmitting(true);
        setMessage({ text: '', type: '' });

        try {
            if (uploadMode === 'text') {
                if (!vocabText.trim()) {
                    setMessage({ text: 'Vui lòng nhập danh sách từ vựng.', type: 'error' });
                    setIsSubmitting(false);
                    return;
                }

                const lines = vocabText.split('\n');
                const items = lines.map(line => {
                    const parts = line.split('|').map(p => p.trim());
                    if (parts.length >= 2) {
                        return {
                            classCode: classCodeToSend || null,
                            seriesName: seriesName.trim(),
                            word: parts[0],
                            definition: parts[1],
                            example: parts[2] || ""
                        };
                    }
                    return null;
                }).filter(item => item !== null);

                if (items.length === 0) {
                    setMessage({ text: 'Định dạng từ vựng không hợp lệ. Vui lòng kiểm tra lại.', type: 'error' });
                    setIsSubmitting(false);
                    return;
                }

                for (const item of items) {
                    await api.post('/vocabularies', item);
                }

                setMessage({ text: `Thành công! Đã tải lên ${items.length} từ vựng vào bộ "${seriesName}" (${scopeLabel}).`, type: 'success' });
            } else {
                if (!vocabFile) {
                    setMessage({ text: 'Vui lòng chọn file Word (.docx) để tải lên.', type: 'error' });
                    setIsSubmitting(false);
                    return;
                }

                const formData = new FormData();
                formData.append('seriesName', seriesName.trim());
                formData.append('classCode', classCodeToSend);
                formData.append('file', vocabFile);

                const response = await api.post('/vocabularies/upload-vocab-file', formData, {
                    headers: { 'Content-Type': 'multipart/form-data' }
                });

                setMessage({ text: `${response.data.message || `Thành công bộ từ vựng "${seriesName}".`} (${scopeLabel})`, type: 'success' });
            }

            setVocabText('');
            setVocabFile(null);
            setSeriesName('');
            setIsLoadingManaged(true);
            setRefreshTick(t => t + 1);
        } catch (error) {
            console.error("Lỗi khi tải lên từ vựng:", error);
            const errorMsg = error.response?.data?.message || 'Không thể lưu từ vựng lên hệ thống. Vui lòng kiểm tra lại file!';
            setMessage({ text: errorMsg, type: 'error' });
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="bg-white p-6 rounded-3xl border border-pink-100 shadow-sm flex justify-between items-center">
                <div>
                    <h1 className="text-xl font-black text-pink-900">Tải lên bộ từ vựng (Vocab)</h1>
                    <p className="text-xs text-slate-400 mt-0.5">Mặc định bộ từ dùng chung cho tất cả lớp; có thể chọn tạo riêng cho một lớp.</p>
                </div>
                <button 
                    onClick={() => navigate('/teacher/overview')}
                    className="text-xs font-bold text-pink-600 hover:text-pink-800 transition cursor-pointer"
                >
                    ‹ Quay lại tổng quan
                </button>
            </div>

            {/* Form Upload */}
            <div className="bg-white p-8 rounded-3xl border border-pink-100 shadow-sm max-w-2xl mx-auto">
                <form onSubmit={handleUploadVocab} className="space-y-6">
                    <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                            Tên bộ từ vựng (Series Name):
                        </label>
                        <input 
                            type="text"
                            value={seriesName}
                            onChange={(e) => setSeriesName(e.target.value)}
                            placeholder="Ví dụ: SAT Vocab - Day 1"
                            className="w-full px-4 py-3 rounded-2xl border border-pink-200 focus:border-pink-500 focus:outline-none text-xs font-medium text-slate-700 bg-pink-50/30"
                        />
                    </div>

                    {/* PHẠM VI: DÙNG CHUNG (MẶC ĐỊNH) HOẶC RIÊNG MỘT LỚP */}
                    <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                            Phạm vi bộ từ vựng:
                        </label>
                        <div className="grid grid-cols-2 gap-3 p-1 bg-pink-50/50 rounded-2xl border border-pink-100">
                            <button
                                type="button"
                                onClick={() => setScope('shared')}
                                aria-pressed={scope === 'shared'}
                                className={`py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${scope === 'shared' ? 'bg-pink-500 text-white shadow-md' : 'text-slate-600 hover:bg-pink-100/50'}`}
                            >
                                Dùng chung cho tất cả lớp
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setScope('class');
                                    if (!targetClassCode && selectedClass) setTargetClassCode(selectedClass);
                                }}
                                aria-pressed={scope === 'class'}
                                className={`py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${scope === 'class' ? 'bg-pink-500 text-white shadow-md' : 'text-slate-600 hover:bg-pink-100/50'}`}
                            >
                                Riêng cho một lớp
                            </button>
                        </div>
                        {scope === 'class' ? (
                            <input
                                type="text"
                                value={targetClassCode}
                                onChange={(e) => setTargetClassCode(e.target.value)}
                                placeholder="Nhập mã lớp, ví dụ: ES2612"
                                aria-label="Mã lớp"
                                className="mt-3 w-full px-4 py-3 rounded-2xl border border-pink-200 focus:border-pink-500 focus:outline-none text-xs font-bold text-slate-700 bg-pink-50/30 uppercase"
                            />
                        ) : (
                            <p className="mt-2 text-[11px] text-slate-400">Tất cả học sinh ở mọi lớp đều thấy bộ từ này.</p>
                        )}
                    </div>

                    {/* CHỌN PHƯƠNG THỨC NHẬP LIỆU */}
                    <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                            Phương thức nhập dữ liệu:
                        </label>
                        <div className="grid grid-cols-2 gap-3 p-1 bg-pink-50/50 rounded-2xl border border-pink-100">
                            <button
                                type="button"
                                onClick={() => setUploadMode('text')}
                                className={`py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${uploadMode === 'text' ? 'bg-pink-500 text-white shadow-md' : 'text-slate-600 hover:bg-pink-100/50'}`}
                            >
                                 Nhập thủ công (Textarea)
                            </button>
                            <button
                                type="button"
                                onClick={() => setUploadMode('file')}
                                className={`py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${uploadMode === 'file' ? 'bg-pink-500 text-white shadow-md' : 'text-slate-600 hover:bg-pink-100/50'}`}
                            >
                                 Tải lên file Word (.docx)
                            </button>
                        </div>
                    </div>

                    {uploadMode === 'text' ? (
                        <div>
                            <div className="flex justify-between items-center mb-2">
                                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                                    Danh sách từ vựng (Mỗi dòng 1 từ):
                                </label>
                                <span className="text-[10px] text-pink-500 font-medium italic">
                                    Cú pháp: Từ | Nghĩa | Ví dụ (nếu có)
                                </span>
                            </div>
                            <textarea 
                                rows="10"
                                value={vocabText}
                                onChange={(e) => setVocabText(e.target.value)}
                                placeholder={"Ephemeral | Kéo dài trong thời gian ngắn | Their alliance was ephemeral.\nPragmatic | Thực tế, thực dụng | She made a pragmatic choice."}
                                className="w-full px-4 py-3 rounded-2xl border border-pink-200 focus:border-pink-500 focus:outline-none text-xs font-mono text-slate-700 bg-pink-50/30 leading-relaxed"
                            />
                        </div>
                    ) : (
                        <div>
                            <div className="flex justify-between items-center mb-2">
                                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                                    Chọn file Word chứa từ vựng (.docx):
                                </label>
                                <span className="text-[10px] text-pink-500 font-medium italic">
                                    Mỗi dòng trong file: Từ | Nghĩa | Ví dụ
                                </span>
                            </div>
                            <input 
                                type="file"
                                accept=".docx"
                                onChange={(e) => setVocabFile(e.target.files[0])}
                                className="w-full px-4 py-3 bg-pink-50/50 rounded-2xl border border-pink-200 text-xs text-slate-600 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-pink-500 file:text-white hover:file:bg-pink-600 cursor-pointer"
                            />
                            {vocabFile && (
                                <p className="text-[11px] text-emerald-600 font-bold mt-2">
                                    Đã chọn file: {vocabFile.name}
                                </p>
                            )}
                        </div>
                    )}

                    {message.text && (
                        <div className={`p-4 rounded-2xl text-xs font-bold text-center ${message.type === 'success' ? 'bg-emerald-50 text-emerald-600 border border-emerald-200' : 'bg-rose-50 text-rose-600 border border-rose-200'}`}>
                            {message.text}
                        </div>
                    )}

                    <button 
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full py-3.5 bg-pink-600 hover:bg-pink-700 text-white font-extrabold text-xs rounded-2xl shadow-md shadow-pink-600/20 transition cursor-pointer disabled:opacity-50"
                    >
                        {isSubmitting ? 'Đang tải lên...' : 'Lưu và Giao bộ từ vựng'}
                    </button>
                </form>
            </div>

            {/* Danh sách các bộ từ vựng đã tải lên */}
            <div className="bg-white p-8 rounded-3xl border border-pink-100 shadow-sm max-w-2xl mx-auto">
                <div className="flex flex-wrap justify-between items-center gap-2 mb-4">
                    <div>
                        <h2 className="text-base font-black text-pink-900">Các bộ từ vựng đã tải lên</h2>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                            Hiển thị bộ dùng chung{selectedClass ? ` và bộ riêng của lớp ${selectedClass}` : ''}.
                        </p>
                    </div>
                    <span className="text-[11px] font-bold text-slate-400">{managedCount} bộ</span>
                </div>

                {manageNotice.text && (
                    <div className={`mb-4 p-3 rounded-2xl text-xs font-bold text-center ${
                        manageNotice.type === 'success'
                            ? 'bg-emerald-50 text-emerald-600 border border-emerald-200'
                            : 'bg-rose-50 text-rose-600 border border-rose-200'
                    }`}>
                        {manageNotice.text}
                    </div>
                )}

                {isLoadingManaged ? (
                    <p className="py-6 text-center text-xs text-slate-400">Đang tải danh sách bộ từ...</p>
                ) : managedSeries.length === 0 ? (
                    <p className="py-6 text-center text-xs text-slate-400">Chưa có bộ từ vựng nào.</p>
                ) : (
                    <div className="divide-y divide-pink-100">
                        {managedSeries.map((item) => {
                            const key = `${item.classCode || ''}::${item.seriesName}`;
                            const allowed = canDeleteSeries(item);
                            const isDeleting = deletingKey === key;
                            return (
                                <div key={key} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                                    <div className="min-w-0 flex-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="text-sm font-bold text-slate-800 truncate">{item.seriesName}</span>
                                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-lg border ${
                                                item.classCode
                                                    ? 'bg-amber-50 text-amber-700 border-amber-200'
                                                    : 'bg-pink-50 text-pink-600 border-pink-100'
                                            }`}>
                                                {item.classCode ? `Lớp ${item.classCode}` : 'Dùng chung'}
                                            </span>
                                        </div>
                                        <p className="text-[11px] text-slate-400 mt-0.5">{item.wordCount} từ</p>
                                    </div>

                                    <div className="flex items-center gap-2 shrink-0">
                                        <button
                                            type="button"
                                            onClick={() => handleOpenInspect(item)}
                                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-pink-50 hover:bg-pink-100 text-pink-700 text-xs font-bold transition cursor-pointer"
                                        >
                                            <Eye size={14} />
                                            Xem từ
                                        </button>
                                        {allowed ? (
                                            <button
                                                type="button"
                                                disabled={isDeleting}
                                                onClick={() => handleDeleteSeries(item)}
                                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-bold transition cursor-pointer disabled:opacity-50"
                                            >
                                                <Trash2 size={14} />
                                                {isDeleting ? 'Đang xóa...' : 'Xóa bộ'}
                                            </button>
                                        ) : (
                                            <span className="text-[11px] text-slate-400 italic px-2">Chỉ Admin được xóa</span>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}

                <Pagination
                    page={managedPage}
                    pageSize={MANAGE_PAGE_SIZE}
                    totalCount={managedCount}
                    onPageChange={(nextPage) => {
                        setIsLoadingManaged(true);
                        setManagedPage(nextPage);
                    }}
                />
            </div>

            {/* Modal xem & xóa lẻ từng từ */}
            {inspectSeries && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
                    <div className="bg-white rounded-3xl p-6 max-w-2xl w-full shadow-2xl border border-pink-100 max-h-[85vh] flex flex-col">
                        <div className="flex justify-between items-center pb-4 border-b border-pink-100 shrink-0">
                            <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                    <h3 className="text-base font-extrabold text-pink-900 truncate">{inspectSeries.seriesName}</h3>
                                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-lg border ${
                                        inspectSeries.classCode
                                            ? 'bg-amber-50 text-amber-700 border-amber-200'
                                            : 'bg-pink-50 text-pink-600 border-pink-100'
                                    }`}>
                                        {inspectSeries.classCode ? `Lớp ${inspectSeries.classCode}` : 'Dùng chung'}
                                    </span>
                                </div>
                                <p className="text-[11px] text-slate-400 mt-0.5">Tổng cộng {inspectCount} từ</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setInspectSeries(null)}
                                aria-label="Đóng"
                                className="w-8 h-8 rounded-full bg-pink-50 hover:bg-pink-100 text-pink-600 flex items-center justify-center transition cursor-pointer shrink-0"
                            >
                                <X size={16} />
                            </button>
                        </div>

                        <div className="min-h-0 flex-1 overflow-y-auto py-2 divide-y divide-slate-100">
                            {isLoadingWords ? (
                                <p className="py-8 text-center text-xs text-slate-400">Đang tải danh sách từ...</p>
                            ) : inspectWords.length === 0 ? (
                                <p className="py-8 text-center text-xs text-slate-400">Bộ từ này hiện không còn từ nào.</p>
                            ) : (
                                inspectWords.map((w) => (
                                    <div key={w.id} className="py-3 flex items-start justify-between gap-3">
                                        <div className="min-w-0 flex-1">
                                            <p className="text-sm font-extrabold text-pink-700">{w.word}</p>
                                            <p className="text-xs text-slate-700 mt-0.5">{w.definition}</p>
                                            {w.example && (
                                                <p className="text-[11px] text-slate-400 italic mt-0.5">"{w.example}"</p>
                                            )}
                                        </div>
                                        {canDeleteSeries(inspectSeries) && (
                                            <button
                                                type="button"
                                                disabled={deletingWordId === w.id}
                                                onClick={() => handleDeleteWord(w)}
                                                aria-label={`Xóa từ ${w.word}`}
                                                title={`Xóa từ ${w.word}`}
                                                className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer disabled:opacity-50 shrink-0"
                                            >
                                                <Trash2 size={15} />
                                            </button>
                                        )}
                                    </div>
                                ))
                            )}
                        </div>

                        <div className="pt-2 border-t border-pink-100 shrink-0">
                            <Pagination
                                page={inspectPage}
                                pageSize={WORD_PAGE_SIZE}
                                totalCount={inspectCount}
                                onPageChange={(nextPage) => {
                                    setIsLoadingWords(true);
                                    setInspectPage(nextPage);
                                }}
                            />
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}