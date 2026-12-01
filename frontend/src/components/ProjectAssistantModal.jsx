import React, { useState } from 'react';
import { MessageSquareText, X, Send, Sparkles } from 'lucide-react';
import { api } from '../api';

const QUICK_QUESTIONS = [
  'What is the tech stack and architecture?',
  'Explain the end-to-end workflow',
  'How do Multi-Turn Adaptive Attacks work?',
  'How does the Mystery Challenge output filter work?',
  'How is Risk Score calculated?',
  'What OWASP GenAI categories are covered?',
];

export default function ProjectAssistantModal() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: 'Hi! Ask me anything about PromptShield AI — tech stack, workflow, OWASP mapping, Multi-Turn attacks, Risk Score formula, or the Mystery Challenge.',
    },
  ]);

  const sendQuestion = async (qText) => {
    const q = (qText || input).trim();
    if (!q || loading) return;
    setInput('');
    setMessages((prev) => [...prev, { role: 'user', text: q }]);
    setLoading(true);
    try {
      const res = await api.askProjectAssistant(q);
      setMessages((prev) => [...prev, { role: 'assistant', text: res.answer }]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: `Error querying Project Assistant: ${err.message}` },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="fixed bottom-5 right-5 z-40 px-4 py-3 rounded-full bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold text-xs shadow-xl shadow-amber-500/25 flex items-center gap-2 transition"
          title="Ask any question about PromptShield AI"
        >
          <MessageSquareText className="w-4 h-4" />
          Ask Project AI
        </button>
      )}

      {open && (
        <div className="fixed bottom-5 right-5 z-50 w-[390px] max-w-[calc(100vw-2rem)] bg-[#0A0A0A] border border-zinc-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
          <div className="px-4 py-3 border-b border-zinc-800 flex items-center justify-between bg-[#050505]">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <div>
                <div className="text-xs font-bold text-white">PromptShield Project Copilot</div>
                <div className="text-[10px] text-zinc-400">Tech Stack · Architecture · Judge Q&A</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="p-1 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="px-3 py-2 border-b border-zinc-800 flex flex-wrap gap-1.5 bg-black/50">
            {QUICK_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => sendQuestion(q)}
                className="text-[10px] px-2 py-1 rounded-md bg-zinc-900 hover:bg-zinc-800 text-amber-300 border border-zinc-800 transition text-left"
              >
                {q}
              </button>
            ))}
          </div>

          <div className="p-3 space-y-2.5 max-h-72 overflow-y-auto text-xs">
            {messages.map((m, i) => (
              <div
                key={i}
                className={`p-2.5 rounded-xl whitespace-pre-wrap leading-relaxed ${
                  m.role === 'user'
                    ? 'bg-amber-500/15 border border-amber-500/30 text-amber-100 ml-8'
                    : 'bg-zinc-900 border border-zinc-800 text-zinc-200 mr-4'
                }`}
              >
                {m.text}
              </div>
            ))}
            {loading && <div className="text-[11px] text-zinc-400 italic">Thinking...</div>}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendQuestion();
            }}
            className="p-3 border-t border-zinc-800 flex gap-2 bg-[#050505]"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask any judge question..."
              className="flex-1 bg-black border border-zinc-700 rounded-lg px-3 py-2 text-xs text-zinc-100 focus:outline-none focus:border-amber-500"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-zinc-950 font-bold text-xs flex items-center gap-1 transition"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
