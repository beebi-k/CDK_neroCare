import { useEffect, useRef, useState } from "react";
import { Bot, FileText, Send, User } from "lucide-react";
import PageHeader from "../../components/common/PageHeader";
import Button from "../../components/ui/Button";
import Input from "../../components/ui/Input";
import Select from "../../components/ui/Select";
import useNotifications from "../../hooks/useNotifications";
import { getErrorMessage } from "../../services/api";
import * as aiService from "../../services/aiService";
import { AI_LANGUAGES } from "../../utils/constants";

const SUGGESTIONS = [
  "What does eGFR mean?",
  "What is a normal serum creatinine level?",
  "How does high blood pressure affect the kidneys?",
  "What foods are usually limited in CKD?",
];

const DISCLAIMER = "General health information only. I can't diagnose, prescribe or replace your doctor. In an emergency call 112.";

export default function AIHealthAssistant() {
  const { error } = useNotifications();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [language, setLanguage] = useState("en");
  const [reportText, setReportText] = useState("");
  const [showReport, setShowReport] = useState(false);
  const [useRecord, setUseRecord] = useState(false);
  const [sending, setSending] = useState(false);
  const endRef = useRef(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, sending]);

  const send = async (text) => {
    const message = (text ?? input).trim();
    if (!message || sending) return;
    const history = messages.map((m) => ({ role: m.role, content: m.content }));
    setMessages((m) => [...m, { role: "user", content: message }]);
    setInput("");
    setSending(true);
    try {
      const res = await aiService.chat({
        message, language, history, context: showReport && reportText.trim() ? reportText.trim() : null, include_latest_record: useRecord,
      });
      setMessages((m) => [...m, { role: "assistant", content: res.reply }]);
    } catch (err) {
      error(getErrorMessage(err));
      setMessages((m) => [...m, { role: "assistant", content: "Sorry, I couldn't answer that right now. Please try again in a moment.", failed: true }]);
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <PageHeader title="AI health assistant" subtitle="Ask about kidney health, lab terms and reports in English, Hindi or Telugu." />
      <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900" role="note">{DISCLAIMER}</div>

      <div className="flex h-[65vh] min-h-[28rem] flex-col rounded-xl border border-slate-200 bg-surface shadow-sm">
        <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 p-3">
          <Select aria-label="Reply language" className="w-44" value={language} onChange={(e) => setLanguage(e.target.value)} options={AI_LANGUAGES} />
          <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600">
            <input type="checkbox" className="h-4 w-4 rounded border-slate-300 text-brand-600" checked={useRecord} onChange={(e) => setUseRecord(e.target.checked)} />
            Use my latest measurements
          </label>
          <Button size="sm" variant="ghost" icon={FileText} onClick={() => setShowReport(!showReport)}>{showReport ? "Hide report text" : "Explain a report"}</Button>
        </div>
        {showReport && (
          <div className="border-b border-slate-100 p-3">
            <Input as="textarea" rows={4} maxLength={4000} aria-label="Paste report text" placeholder="Paste the text of your lab report here, then ask “Explain this report”. Don't include names or ID numbers." value={reportText} onChange={(e) => setReportText(e.target.value)} />
          </div>
        )}

        <div className="flex-1 space-y-4 overflow-y-auto p-4" aria-live="polite">
          {messages.length === 0 && (
            <div className="mx-auto max-w-md py-8 text-center">
              <Bot className="mx-auto text-brand-600" size={36} aria-hidden />
              <p className="mt-2 font-medium text-slate-800">How can I help today?</p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {SUGGESTIONS.map((s) => <button key={s} onClick={() => send(s)} className="rounded-full border border-slate-200 px-3 py-1.5 text-xs text-slate-600 hover:border-brand-300 hover:bg-brand-50">{s}</button>)}
              </div>
            </div>
          )}
          {messages.map((m, i) => (
            <div key={i} className={`flex gap-3 ${m.role === "user" ? "flex-row-reverse" : ""}`}>
              <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full ${m.role === "user" ? "bg-slate-200 text-slate-700" : "bg-brand-100 text-brand-700"}`}>
                {m.role === "user" ? <User size={16} aria-hidden /> : <Bot size={16} aria-hidden />}
              </span>
              <div className={`max-w-[80%] whitespace-pre-wrap rounded-xl px-4 py-2.5 text-sm ${m.role === "user" ? "bg-primary text-primary-foreground" : m.failed ? "bg-red-50 text-red-800" : "bg-slate-100 text-slate-800"}`}>{m.content}</div>
            </div>
          ))}
          {sending && <p className="text-sm text-slate-400" role="status">Assistant is typing…</p>}
          <div ref={endRef} />
        </div>

        <form onSubmit={(e) => { e.preventDefault(); send(); }} className="flex gap-2 border-t border-slate-100 p-3">
          <input aria-label="Your question" className="flex-1 rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100" placeholder="Type your question…" maxLength={2000} value={input} onChange={(e) => setInput(e.target.value)} />
          <Button type="submit" icon={Send} loading={sending} disabled={!input.trim()}>Send</Button>
        </form>
      </div>
    </>
  );
}
