import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mic, MicOff, Volume2, VolumeX } from 'lucide-react';

// Lightweight on-device assistant. In production this is backed by the
// Gemini + Qdrant RAG endpoint (backend ChatbotController); here it answers
// from a curated knowledge base so the demo works offline.
const KNOWLEDGE = [
  {
    keys: ['post', 'new task', 'create task', 'need help', 'request'],
    answer: 'To get help, post a task: describe what you need, pick a skill category, set urgency and an hourly rate. Verified HelpMates nearby can then apply.',
    actions: [{ label: 'Post a task', to: '/post-task' }],
  },
  {
    keys: ['find', 'helper', 'helpmate', 'caregiver', 'hire', 'search'],
    answer: 'You can browse verified HelpMates by name or skill, read their reviews, and hire one directly — they get your task as an offer.',
    actions: [{ label: 'Find a HelpMate', to: '/find-helper' }],
  },
  {
    keys: ['price', 'cost', 'rate', 'how much', 'fee', 'charge'],
    answer: 'You set the hourly rate when posting (minimum $10/hr). Most HelpMates charge $18–$30/hr. You only pay for time actually worked, rounded to the nearest half hour.',
  },
  {
    keys: ['pay', 'payment', 'bill', 'invoice'],
    answer: 'When a HelpMate finishes, the time is calculated automatically and appears under “Pending Payments” on your dashboard. Confirm it in one click, then rate your helper.',
    actions: [{ label: 'Payment history', to: '/payment' }],
  },
  {
    keys: ['sos', 'emergency', 'danger', 'fell', 'fall', 'unsafe', 'urgent help'],
    answer: 'Press the red SOS button at the top of your dashboard. After a 3-second countdown it alerts your trusted contacts and active HelpMate with your location. In a life-threatening emergency, call 999.',
    actions: [{ label: 'Manage trusted contacts', to: '/trusted-contacts' }],
  },
  {
    keys: ['trusted', 'contact', 'family', 'guardian'],
    answer: 'Trusted contacts are people we notify during an SOS. You can add several and choose a primary contact.',
    actions: [{ label: 'Trusted contacts', to: '/trusted-contacts' }],
  },
  {
    keys: ['safe', 'verify', 'verified', 'trust', 'background'],
    answer: 'Every HelpMate is verified by our admin team before they can accept work, and each one has public ratings and reviews from past clients.',
  },
  {
    keys: ['message', 'chat', 'talk', 'contact helper'],
    answer: 'You can message any applicant or HelpMate from your dashboard or their profile. Conversations are in the Messages page.',
    actions: [{ label: 'Open messages', to: '/messages' }],
  },
  {
    keys: ['shop', 'buy', 'marketplace', 'wheelchair', 'device', 'product', 'cart'],
    answer: 'The Marketplace has assistive devices — mobility aids, braille displays, hearing aids and smart-home tools — from trusted vendors.',
    actions: [{ label: 'Browse marketplace', to: '/marketplace' }],
  },
  {
    keys: ['resource', 'learn', 'sign language', 'audiobook', 'tutorial', 'video'],
    answer: 'The Resource Library has sign-language lessons, audiobooks and tutorials in accessible formats.',
    actions: [{ label: 'Resource library', to: '/resources' }],
  },
  {
    keys: ['accessib', 'font', 'contrast', 'voice', 'eye', 'speech', 'read aloud', 'blind', 'deaf'],
    answer: 'Open the accessibility button (bottom-left) to change text size, switch on high contrast, read pages aloud, or enable voice navigation and eye tracking.',
  },
  {
    keys: ['become', 'earn', 'work as', 'job', 'volunteer'],
    answer: 'Anyone with a caring attitude can register as a HelpMate, list their skills, and choose tasks that fit their schedule.',
    actions: [{ label: 'Become a HelpMate', to: '/register-helpmate' }],
  },
  {
    keys: ['profile', 'account', 'photo', 'edit'],
    answer: 'You can update your details, bio and photo from your profile page.',
    actions: [{ label: 'My profile', to: '/my-profile' }],
  },
  {
    keys: ['donat', 'support', 'fund'],
    answer: 'Donations fund wheelchairs, medical support and HelpMate training. Every taka is tracked publicly on our homepage transparency chart.',
    actions: [{ label: 'See transparency report', to: '/' }],
  },
];

const GREETING = /\b(hi|hello|hey|salam|assalam|good (morning|afternoon|evening))\b/i;
const THANKS = /\b(thanks|thank you|thx|dhonnobad)\b/i;

const SUGGESTIONS = ['How do I post a task?', 'How much does it cost?', 'Is it safe?', 'What does SOS do?'];

function reply(text) {
  const t = text.toLowerCase();
  if (THANKS.test(t)) return { text: "You're welcome! Anything else I can help with? 😊" };
  let best = null;
  let bestScore = 0;
  KNOWLEDGE.forEach(k => {
    const score = k.keys.reduce((s, key) => (t.includes(key) ? s + key.length : s), 0);
    if (score > bestScore) { best = k; bestScore = score; }
  });
  if (best) return { text: best.answer, actions: best.actions };
  if (GREETING.test(t)) return { text: 'Hello! 👋 I can help you post tasks, find HelpMates, manage payments, or use accessibility tools. What do you need?' };
  return {
    text: "I'm not sure about that yet. Try asking about posting a task, finding a HelpMate, payments, SOS, or accessibility features.",
  };
}

const Chatbot = () => {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    { id: 1, text: "Hi! I'm your ShareStrength Assistant. How can I help you today?", sender: 'bot' }
  ]);
  const [inputText, setInputText] = useState('');
  const [typing, setTyping] = useState(false);
  const [listening, setListening] = useState(false);
  const [speakReplies, setSpeakReplies] = useState(false);
  const messagesEndRef = useRef(null);
  const recognitionRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typing]);

  const speak = (text) => {
    if (!speakReplies || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
  };

  const send = (raw) => {
    const text = raw.trim();
    if (!text) return;
    setMessages(prev => [...prev, { id: Date.now(), text, sender: 'user' }]);
    setInputText('');
    setTyping(true);
    setTimeout(() => {
      const r = reply(text);
      setTyping(false);
      setMessages(prev => [...prev, { id: Date.now() + 1, sender: 'bot', ...r }]);
      speak(r.text);
    }, 600 + Math.random() * 500);
  };

  const handleSendMessage = (e) => {
    e.preventDefault();
    send(inputText);
  };

  const toggleVoice = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      alert('Voice input is not supported in this browser. Try Chrome or Edge.');
      return;
    }
    if (listening) {
      recognitionRef.current?.stop();
      return;
    }
    const rec = new SR();
    rec.lang = 'en-US';
    rec.interimResults = false;
    rec.onresult = (e) => send(e.results[0][0].transcript);
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end pointer-events-none">

      {/* Chat Window */}
      {isOpen && (
        <div className="bg-white w-[22rem] max-w-[calc(100vw-3rem)] h-[30rem] rounded-2xl shadow-2xl border border-neutral-200 mb-4 flex flex-col overflow-hidden pointer-events-auto animate-fade-in-up" role="dialog" aria-label="ShareStrength Assistant">
          {/* Header */}
          <div className="bg-gradient-to-r from-primary to-primary-light p-4 text-white flex justify-between items-center">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
              <div>
                <h3 className="font-bold text-sm">ShareStrength Assistant</h3>
                <p className="text-[11px] text-white/70">Usually replies instantly</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button onClick={() => setSpeakReplies(!speakReplies)} className="p-1.5 rounded-full hover:bg-white/20" aria-label={speakReplies ? 'Mute spoken replies' : 'Read replies aloud'} title={speakReplies ? 'Mute spoken replies' : 'Read replies aloud'}>
                {speakReplies ? <Volume2 size={16} /> : <VolumeX size={16} />}
              </button>
              <button onClick={() => setIsOpen(false)} className="p-1.5 rounded-full hover:bg-white/20" aria-label="Close assistant">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-neutral-light" aria-live="polite">
            {messages.map((msg) => (
              <div key={msg.id} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] rounded-xl p-3 text-sm ${msg.sender === 'user'
                  ? 'bg-primary text-white rounded-br-none'
                  : 'bg-white border border-neutral-200 text-neutral-dark rounded-bl-none shadow-sm'
                  }`}>
                  {msg.text}
                  {msg.actions && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {msg.actions.map(a => (
                        <button key={a.to} onClick={() => { setIsOpen(false); navigate(a.to); }} className="text-xs font-semibold bg-primary/10 text-primary px-2.5 py-1 rounded-full hover:bg-primary/20">
                          {a.label} →
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {typing && (
              <div className="flex justify-start">
                <div className="bg-white border border-neutral-200 rounded-xl rounded-bl-none px-4 py-3 shadow-sm flex gap-1" aria-label="Assistant is typing">
                  {[0, 1, 2].map(i => <span key={i} className="w-1.5 h-1.5 bg-neutral-medium rounded-full animate-bounce" style={{ animationDelay: `${i * 150}ms` }} />)}
                </div>
              </div>
            )}
            {messages.length === 1 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {SUGGESTIONS.map(s => (
                  <button key={s} onClick={() => send(s)} className="text-xs bg-white border border-primary/30 text-primary px-3 py-1.5 rounded-full hover:bg-primary/5">{s}</button>
                ))}
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <form onSubmit={handleSendMessage} className="p-3 bg-white border-t border-neutral-200">
            <div className="flex gap-2">
              <button type="button" onClick={toggleVoice} className={`p-2 rounded-lg transition ${listening ? 'bg-red-500 text-white animate-pulse' : 'bg-neutral-100 text-neutral-dark hover:bg-neutral-200'}`} aria-label={listening ? 'Stop voice input' : 'Speak your question'}>
                {listening ? <MicOff size={18} /> : <Mic size={18} />}
              </button>
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder={listening ? 'Listening…' : 'Ask me anything…'}
                className="flex-1 min-w-0 text-sm border border-neutral-200 rounded-lg px-3 py-2 focus:outline-none focus:border-primary"
                aria-label="Message the assistant"
              />
              <button type="submit" className="bg-primary text-white p-2 rounded-lg hover:bg-primary-dark transition" aria-label="Send">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" /></svg>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Toggle Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="bg-primary hover:bg-primary-dark text-white p-4 rounded-full shadow-lg transition transform hover:scale-105 pointer-events-auto flex items-center justify-center"
        aria-label={isOpen ? 'Close assistant' : 'Open assistant'}
        aria-expanded={isOpen}
      >
        {isOpen ? (
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" /></svg>
        ) : (
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" /></svg>
        )}
      </button>

    </div>
  );
};

export default Chatbot;
