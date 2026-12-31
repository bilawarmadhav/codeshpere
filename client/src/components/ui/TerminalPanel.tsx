import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Terminal as TerminalIcon, Play, X, ChevronDown, ChevronUp, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Button } from './Button';

// ─── Safe Sandbox Executor ────────────────────────────────────────────────────
// Runs code inside a hidden iframe sandbox — no access to parent window/DOM.
// Only the code's return value / console.log output is captured.
const runCodeSandboxed = (code: string): Promise<{ output: string; error: string | null }> => {
  return new Promise(resolve => {
    // Use an iframe with sandbox attribute — completely isolated
    const iframe = document.createElement('iframe');
    iframe.setAttribute('sandbox', 'allow-scripts');
    iframe.style.display = 'none';
    document.body.appendChild(iframe);

    const timeout = setTimeout(() => {
      document.body.removeChild(iframe);
      resolve({ output: '', error: 'Execution timeout (5s). Infinite loop suspected.' });
    }, 5000);

    const iframeWindow = iframe.contentWindow as any;

    // Build a message channel to receive logs & return values
    const logs: string[] = [];

    const html = `
      <script>
        // Override console.log to capture output
        const __logs = [];
        const _origLog = console.log;
        console.log = (...args) => __logs.push(args.map(a => JSON.stringify(a) ?? String(a)).join(' '));
        console.warn = (...args) => __logs.push('[warn] ' + args.join(' '));
        console.error = (...args) => __logs.push('[error] ' + args.join(' '));

        let __result;
        let __error = null;

        try {
          __result = (function() {
            ${code}
          })();
        } catch(e) {
          __error = e.message || String(e);
        }

        parent.postMessage({
          type: '__sandbox_result__',
          logs: __logs,
          result: __result !== undefined ? JSON.stringify(__result) : undefined,
          error: __error
        }, '*');
      <\/script>
    `;

    const listener = (e: MessageEvent) => {
      if (e.data?.type !== '__sandbox_result__') return;
      clearTimeout(timeout);
      window.removeEventListener('message', listener);
      document.body.removeChild(iframe);

      const parts: string[] = [];
      if (e.data.logs && e.data.logs.length > 0) {
        parts.push(...e.data.logs);
      }
      if (e.data.result !== undefined) {
        parts.push(`→ ${e.data.result}`);
      }

      resolve({
        output: parts.length > 0 ? parts.join('\n') : '(no output)',
        error: e.data.error || null
      });
    };

    window.addEventListener('message', listener);
    iframe.srcdoc = html;
  });
};

// ─── Detect what to extract & run from question content ──────────────────────
const extractRunnable = (raw: string): string => {
  // Unescape escaped newlines from seed (stored as \\n)
  const content = raw.replace(/\\n/g, '\n').replace(/\\t/g, '\t');

  // Try to extract just the code block before any question prose
  // Pattern: code followed by a question line ("What is...", "What does...")
  const questionSplit = content.split(/\n(?:What|Evaluate|Calculate|Find|Determine|Output)/i);
  if (questionSplit.length > 1) {
    return questionSplit[0].trim();
  }
  return content.trim();
};

// ─── Props ─────────────────────────────────────────────────────────────────────
interface TerminalPanelProps {
  content: string;
  contentType: string;
}

// ─── Component ────────────────────────────────────────────────────────────────
export const TerminalPanel: React.FC<TerminalPanelProps> = ({ content, contentType }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [output, setOutput] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [customCode, setCustomCode] = useState('');
  const outputRef = useRef<HTMLDivElement>(null);

  // Only show terminal button for code-type questions
  if (contentType !== 'code') return null;

  const runnableCode = extractRunnable(content);

  const runCode = async (codeToRun: string) => {
    setIsRunning(true);
    setOutput(null);
    setError(null);

    const result = await runCodeSandboxed(codeToRun);

    setOutput(result.output);
    setError(result.error);
    setIsRunning(false);

    // Scroll to output
    setTimeout(() => outputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 100);
  };

  return (
    <div className="mt-4 w-full">
      {/* Terminal Toggle Button */}
      <button
        onClick={() => { setIsOpen(o => !o); if (!isOpen) { setOutput(null); setError(null); } }}
        className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-bold uppercase tracking-widest border transition-all duration-200 ${
          isOpen
            ? 'bg-green-900/30 border-green-500/50 text-green-400'
            : 'bg-dark-800 border-dark-600 text-gray-400 hover:border-green-500/50 hover:text-green-400 hover:bg-green-900/10'
        }`}
      >
        <TerminalIcon size={15} />
        Terminal
        {isOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
      </button>

      {/* Terminal Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: 'easeInOut' }}
            className="overflow-hidden"
          >
            <div className="mt-3 bg-[#0d1117] border border-green-500/20 rounded-xl overflow-hidden shadow-[0_0_20px_rgba(34,197,94,0.05)]">
              {/* Terminal Header */}
              <div className="flex items-center justify-between px-4 py-2.5 bg-[#161b22] border-b border-green-500/10">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-red-500/70" />
                  <div className="w-3 h-3 rounded-full bg-yellow-500/70" />
                  <div className="w-3 h-3 rounded-full bg-green-500/70" />
                  <span className="ml-3 text-[11px] font-mono text-gray-500 uppercase tracking-widest">JS Sandbox — Isolated Execution</span>
                </div>
                <button onClick={() => setIsOpen(false)} className="text-gray-600 hover:text-gray-400 transition-colors">
                  <X size={14} />
                </button>
              </div>

              {/* Code Source */}
              <div className="p-4 border-b border-green-500/10">
                <div className="text-[10px] uppercase tracking-widest text-green-600 font-bold mb-2">Extracted Code</div>
                <pre className="font-mono text-sm text-green-300/90 leading-relaxed whitespace-pre-wrap bg-black/30 p-3 rounded border border-green-900/30">
                  {runnableCode}
                </pre>
              </div>

              {/* Custom Code Area */}
              <div className="p-4 border-b border-green-500/10">
                <div className="text-[10px] uppercase tracking-widest text-blue-500 font-bold mb-2">
                  Custom Execution (optional — modify code or call function here)
                </div>
                <textarea
                  rows={3}
                  className="w-full font-mono text-sm text-blue-300 bg-black/50 border border-blue-900/40 rounded p-3 focus:outline-none focus:border-blue-500/60 resize-none placeholder-gray-700 custom-scrollbar"
                  placeholder={`// Example: call function from above\nconsole.log(test(42, 42));`}
                  value={customCode}
                  onChange={e => setCustomCode(e.target.value)}
                  spellCheck={false}
                />
              </div>

              {/* Run Controls */}
              <div className="p-4 flex gap-3 flex-wrap">
                <Button
                  onClick={() => runCode(runnableCode)}
                  disabled={isRunning}
                  className="bg-green-900/30 border-green-500/50 text-green-400 hover:bg-green-900/50 text-sm gap-2"
                  variant="ghost"
                >
                  <Play size={14} /> {isRunning ? 'Running...' : 'Run Snippet'}
                </Button>
                {customCode.trim() && (
                  <Button
                    onClick={() => runCode(runnableCode + '\n' + customCode)}
                    disabled={isRunning}
                    className="bg-blue-900/30 border-blue-500/40 text-blue-400 hover:bg-blue-900/50 text-sm gap-2"
                    variant="ghost"
                  >
                    <Play size={14} /> {isRunning ? 'Running...' : 'Run Snippet + Custom'}
                  </Button>
                )}
                {(output !== null || error !== null) && (
                  <button
                    onClick={() => { setOutput(null); setError(null); }}
                    className="text-xs text-gray-600 hover:text-gray-400 ml-auto self-center"
                  >
                    Clear output
                  </button>
                )}
              </div>

              {/* Output Area */}
              <AnimatePresence>
                {(output !== null || error !== null) && (
                  <motion.div
                    ref={outputRef}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="border-t border-green-500/10 p-4"
                  >
                    <div className={`text-[10px] uppercase tracking-widest font-bold mb-2 flex items-center gap-1.5 ${error ? 'text-red-500' : 'text-green-500'}`}>
                      {error ? <AlertCircle size={12} /> : <CheckCircle2 size={12} />}
                      {error ? 'Runtime Error' : 'Output'}
                    </div>
                    {error && (
                      <pre className="font-mono text-sm text-red-400 bg-red-950/30 border border-red-900/40 p-3 rounded leading-relaxed whitespace-pre-wrap mb-2">
                        {error}
                      </pre>
                    )}
                    {output && (
                      <pre className="font-mono text-sm text-green-300 bg-black/50 border border-green-900/30 p-3 rounded leading-relaxed whitespace-pre-wrap">
                        {output}
                      </pre>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
