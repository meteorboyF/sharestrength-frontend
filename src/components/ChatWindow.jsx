import React, { useState, useEffect, useRef } from 'react';
import { Send, ChevronLeft, MessagesSquare, ShieldCheck, UserCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Avatar } from './ui';
import MessageBubble from './MessageBubble';
import { getConversation, sendMessage, markConversationAsRead } from '../services/api';

const ChatWindow = ({ conversationId, currentUserId, currentUserType, onBack }) => {
    const [messages, setMessages] = useState([]);
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);
    const [conversation, setConversation] = useState(null);
    const [newMessage, setNewMessage] = useState('');
    const messagesEndRef = useRef(null);
    const scrollRef = useRef(null);
    const pollIntervalRef = useRef(null);
    const textareaRef = useRef(null);

    const scrollToBottom = () => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    };

    const fetchMessages = async (showLoading = true) => {
        try {
            if (showLoading) setLoading(true);
            const response = await getConversation(conversationId);
            setConversation(response.data.conversation);
            setMessages(response.data.messages.data || []);

            // Mark conversation as read
            await markConversationAsRead(conversationId);
        } catch (error) {
            console.error('Failed to fetch messages:', error);
        } finally {
            if (showLoading) setLoading(false);
        }
    };

    const handleSendMessage = async (e) => {
        e.preventDefault();
        if (!conversation || !newMessage.trim()) return;

        setSending(true);
        try {
            await sendMessage({
                receiver_id: conversation.other_user.id,
                receiver_type: conversation.other_user.type,
                task_id: conversation.task?.task_id || null,
                content: newMessage.trim(),
            });

            setNewMessage('');
            // Refresh messages to get the properly formatted data
            await fetchMessages(false);
            scrollToBottom();
        } catch (error) {
            console.error('Failed to send message:', error);
            alert('Failed to send message. Please try again.');
        } finally {
            setSending(false);
        }
    };

    useEffect(() => {
        if (conversationId) {
            fetchMessages();

            // Poll for new messages every 3 seconds
            pollIntervalRef.current = setInterval(() => {
                fetchMessages(false);
            }, 3000);
        }

        return () => {
            if (pollIntervalRef.current) {
                clearInterval(pollIntervalRef.current);
            }
        };
    }, [conversationId]);

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    // Auto-resize textarea
    useEffect(() => {
        if (textareaRef.current) {
            textareaRef.current.style.height = 'auto';
            textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 128) + 'px';
        }
    }, [newMessage]);

    if (!conversationId) {
        return (
            <div className="flex flex-1 flex-col items-center justify-center bg-canvas p-8 text-center">
                <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-3xl bg-white shadow-lift">
                    <MessagesSquare size={36} className="text-primary" />
                </div>
                <h3 className="text-xl font-bold text-neutral-darkest">Your messages</h3>
                <p className="mt-2 max-w-sm leading-relaxed text-neutral-medium">
                    Pick a conversation to coordinate tasks, share details and stay in touch with your {currentUserType === 'helper' ? 'clients' : 'HelpMates'}.
                </p>
                <p className="mt-6 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-medium text-neutral-medium shadow-soft"><ShieldCheck size={14} className="text-emerald-600" />Only you and the other person can see these chats</p>
            </div>
        );
    }

    if (loading) {
        return (
            <div className="flex h-full flex-col">
                <div className="flex items-center gap-3 border-b border-slate-100 px-6 py-4">
                    <div className="h-10 w-10 animate-pulse rounded-full bg-slate-100" />
                    <div className="h-4 w-32 animate-pulse rounded bg-slate-100" />
                </div>
                <div className="flex-1 space-y-4 p-6">
                    {[60, 40, 70, 50].map((w, i) => (
                        <div key={i} className={`flex ${i % 2 ? 'justify-end' : ''}`}><div className="h-12 animate-pulse rounded-2xl bg-slate-100" style={{ width: `${w}%` }} /></div>
                    ))}
                </div>
            </div>
        );
    }

    const other = conversation?.other_user || {};
    const profileLink = other.id ? (other.role === 'helpmate' || other.account_type === 'helpmate' || other.role === 'caregiver' ? `/profile/helpmate/${other.id}` : `/user/${other.id}`) : null;
    const QUICK = currentUserType === 'helper'
        ? ['On my way! 🚶', 'I have arrived.', 'Running about 10 minutes late, sorry!', 'All done, thank you!']
        : ['Thank you so much! 🙏', 'What time can you arrive?', 'Can we reschedule?', 'Please call me when you arrive.'];

    const dayLabel = (iso) => {
        const d = new Date(iso);
        const today = new Date();
        const y = new Date(); y.setDate(today.getDate() - 1);
        if (d.toDateString() === today.toDateString()) return 'Today';
        if (d.toDateString() === y.toDateString()) return 'Yesterday';
        return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
    };

    return (
        <div className="flex h-full flex-col bg-white">
            {conversation && (
                <header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-slate-100 bg-white/90 px-4 py-3 backdrop-blur-md sm:px-6">
                    <div className="flex min-w-0 items-center gap-3">
                        <button onClick={onBack} className="rounded-lg p-2 hover:bg-slate-100 md:hidden" aria-label="Back to conversations">
                            <ChevronLeft size={20} />
                        </button>
                        <div className="relative">
                            <Avatar src={other.profile_photo} name={other.name} />
                            <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-400" />
                        </div>
                        <div className="min-w-0">
                            <h2 className="truncate font-bold leading-tight text-neutral-darkest">{other.name}</h2>
                            <p className="text-xs font-medium text-neutral-medium">{other.role === 'caregiver' || other.role === 'helpmate' ? 'HelpMate' : other.role === 'pwd' || other.role === 'user' ? 'Member' : (other.role || '')}{conversation.task?.title ? ` · ${conversation.task.title}` : ''}</p>
                        </div>
                    </div>
                    {profileLink && (
                        <Link to={profileLink} className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold text-neutral-dark transition hover:bg-primary-50 hover:text-primary">
                            <UserCircle size={18} /><span className="hidden sm:inline">View profile</span>
                        </Link>
                    )}
                </header>
            )}

            <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto bg-canvas/60 p-4 sm:p-6" aria-live="polite">
                {messages.length === 0 ? (
                    <div className="flex h-full flex-col items-center justify-center text-center">
                        <Avatar src={other.profile_photo} name={other.name} size="lg" />
                        <p className="mt-3 font-semibold text-neutral-darkest">Say hello to {other.name?.split(' ')[0]}</p>
                        <p className="text-sm text-neutral-medium">Try one of the quick replies below.</p>
                    </div>
                ) : (
                    <>
                        {messages.map((message, i) => {
                            const showDay = i === 0 || new Date(message.created_at).toDateString() !== new Date(messages[i - 1].created_at).toDateString();
                            return (
                                <React.Fragment key={message.id}>
                                    {showDay && (
                                        <div className="flex items-center gap-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                                            <span className="h-px flex-1 bg-slate-200" />{dayLabel(message.created_at)}<span className="h-px flex-1 bg-slate-200" />
                                        </div>
                                    )}
                                    <MessageBubble message={message} isOwnMessage={parseInt(message.sender_id) === parseInt(currentUserId) && message.sender_type === currentUserType} />
                                </React.Fragment>
                            );
                        })}
                        <div ref={messagesEndRef} />
                    </>
                )}
            </div>

            <footer className="border-t border-slate-100 bg-white p-3 sm:p-4">
                <div className="mx-auto mb-2 flex max-w-4xl gap-2 overflow-x-auto pb-1">
                    {QUICK.map(q => (
                        <button key={q} type="button" onClick={() => { setNewMessage(q); textareaRef.current?.focus(); }}
                            className="flex-shrink-0 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-neutral-dark transition hover:border-primary-200 hover:bg-primary-50 hover:text-primary">
                            {q}
                        </button>
                    ))}
                </div>
                <form onSubmit={handleSendMessage}
                    className="mx-auto flex max-w-4xl items-end gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-2 transition-all focus-within:border-primary-200 focus-within:bg-white focus-within:ring-4 focus-within:ring-primary/10">
                    <label htmlFor="chat-input" className="sr-only">Message</label>
                    <textarea
                        id="chat-input"
                        ref={textareaRef}
                        rows="1"
                        placeholder={`Message ${other.name?.split(' ')[0] || ''}…`}
                        className="max-h-32 min-h-[40px] flex-1 resize-none border-none bg-transparent px-2 py-2 text-sm outline-none"
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                                e.preventDefault();
                                handleSendMessage(e);
                            }
                        }}
                        disabled={sending}
                    />
                    <button type="submit" disabled={!newMessage.trim() || sending} aria-label="Send message"
                        className={`rounded-xl p-3 transition-all active:scale-95 ${newMessage.trim() && !sending ? 'bg-primary text-white shadow-glow hover:bg-primary-dark' : 'cursor-not-allowed bg-slate-200 text-slate-400'}`}>
                        <Send size={18} />
                    </button>
                </form>
                <p className="mx-auto mt-1.5 hidden max-w-4xl px-1 text-[11px] text-slate-400 sm:block">Enter to send · Shift + Enter for a new line</p>
            </footer>
        </div>
    );
};

export default ChatWindow;
