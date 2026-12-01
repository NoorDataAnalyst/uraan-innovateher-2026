import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Send, Sparkles, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { ChatMessage } from '../types/uraan';

const STARTER_PROMPTS_EN = [
  'How can I start freelancing safely from home?',
  'Help me plan a small tailoring or baking business',
  'How do I spot fake online job offers?',
  'Write a polite beginner introduction message for a client',
];

const STARTER_PROMPTS_UR = [
  'گھر بیٹھے محفوظ طریقے سے فری لانسنگ کیسے شروع کروں؟',
  'کم سرمائے سے گھریلو کاروبار کا منصوبہ بتائیں',
  'جعلی نوکری کی پیشکش کو کیسے پہچانیں؟',
];

export function UraanAssistantDrawer({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { user, token, apiFetch } = useAuth();
  const [lang, setLang] = useState<'en' | 'ur'>(user?.language === 'ur' ? 'ur' : 'en');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open || !token) return;
    apiFetch<{ messages: ChatMessage[] }>('/api/ai/chat/history')
      .then((res) => setMessages(res.messages || []))
      .catch(() => {
        // Ignore initial history load error
      });
  }, [open, token, apiFetch]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open]);

  if (!open) return null;

  const sendMessage = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim();
    if (!text || sending) return;
    setError(null);
    setInput('');

    const optimisticUser: ChatMessage = {
      id: `local-${Date.now()}`,
      role: 'user',
      text,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimisticUser]);
    setSending(true);

    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;

      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          message: text,
          language: lang,
          history: messages.slice(-6).map((m) => ({ role: m.role, text: m.text })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Assistant unavailable');
      }
      setMessages((prev) => [
        ...prev,
        data.message || {
          id: `ai-${Date.now()}`,
          role: 'assistant',
          text: data.reply,
          safetyTriggered: data.safetyTriggered,
          createdAt: new Date().toISOString(),
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach Uraan Assistant.');
    } finally {
      setSending(false);
    }
  };

  const prompts = lang === 'ur' ? STARTER_PROMPTS_UR : STARTER_PROMPTS_EN;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/30">
      <div className="w-full max-w-md bg-white h-full flex flex-col border-l border-[#E5DCE7] shadow-xl">
        <div className="px-5 py-4 border-b border-[#E5DCE7] flex items-center justify-between gap-3 bg-[#FAF7F2]">
          <div>
            <div className="font-display text-lg font-semibold text-[#45243D]">Uraan Assistant</div>
            <div className="text-xs text-[#34313A]/75">
              Learning & livelihood guide · Not a legal or medical substitute
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center bg-[#F1EAF3] rounded-lg p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2.5 py-1 rounded-md font-medium ${
                  lang === 'en' ? 'bg-white text-[#45243D] shadow-xs' : 'text-[#34313A]/75'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLang('ur')}
                className={`px-2.5 py-1 rounded-md font-medium ${
                  lang === 'ur' ? 'bg-white text-[#45243D] shadow-xs' : 'text-[#34313A]/75'
                }`}
              >
                اردو
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Uraan Assistant"
              className="p-1.5 rounded-lg text-[#34313A] hover:bg-[#F1EAF3]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-[#FAF7F2]/50">
          <div className="p-3.5 rounded-xl bg-[#F1EAF3] border border-[#E5DCE7] text-xs text-[#34313A] space-y-1.5">
            <p className="font-medium text-[#45243D]">Respectful, confidential guidance</p>
            <p>
              Ask about skills, freelancing, small business pricing, resumes, or Uraan tools. For urgent
              safety or legal matters, connect with{' '}
              <Link to="/support-resources/emergency" onClick={onClose} className="underline font-semibold text-[#45243D]">
                verified emergency helplines
              </Link>
              .
            </p>
          </div>

          {messages.length === 0 && (
            <div className="space-y-2 pt-2">
              <div className="text-xs font-medium text-[#79577F]">Suggested questions</div>
              {prompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => sendMessage(prompt)}
                  className={`w-full text-left p-3 rounded-xl bg-white border border-[#E5DCE7] hover:border-[#79577F] text-xs text-[#34313A] transition-colors ${
                    lang === 'ur' ? 'font-urdu text-sm' : ''
                  }`}
                >
                  {prompt}
                </button>
              ))}
            </div>
          )}

          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[88%] rounded-xl px-4 py-3 text-sm whitespace-pre-wrap leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-[#45243D] text-white'
                    : 'bg-white border border-[#E5DCE7] text-[#34313A]'
                } ${/[\u0600-\u06FF]/.test(msg.text) ? 'font-urdu' : ''}`}
              >
                {msg.text}
              </div>

              {msg.safetyTriggered && (
                <div className="mt-2 p-3 rounded-xl bg-[#FDF2F2] border border-[#E5B4B4] text-xs text-[#34313A] space-y-1.5 max-w-[92%]">
                  <div className="flex items-center gap-1.5 font-semibold text-[#8C2D2D]">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>Human Support & Safety Resources</span>
                  </div>
                  <p>
                    You deserve safety and support. Please reach out to trained professionals:
                    Punjab Women Helpline <strong>1043</strong>, Ministry of Human Rights <strong>1099</strong>,
                    or Police <strong>15</strong>.
                  </p>
                  <Link
                    to="/support-resources/emergency"
                    onClick={onClose}
                    className="inline-block font-semibold text-[#45243D] underline"
                  >
                    Open Emergency Resources Page
                  </Link>
                </div>
              )}
            </div>
          ))}

          {sending && (
            <div className="flex items-center gap-2 text-xs text-[#79577F] px-2">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Preparing a thoughtful response...</span>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
              {error}
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="p-4 border-t border-[#E5DCE7] bg-white flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={lang === 'ur' ? 'یہاں اپنا سوال لکھیں...' : 'Ask about skills, work, or Uraan...'}
            dir={lang === 'ur' ? 'rtl' : 'ltr'}
            className="flex-1 px-3.5 py-2.5 rounded-lg border border-[#E5DCE7] text-sm focus:outline-none focus:border-[#45243D]"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            aria-label="Send message"
            className="p-2.5 rounded-lg bg-[#45243D] text-white hover:bg-[#5B3151] disabled:opacity-50 transition-colors"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
