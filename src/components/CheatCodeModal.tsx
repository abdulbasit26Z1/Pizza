import React, { useState } from 'react';
import { TactileButton } from './TactileButton';
import { X, Terminal, CheckCircle2, AlertTriangle, HelpCircle } from 'lucide-react';

interface CheatCodeModalProps {
  onApplyCode: (code: string) => { ok: boolean; message: string };
  onClose: () => void;
}

const CODE_CATALOG = [
  { code: 'PIZZACASH', desc: 'Adds +$5,000 bonus cash to wallet' },
  { code: 'ALLCARS', desc: 'Unlocks all 22 vehicles in dealership' },
  { code: 'TURBONITRO', desc: 'Refills 100% fuel, tires & max nitro' },
  { code: 'FREEPASS', desc: 'Adds +60s bonus delivery timer' },
  { code: 'ROCKETCAR', desc: 'Toggles 1.45x top speed & acceleration' },
  { code: 'ALLMAX', desc: 'Maxes all 4 Pizza Express shop upgrades' }
];

export const CheatCodeModal: React.FC<CheatCodeModalProps> = ({ onApplyCode, onClose }) => {
  const [input, setInput] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [showManual, setShowManual] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = input.trim().toUpperCase();
    if (!cleaned) return;
    const res = onApplyCode(cleaned);
    setFeedback(res);
    if (res.ok) setInput('');
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-3 bg-slate-950/85 overflow-hidden select-none">
      <div className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-3xl p-4 sm:p-5 shadow-2xl text-slate-100 flex flex-col gap-3">
        <div className="flex items-center justify-between pb-2.5 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-400">
              <Terminal className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-white">
                Courier Signal Terminal
              </h2>
              <p className="text-[11px] text-slate-400">
                Enter hidden override sequence
              </p>
            </div>
          </div>

          <TactileButton
            variant="graphite"
            size="icon"
            onClick={onClose}
            className="!min-h-[38px] !min-w-[38px]"
            aria-label="Close Terminal"
          >
            <X className="w-4 h-4" />
          </TactileButton>
        </div>

        <form onSubmit={handleSubmit} className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value.toUpperCase())}
            placeholder="ENTER CODE..."
            autoFocus
            className="flex-1 min-w-0 bg-slate-950 border border-slate-700 focus:border-emerald-400 rounded-xl px-3.5 py-2.5 font-display text-sm font-bold tracking-wider text-emerald-300 placeholder:text-slate-600 outline-none uppercase"
          />
          <TactileButton variant="emerald" size="md" type="submit">
            Activate
          </TactileButton>
        </form>

        {feedback && (
          <div
            className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-2 ${
              feedback.ok
                ? 'bg-emerald-950/70 border-emerald-700 text-emerald-300'
                : 'bg-rose-950/70 border-rose-700 text-rose-300'
            }`}
          >
            {feedback.ok ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
        )}

        <div className="flex items-center justify-between pt-1">
          <button
            type="button"
            onClick={() => setShowManual((v) => !v)}
            className="text-[11px] font-bold text-slate-400 hover:text-slate-200 flex items-center gap-1"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>{showManual ? 'Hide Known Sequences' : 'View Known Sequences'}</span>
          </button>
          <span className="text-[10px] text-slate-500">Keyboard active in-game too</span>
        </div>

        {showManual && (
          <div className="grid grid-cols-1 gap-1.5 bg-slate-950/80 p-2.5 rounded-2xl border border-slate-800">
            {CODE_CATALOG.map((item) => (
              <button
                key={item.code}
                type="button"
                onClick={() => setInput(item.code)}
                className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-left"
              >
                <span className="font-display text-xs font-bold text-emerald-400">{item.code}</span>
                <span className="text-[10px] text-slate-400 truncate">{item.desc}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
