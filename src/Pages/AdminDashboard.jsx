import { useState, useEffect } from 'react';
import {
    UploadCloud, FileText, Table, FileCode, Trash2,
    Search, Database, BarChart3, Users, Settings,
    LogOut, RefreshCw, CheckCircle2, Eye,
    HardDrive, PanelLeftClose, PanelLeft, ArrowLeft,
    MessageSquare, Clock, UserCheck, ChevronRight, AlertCircle
} from 'lucide-react';

const API_BASE_URL = 'http://localhost:8000/api/documents';

export default function AdminDashboard({ onLogout, onNavigateToChat }) {
    const [activeTab, setActiveTab] = useState('knowledge-base');
    const [showSidebar, setShowSidebar] = useState(true);
    const [isUploading, setIsUploading] = useState(false);
    const [uploadError, setUploadError] = useState(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedFilter, setSelectedFilter] = useState('all');

    // Database Documents State
    const [documents, setDocuments] = useState([]);
    const [isLoadingDocs, setIsLoadingDocs] = useState(false);

    // Mock User Activity & Chat History Data
    const [userLogs] = useState([
        {
            id: 'usr_101',
            name: 'Sarah Jenkins',
            email: 's.jenkins@company.com',
            role: 'Product Lead',
            lastActive: '10 mins ago',
            totalPrompts: 14,
            sessions: [
                {
                    id: 'sess_1',
                    timestamp: '2026-08-25 11:42 AM',
                    prompt: 'What were the Q3 revenue metrics according to the uploaded spreadsheet?',
                    response: 'Based on Q3_Financial_Report.xlsx, net revenue reached $4.2M with a 14% quarter-over-quarter growth margin.',
                    docReferenced: 'Q3_Financial_Report.xlsx',
                    tokensUsed: 312
                }
            ]
        },
        {
            id: 'usr_102',
            name: 'Alex Rivera',
            email: 'a.rivera@devs.io',
            role: 'Backend Engineer',
            lastActive: '1 hour ago',
            totalPrompts: 28,
            sessions: [
                {
                    id: 'sess_3',
                    timestamp: '2026-08-25 09:30 AM',
                    prompt: 'How do I authenticate API calls using JWT tokens in v2 endpoint?',
                    response: 'Pass the token in the HTTP Authorization header as `Bearer <your_token>`. Refer to API_Documentation_v2.docx Section 3.1 for signature refresh rules.',
                    docReferenced: 'API_Documentation_v2.docx',
                    tokensUsed: 185
                }
            ]
        }
    ]);

    const [selectedUser, setSelectedUser] = useState(userLogs[0]);
    const [userSearchQuery, setUserSearchQuery] = useState('');

    // Fetch documents from FastAPI backend
    const fetchDocuments = async () => {
        setIsLoadingDocs(true);
        try {
            const response = await fetch(`${API_BASE_URL}/`);
            if (response.ok) {
                const data = await response.json();
                setDocuments(data);
            } else {
                console.error("Failed to fetch documents from database");
            }
        } catch (error) {
            console.error("Error connecting to backend API:", error);
        } finally {
            setIsLoadingDocs(false);
        }
    };

    useEffect(() => {
        fetchDocuments();
    }, []);

    // Handle Document Upload directly to FastAPI /api/documents/upload
    const handleFileUpload = async (fileObject) => {
        if (!fileObject) return;

        setIsUploading(true);
        setUploadError(null);

        const formData = new FormData();
        formData.append('file', fileObject);

        try {
            const response = await fetch(`${API_BASE_URL}/upload`, {
                method: 'POST',
                body: formData,
            });

            if (!response.ok) {
                const errData = await response.json();
                throw new Error(errData.detail || 'Failed to upload and vectorize file.');
            }

            // Refresh document list from PostgreSQL
            await fetchDocuments();
        } catch (err) {
            setUploadError(err.message);
        } finally {
            setIsUploading(false);
        }
    };

    const onDropHandler = (e) => {
        e.preventDefault();
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            handleFileUpload(e.dataTransfer.files[0]);
        }
    };

    const onFileInputChange = (e) => {
        if (e.target.files && e.target.files[0]) {
            handleFileUpload(e.target.files[0]);
        }
    };

    const getFileIcon = (fileType) => {
        const ext = fileType?.toLowerCase();
        if (['xlsx', 'xls', 'csv'].includes(ext)) {
            return <Table className="text-emerald-400" size={18} />;
        } else if (ext === 'pdf') {
            return <FileText className="text-rose-400" size={18} />;
        } else if (['docx', 'doc'].includes(ext)) {
            return <FileCode className="text-blue-400" size={18} />;
        }
        return <FileText className="text-slate-400" size={18} />;
    };

    const totalChunks = documents.reduce((acc, doc) => acc + (doc.chunks_count || 0), 0);

    const filteredDocs = documents.filter(doc => {
        const matchesSearch = doc.name.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesFilter = selectedFilter === 'all' || doc.file_type.toLowerCase() === selectedFilter;
        return matchesSearch && matchesFilter;
    });

    const filteredUsers = userLogs.filter(user =>
        user.name.toLowerCase().includes(userSearchQuery.toLowerCase()) ||
        user.email.toLowerCase().includes(userSearchQuery.toLowerCase())
    );

    return (
        <div className="flex h-screen bg-slate-950 text-slate-100 font-sans overflow-hidden dark">
            {/* Sidebar Navigation */}
            <aside className={`fixed md:static z-40 h-full bg-slate-900 border-r border-slate-800 text-white transition-all duration-300 ease-in-out flex flex-col ${showSidebar ? 'w-64 translate-x-0' : '-translate-x-full md:translate-x-0 md:w-0 md:overflow-hidden'
                }`}>
                <div className="p-4 border-b border-slate-800 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400">
                            <Database size={18} />
                        </div>
                        <div>
                            <h1 className="text-sm font-semibold leading-none text-slate-100">Admin Studio</h1>
                            <span className="text-[10px] text-slate-400">PostgreSQL Vector Engine</span>
                        </div>
                    </div>
                    <button
                        onClick={() => setShowSidebar(false)}
                        className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition"
                    >
                        <PanelLeftClose size={18} />
                    </button>
                </div>

                {/* Navigation Links */}
                <div className="flex-1 overflow-y-auto px-3 py-4 space-y-1 custom-scrollbar">
                    <button
                        onClick={() => setActiveTab('knowledge-base')}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition ${activeTab === 'knowledge-base'
                            ? 'bg-blue-600/10 text-blue-400 border border-blue-500/20'
                            : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                            }`}
                    >
                        <Database size={16} />
                        Knowledge Base
                    </button>
                    <button
                        onClick={() => setActiveTab('analytics')}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition ${activeTab === 'analytics'
                            ? 'bg-blue-600/10 text-blue-400 border border-blue-500/20'
                            : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                            }`}
                    >
                        <BarChart3 size={16} />
                        RAG Performance
                    </button>
                    <button
                        onClick={() => setActiveTab('users')}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition ${activeTab === 'users'
                            ? 'bg-blue-600/10 text-blue-400 border border-blue-500/20'
                            : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                            }`}
                    >
                        <Users size={16} />
                        User Access & History
                    </button>
                    <button
                        onClick={() => setActiveTab('settings')}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition ${activeTab === 'settings'
                            ? 'bg-blue-600/10 text-blue-400 border border-blue-500/20'
                            : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                            }`}
                    >
                        <Settings size={16} />
                        Model Settings
                    </button>
                </div>

                <div className="p-3 border-t border-slate-800 space-y-1">
                    <button
                        onClick={onNavigateToChat}
                        className="w-full p-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl transition flex items-center justify-center gap-2 text-xs font-medium border border-slate-700/50"
                    >
                        <ArrowLeft size={15} />
                        Return to Chat Interface
                    </button>
                    <button
                        onClick={onLogout}
                        className="w-full p-2.5 hover:bg-rose-500/10 hover:text-rose-400 text-slate-400 rounded-xl transition text-xs font-medium flex items-center justify-center gap-2"
                    >
                        <LogOut size={15} />
                        Log Out
                    </button>
                </div>
            </aside>

            {/* Main Content Area */}
            <div className="flex-1 flex flex-col h-full bg-slate-950 min-w-0 overflow-hidden">
                <header className="border-b border-slate-800 bg-slate-900/50 backdrop-blur px-6 py-4 flex items-center justify-between z-10">
                    <div className="flex items-center gap-3">
                        {!showSidebar && (
                            <button
                                onClick={() => setShowSidebar(true)}
                                className="p-2 hover:bg-slate-800 text-slate-300 rounded-lg transition mr-2"
                            >
                                <PanelLeft size={20} />
                            </button>
                        )}
                        <div>
                            <h2 className="text-base font-semibold text-slate-100">
                                {activeTab === 'users' ? 'User Activity & Prompt Logs' : 'pgvector Knowledge Engine'}
                            </h2>
                            <p className="text-xs text-slate-400">
                                PostgreSQL database `chatbot_db` &bull; `text-embedding-004` (768 Dim)
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        <button
                            onClick={fetchDocuments}
                            className="p-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-slate-300 transition"
                            title="Refresh Database Records"
                        >
                            <RefreshCw size={15} className={isLoadingDocs ? "animate-spin" : ""} />
                        </button>
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                            HNSW Index Active
                        </span>
                    </div>
                </header>

                <main className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
                    {activeTab === 'knowledge-base' && (
                        <>
                            {/* Metrics Cards */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                                <div className="bg-slate-900/60 border border-slate-800 p-4 rounded-2xl flex items-center justify-between">
                                    <div>
                                        <p className="text-xs text-slate-400 font-medium">Stored Documents</p>
                                        <h3 className="text-2xl font-bold text-slate-100 mt-1">{documents.length}</h3>
                                    </div>
                                    <div className="p-3 bg-blue-500/10 text-blue-400 rounded-xl border border-blue-500/20">
                                        <FileText size={20} />
                                    </div>
                                </div>
                                <div className="bg-slate-900/60 border border-slate-800 p-4 rounded-2xl flex items-center justify-between">
                                    <div>
                                        <p className="text-xs text-slate-400 font-medium">Vector Chunks</p>
                                        <h3 className="text-2xl font-bold text-slate-100 mt-1">{totalChunks}</h3>
                                    </div>
                                    <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-xl border border-emerald-500/20">
                                        <Database size={20} />
                                    </div>
                                </div>
                                <div className="bg-slate-900/60 border border-slate-800 p-4 rounded-2xl flex items-center justify-between">
                                    <div>
                                        <p className="text-xs text-slate-400 font-medium">Embedding Model</p>
                                        <h3 className="text-base font-bold text-slate-100 mt-1">Gemini 004</h3>
                                    </div>
                                    <div className="p-3 bg-indigo-500/10 text-indigo-400 rounded-xl border border-indigo-500/20">
                                        <HardDrive size={20} />
                                    </div>
                                </div>
                                <div className="bg-slate-900/60 border border-slate-800 p-4 rounded-2xl flex items-center justify-between">
                                    <div>
                                        <p className="text-xs text-slate-400 font-medium">Search Strategy</p>
                                        <h3 className="text-base font-bold text-slate-100 mt-1">HNSW Cosine</h3>
                                    </div>
                                    <div className="p-3 bg-amber-500/10 text-amber-400 rounded-xl border border-amber-500/20">
                                        <CheckCircle2 size={20} />
                                    </div>
                                </div>
                            </div>

                            {/* File Upload Dropzone */}
                            <div className="relative">
                                <input
                                    type="file"
                                    id="fileUploadInput"
                                    onChange={onFileInputChange}
                                    accept=".pdf,.xlsx,.xls,.docx,.csv"
                                    className="hidden"
                                />
                                <label
                                    htmlFor="fileUploadInput"
                                    onDrop={onDropHandler}
                                    onDragOver={(e) => e.preventDefault()}
                                    className="border-2 border-dashed border-slate-800 hover:border-blue-500/50 bg-slate-900/40 hover:bg-slate-900/80 rounded-2xl p-6 transition flex flex-col items-center justify-center text-center cursor-pointer group"
                                >
                                    <div className="p-3 bg-slate-800 group-hover:bg-blue-600/20 group-hover:text-blue-400 rounded-full text-slate-400 transition mb-3">
                                        {isUploading ? <RefreshCw size={28} className="animate-spin text-blue-400" /> : <UploadCloud size={28} />}
                                    </div>
                                    <h4 className="text-sm font-semibold text-slate-200">
                                        {isUploading ? 'Chunking & Vectorizing into PostgreSQL...' : 'Upload PDF, Excel, or Word Document'}
                                    </h4>
                                    <p className="text-xs text-slate-500 mt-1 max-w-sm">
                                        Extracts text, builds 768-dimensional Gemini embeddings, and persists vector records into `document_chunks`.
                                    </p>
                                </label>
                            </div>

                            {/* Error Alert Message */}
                            {uploadError && (
                                <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl flex items-center gap-2 text-xs text-rose-400">
                                    <AlertCircle size={16} />
                                    <span>{uploadError}</span>
                                </div>
                            )}

                            {/* Knowledge Base Table */}
                            <div className="bg-slate-900/60 border border-slate-800 rounded-2xl overflow-hidden">
                                <div className="p-4 border-b border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
                                    <div className="relative w-full sm:w-72">
                                        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                                        <input
                                            type="text"
                                            placeholder="Search database files..."
                                            value={searchQuery}
                                            onChange={(e) => setSearchQuery(e.target.value)}
                                            className="w-full pl-9 pr-4 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-blue-500"
                                        />
                                    </div>
                                    <div className="flex items-center gap-2 w-full sm:w-auto">
                                        <div className="flex items-center gap-1.5 bg-slate-950 border border-slate-800 p-1 rounded-xl text-xs">
                                            {['all', 'pdf', 'xlsx', 'docx'].map((filter) => (
                                                <button
                                                    key={filter}
                                                    onClick={() => setSelectedFilter(filter)}
                                                    className={`px-3 py-1 rounded-lg capitalize transition ${selectedFilter === filter ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-slate-200'
                                                        }`}
                                                >
                                                    {filter}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </div>

                                <div className="overflow-x-auto">
                                    <table className="w-full text-left border-collapse">
                                        <thead>
                                            <tr className="border-b border-slate-800 bg-slate-950/40 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                                                <th className="py-3.5 px-4">Document Name</th>
                                                <th className="py-3.5 px-4">Vector Status</th>
                                                <th className="py-3.5 px-4">File Size</th>
                                                <th className="py-3.5 px-4">Chunks Indexed</th>
                                                <th className="py-3.5 px-4">Created At</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-800/60 text-xs text-slate-300">
                                            {filteredDocs.length > 0 ? (
                                                filteredDocs.map((doc) => (
                                                    <tr key={doc.id} className="hover:bg-slate-800/40 transition">
                                                        <td className="py-3.5 px-4 font-medium text-slate-200 flex items-center gap-2.5">
                                                            {getFileIcon(doc.file_type)}
                                                            <span className="truncate max-w-xs">{doc.name}</span>
                                                        </td>
                                                        <td className="py-3.5 px-4">
                                                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium border ${doc.vector_status === 'Completed' || doc.vector_status === 'Indexed'
                                                                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                                                                : doc.vector_status === 'Failed'
                                                                    ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                                                                    : 'bg-amber-500/10 text-amber-400 border-amber-500/20 animate-pulse'
                                                                }`}>
                                                                {doc.vector_status === 'Completed' || doc.vector_status === 'Indexed' ? <CheckCircle2 size={12} /> : <RefreshCw size={12} className="animate-spin" />}
                                                                {doc.vector_status}
                                                            </span>
                                                        </td>
                                                        <td className="py-3.5 px-4 text-slate-400">{doc.file_size || 'N/A'}</td>
                                                        <td className="py-3.5 px-4 text-slate-400">{doc.chunks_count} vectors</td>
                                                        <td className="py-3.5 px-4 text-slate-400">
                                                            {doc.created_at ? new Date(doc.created_at).toLocaleDateString() : 'Just now'}
                                                        </td>
                                                    </tr>
                                                ))
                                            ) : (
                                                <tr>
                                                    <td colSpan="5" className="py-8 text-center text-slate-500">
                                                        {isLoadingDocs ? 'Loading database records...' : 'No document records stored in PostgreSQL vector database.'}
                                                    </td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </>
                    )}

                    {/* USER ACCESS & CHAT PROMPT LOGS TAB */}
                    {activeTab === 'users' && (
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-full min-h-[500px]">
                            <div className="lg:col-span-4 bg-slate-900/60 border border-slate-800 rounded-2xl flex flex-col overflow-hidden max-h-[600px]">
                                <div className="p-4 border-b border-slate-800 space-y-3">
                                    <h3 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
                                        <Users size={16} className="text-blue-400" />
                                        Active Chat Users
                                    </h3>
                                    <div className="relative">
                                        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                                        <input
                                            type="text"
                                            placeholder="Filter users..."
                                            value={userSearchQuery}
                                            onChange={(e) => setUserSearchQuery(e.target.value)}
                                            className="w-full pl-8 pr-3 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-blue-500"
                                        />
                                    </div>
                                </div>

                                <div className="flex-1 overflow-y-auto divide-y divide-slate-800/50 custom-scrollbar">
                                    {filteredUsers.map((user) => (
                                        <div
                                            key={user.id}
                                            onClick={() => setSelectedUser(user)}
                                            className={`p-4 cursor-pointer transition flex items-center justify-between ${selectedUser?.id === user.id
                                                ? 'bg-blue-600/10 border-l-2 border-blue-500'
                                                : 'hover:bg-slate-800/40'
                                                }`}
                                        >
                                            <div className="min-w-0 flex-1 pr-2">
                                                <div className="flex items-center gap-2">
                                                    <p className="text-xs font-semibold text-slate-200 truncate">{user.name}</p>
                                                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700">{user.role}</span>
                                                </div>
                                                <p className="text-[11px] text-slate-400 truncate mt-0.5">{user.email}</p>
                                            </div>
                                            <ChevronRight size={14} className={`text-slate-500 transition-transform ${selectedUser?.id === user.id ? 'translate-x-0.5 text-blue-400' : ''}`} />
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="lg:col-span-8 bg-slate-900/60 border border-slate-800 rounded-2xl flex flex-col overflow-hidden max-h-[600px]">
                                {selectedUser ? (
                                    <>
                                        <div className="p-4 border-b border-slate-800 bg-slate-900/80 flex items-center justify-between">
                                            <div className="flex items-center gap-3">
                                                <div className="w-9 h-9 rounded-full bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400 font-semibold text-xs">
                                                    {selectedUser.name.split(' ').map(n => n[0]).join('')}
                                                </div>
                                                <div>
                                                    <h3 className="text-sm font-semibold text-slate-100">{selectedUser.name}</h3>
                                                    <p className="text-[11px] text-slate-400">{selectedUser.email} &bull; {selectedUser.role}</p>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
                                            {selectedUser.sessions.map((session) => (
                                                <div key={session.id} className="bg-slate-950/80 border border-slate-800/80 rounded-xl p-4 space-y-3">
                                                    <div className="flex items-center justify-between text-[11px] text-slate-400 border-b border-slate-800/50 pb-2">
                                                        <span className="flex items-center gap-1 text-slate-400 font-mono"><Clock size={12} /> {session.timestamp}</span>
                                                        <span className="flex items-center gap-1 text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">{session.tokensUsed} tokens</span>
                                                    </div>

                                                    <div className="space-y-1">
                                                        <span className="text-[10px] uppercase font-semibold text-blue-400 tracking-wider">User Prompt</span>
                                                        <p className="text-xs text-slate-200 bg-slate-900/60 p-2.5 rounded-lg border border-slate-800">{session.prompt}</p>
                                                    </div>

                                                    <div className="space-y-1">
                                                        <span className="text-[10px] uppercase font-semibold text-emerald-400 tracking-wider">RAG Vector Context Response</span>
                                                        <p className="text-xs text-slate-300 bg-emerald-950/20 p-2.5 rounded-lg border border-emerald-900/30">{session.response}</p>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </>
                                ) : (
                                    <div className="flex-1 flex flex-col items-center justify-center text-slate-500 text-xs p-6">
                                        <Users size={32} className="mb-2 text-slate-600" />
                                        Select a user from the directory to inspect prompt logs.
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {(activeTab === 'analytics' || activeTab === 'settings') && (
                        <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-12 text-center flex flex-col items-center justify-center">
                            <div className="w-12 h-12 rounded-full bg-slate-800 text-slate-400 flex items-center justify-center mb-3">
                                {activeTab === 'analytics' ? <BarChart3 size={24} /> : <Settings size={24} />}
                            </div>
                            <h3 className="text-sm font-semibold text-slate-200 capitalize">{activeTab} Workspace</h3>
                            <p className="text-xs text-slate-500 max-w-sm mt-1">
                                Configurations aligned with PostgreSQL `chatbot_db` settings.
                            </p>
                        </div>
                    )}
                </main>
            </div>
        </div>
    );
}