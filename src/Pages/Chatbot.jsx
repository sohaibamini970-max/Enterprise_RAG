import { useState, useRef, useEffect } from 'react';
import { Send, Plus, MessageSquare, PanelLeftClose, PanelLeft, LogOut, Square, Copy, ThumbsUp, ThumbsDown } from 'lucide-react';

export default function ChatBot({ onLogout, userName = "User" }) {
    // Extract first name for personalized greeting
    const firstName = userName.trim().split(' ')[0] || 'there';

    // Initialized as an empty array so no default AI message box appears
    const [messages, setMessages] = useState([]);
    const [inputValue, setInputValue] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [showSidebar, setShowSidebar] = useState(true);
    const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

    const messagesEndRef = useRef(null);
    const scrollContainerRef = useRef(null);
    const inputRef = useRef(null);
    const abortControllerRef = useRef(null);

    // Only scroll to bottom if the user is already near the bottom
    const scrollToBottomIfNear = () => {
        const container = scrollContainerRef.current;
        if (!container) return;

        // Check if user is within 100px of the bottom
        const isNearBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 100;

        if (isNearBottom) {
            messagesEndRef?.current?.scrollIntoView({ behavior: 'smooth' });
        }
    };

    useEffect(() => {
        scrollToBottomIfNear();
    }, [messages]);

    useEffect(() => {
        const handleResize = () => {
            setIsMobile(window.innerWidth < 768);
        };
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    // Handle dynamic textarea auto-expansion
    const handleInputChange = (e) => {
        const val = e.target.value;
        setInputValue(val);

        // Reset height to compute actual scrollHeight accurately
        e.target.style.height = 'auto';
        e.target.style.height = `${Math.min(e.target.scrollHeight, 192)}px`; // Max height 192px (~8 rows)
    };

    const fetchStreamingResponse = async (userPrompt, currentHistory) => {
        const messageId = `ai-${Date.now()}`;
        setIsLoading(true);

        const formattedHistory = currentHistory.map(msg => ({
            role: msg.type === 'user' ? 'user' : 'model',
            content: msg.content
        }));

        setMessages(prev => [
            ...prev,
            {
                id: messageId,
                type: 'ai',
                content: '',
                timestamp: new Date(),
                isStreaming: true
            }
        ]);

        abortControllerRef.current = new AbortController();

        try {
            const response = await fetch('http://localhost:8000/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                signal: abortControllerRef.current.signal,
                body: JSON.stringify({
                    prompt: userPrompt,
                    history: formattedHistory
                })
            });

            if (!response.ok) {
                throw new Error(`Server returned status ${response.status}`);
            }

            const reader = response.body.getReader();
            const decoder = new TextDecoder('utf-8');
            let accumulatedText = '';
            let buffer = '';

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                buffer += decoder.decode(value, { stream: true });
                const lines = buffer.split('\n');
                buffer = lines.pop() || '';

                for (const line of lines) {
                    const trimmedLine = line.trim();
                    if (trimmedLine.startsWith('data: ')) {
                        const jsonStr = trimmedLine.replace('data: ', '').trim();
                        if (!jsonStr) continue;

                        try {
                            const parsed = JSON.parse(jsonStr);

                            if (parsed.error) {
                                accumulatedText += `\n[Error: ${parsed.error}]`;
                            } else if (parsed.text) {
                                accumulatedText += parsed.text;
                            }

                            setMessages(prev =>
                                prev.map(msg =>
                                    msg.id === messageId
                                        ? { ...msg, content: accumulatedText }
                                        : msg
                                )
                            );
                        } catch (err) {
                            console.error("Failed to parse SSE payload chunk:", err);
                        }
                    }
                }
            }
        } catch (error) {
            if (error.name !== 'AbortError') {
                console.error("Stream reader execution failure:", error);
                setMessages(prev =>
                    prev.map(msg =>
                        msg.id === messageId
                            ? { ...msg, content: msg.content + "\n[Connection interrupted]" }
                            : msg
                    )
                );
            }
        } finally {
            setMessages(prev =>
                prev.map(msg =>
                    msg.id === messageId ? { ...msg, isStreaming: false } : msg
                )
            );
            setIsLoading(false);
            abortControllerRef.current = null;
        }
    };

    const handleSendMessage = () => {
        if (inputValue.trim() === '' || isLoading) return;

        const userText = inputValue;
        setInputValue('');

        // Reset textarea height after sending
        if (inputRef.current) {
            inputRef.current.style.height = 'auto';
        }

        const newUserMessage = {
            id: `user-${Date.now()}`,
            type: 'user',
            content: userText,
            timestamp: new Date()
        };

        const currentHistory = [...messages];

        setMessages(prev => [...prev, newUserMessage]);

        // Force smooth scroll to bottom right after sending message
        setTimeout(() => {
            messagesEndRef?.current?.scrollIntoView({ behavior: 'smooth' });
        }, 50);

        fetchStreamingResponse(userText, currentHistory);
    };

    const handleStopResponse = () => {
        if (abortControllerRef.current) {
            abortControllerRef.current.abort();
            abortControllerRef.current = null;
        }
        setIsLoading(false);
    };

    const handleKeyPress = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            if (isLoading) {
                handleStopResponse();
            } else {
                handleSendMessage();
            }
        }
    };

    const clearConversation = () => {
        handleStopResponse();
        setMessages([]);
        setInputValue('');
        if (inputRef.current) {
            inputRef.current.style.height = 'auto';
        }
    };

    const copyToClipboard = (content) => {
        navigator.clipboard.writeText(content);
    };

    return (
        <div className="flex h-screen bg-slate-950 text-slate-100 overflow-hidden font-sans dark">
            {/* Sidebar */}
            <aside
                className={`fixed md:static z-40 h-full bg-slate-900 border-r border-slate-800 text-white transition-all duration-300 ease-in-out flex flex-col ${showSidebar ? 'w-50 translate-x-0' : '-translate-x-full md:translate-x-0 md:w-0 md:overflow-hidden'
                    }`}
            >
                <div className="p-3.5 border-b border-slate-800 flex items-center justify-between">
                    <h1 className="text-base font-semibold flex items-center gap-2">
                        <MessageSquare size={18} className="text-blue-400" />
                        <span>ChatBot</span>
                    </h1>
                    <button
                        onClick={() => setShowSidebar(false)}
                        className="p-1 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition"
                        title="Close Sidebar"
                    >
                        <PanelLeftClose size={16} />
                    </button>
                </div>

                <div className="p-3">
                    <button
                        onClick={clearConversation}
                        className="w-full p-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition flex items-center justify-center gap-2 text-xs font-medium shadow"
                    >
                        <Plus size={16} />
                        New Chat
                    </button>
                </div>

                <div className="flex-1" />

                {/* Footer User Info & Logout */}
                <div className="border-t border-slate-800 p-3">
                    <div className="px-2 py-1.5 mb-2 bg-slate-800/40 rounded-lg flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-blue-600/30 text-blue-400 flex items-center justify-center text-xs font-bold border border-blue-500/30">
                            {firstName.charAt(0).toUpperCase()}
                        </div>
                        <span className="text-xs font-medium text-slate-300 truncate">{firstName}</span>
                    </div>

                    <button
                        onClick={onLogout}
                        className="w-full p-2 hover:bg-red-500/10 hover:text-red-400 rounded-lg transition text-xs text-slate-400 flex items-center gap-2"
                    >
                        <LogOut size={14} />
                        Log Out
                    </button>
                </div>
            </aside>

            {/* Main Chat Area */}
            <div className="flex-1 flex flex-col h-full bg-slate-950 relative min-w-0">

                {/* Floating Top Bar */}
                <div className="absolute top-3 left-4 right-4 z-10 flex items-center justify-between pointer-events-none">
                    <div className="pointer-events-auto">
                        {!showSidebar && (
                            <button
                                onClick={() => setShowSidebar(true)}
                                className="p-2 bg-slate-900/80 hover:bg-slate-800 border border-slate-800 text-slate-300 rounded-lg transition shadow-md backdrop-blur"
                                title="Open Sidebar"
                            >
                                <PanelLeft size={20} />
                            </button>
                        )}
                    </div>
                    <div className="text-right pointer-events-auto">
                        <h2 className="text-sm font-semibold text-slate-300 bg-slate-900/80 px-3 py-1 rounded-lg border border-slate-800/80 shadow-md backdrop-blur inline-block">
                            AI Assistant
                        </h2>
                    </div>
                </div>

                <main ref={scrollContainerRef} className="flex-1 overflow-y-auto px-4 md:px-6 pt-14 pb-6 custom-scrollbar">
                    <div className="max-w-3xl mx-auto space-y-6">
                        {/* Streamlined Welcome State */}
                        {messages.length === 0 && (
                            <div className="flex flex-col items-center justify-center text-center py-16">
                                <h1 className="text-2xl md:text-3xl font-bold text-slate-100">
                                    Welcome, <span className="bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent">{firstName}</span>!
                                </h1>
                                <p className="text-slate-400 text-sm mt-2">
                                    Type your prompt below to start a conversation.
                                </p>
                            </div>
                        )}

                        {messages.map((message) => (
                            <div
                                key={message.id}
                                className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'} animate-fadeIn`}
                            >
                                {message.type === 'ai' && (
                                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white text-xs font-bold mr-3 shadow-sm">
                                        AI
                                    </div>
                                )}

                                <div
                                    className={`max-w-[85%] sm:max-w-xl px-4 py-3 rounded-2xl text-sm ${message.type === 'user'
                                        ? 'bg-blue-600 text-white rounded-br-none shadow-sm'
                                        : 'bg-slate-900 text-slate-200 rounded-bl-none border border-slate-800'
                                        }`}
                                >
                                    <p className="leading-relaxed whitespace-pre-wrap break-words">
                                        {message.content}
                                    </p>

                                    {message.type === 'ai' && !message.isStreaming && message.content && (
                                        <div className="flex gap-2 mt-2 pt-2 border-t border-slate-800 text-slate-400">
                                            <button
                                                onClick={() => copyToClipboard(message.content)}
                                                className="p-1 hover:bg-slate-800 rounded transition hover:text-slate-200"
                                                title="Copy message"
                                            >
                                                <Copy size={14} />
                                            </button>
                                            <button
                                                className="p-1 hover:bg-slate-800 rounded transition hover:text-slate-200"
                                                title="Like"
                                            >
                                                <ThumbsUp size={14} />
                                            </button>
                                            <button
                                                className="p-1 hover:bg-slate-800 rounded transition hover:text-slate-200"
                                                title="Dislike"
                                            >
                                                <ThumbsDown size={14} />
                                            </button>
                                        </div>
                                    )}

                                    {message.type === 'ai' && message.isStreaming && (
                                        <div className="flex gap-1 mt-2">
                                            <div className="w-1.5 h-1.5 rounded-full bg-slate-500 animate-bounce" style={{ animationDelay: '0s' }}></div>
                                            <div className="w-1.5 h-1.5 rounded-full bg-slate-500 animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                                            <div className="w-1.5 h-1.5 rounded-full bg-slate-500 animate-bounce" style={{ animationDelay: '0.4s' }}></div>
                                        </div>
                                    )}
                                </div>

                                {message.type === 'user' && (
                                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center text-white text-xs font-bold ml-3 shadow-sm border border-slate-600">
                                        {firstName.charAt(0).toUpperCase()}
                                    </div>
                                )}
                            </div>
                        ))}

                        <div ref={messagesEndRef} />
                    </div>
                </main>

                {/* Prompt Section: Shifted lower down with dynamic expanding textarea */}
                <footer className=" bg-slate-950/90 backdrop-blur-md pt-3 pb-3 px-4">
                    <div className="max-w-3xl mx-auto">
                        <div className="flex gap-2 items-end">
                            <div className="flex-1 relative">
                                <textarea
                                    ref={inputRef}
                                    value={inputValue}
                                    onChange={handleInputChange}
                                    onKeyDown={handleKeyPress}
                                    placeholder={isLoading ? "Press Enter or click Stop to halt response..." : "Ask me anything..."}
                                    className="w-full px-4 py-3 text-sm rounded-xl border border-slate-800 bg-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 resize-none transition-all text-slate-100 placeholder-slate-500 custom-scrollbar min-h-[44px] max-h-48 overflow-y-auto leading-relaxed"
                                    rows={1}
                                />
                            </div>

                            {isLoading ? (
                                <button
                                    onClick={handleStopResponse}
                                    className="p-3 bg-red-600 hover:bg-red-500 text-white rounded-xl shadow transition flex-shrink-0 h-[44px] w-[44px] flex items-center justify-center"
                                    title="Stop Response"
                                >
                                    <Square size={18} className="fill-current" />
                                </button>
                            ) : (
                                <button
                                    onClick={handleSendMessage}
                                    disabled={inputValue.trim() === ''}
                                    className="p-3 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-600 text-white rounded-xl shadow transition disabled:cursor-not-allowed flex-shrink-0 h-[44px] w-[44px] flex items-center justify-center"
                                >
                                    <Send size={18} />
                                </button>
                            )}
                        </div>

                        <p className="text-center text-[11px] text-slate-500 mt-2.5">
                            {isLoading ? "Press Enter to stop generating" : "Press Shift + Enter for new line • Enter to send"}
                        </p>
                    </div>
                </footer>
            </div>

            {showSidebar && isMobile && (
                <div
                    className="fixed inset-0 bg-black/60 backdrop-blur-sm z-30 md:hidden"
                    onClick={() => setShowSidebar(false)}
                />
            )}

            <style>{`
                @keyframes fadeIn {
                    from {
                        opacity: 0;
                        transform: translateY(6px);
                    }
                    to {
                        opacity: 1;
                        transform: translateY(0);
                    }
                }

                .animate-fadeIn {
                    animation: fadeIn 0.25s ease-out forwards;
                }

                .custom-scrollbar::-webkit-scrollbar {
                    width: 6px;
                    height: 6px;
                }

                .custom-scrollbar::-webkit-scrollbar-track {
                    background: transparent;
                }

                .custom-scrollbar::-webkit-scrollbar-thumb {
                    background: #334155;
                    border-radius: 9999px;
                }

                .custom-scrollbar::-webkit-scrollbar-thumb:hover {
                    background: #475569;
                }
            `}</style>
        </div>
    );
}