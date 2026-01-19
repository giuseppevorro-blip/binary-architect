
import React, { useState, useMemo, useEffect } from 'react';
import * as Icons from 'lucide-react';
import BinaryCell from './components/BinaryCell';
import { calculateBinarySubtraction, decimalToBinary, binaryToDecimal, findFirstOneIndexFromRight } from './logic/binaryLogic';
import { getAIExplanation } from './services/geminiService';

const App: React.FC = () => {
  const [bits, setBits] = useState<number>(8);
  const [inputA, setInputA] = useState<string>("00001010");
  const [inputB, setInputB] = useState<string>("00000100");
  const [decA, setDecA] = useState<string>("10");
  const [decB, setDecB] = useState<string>("4");
  const [explanation, setExplanation] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [currentStep, setCurrentStep] = useState<number>(0);
  const [sumBitIndex, setSumBitIndex] = useState<number>(-1); // -1 significa "non iniziata" o "finita"

  const minRange = Math.pow(2, bits - 1) * -1;
  const maxRange = Math.pow(2, bits - 1) - 1;

  useEffect(() => {
    setInputA(decimalToBinary(parseInt(decA) || 0, bits));
    setInputB(decimalToBinary(parseInt(decB) || 0, bits));
    setCurrentStep(0);
    setSumBitIndex(bits - 1);
  }, [bits]);

  useEffect(() => {
    if (currentStep === 3) {
      setSumBitIndex(bits - 1);
    }
  }, [currentStep]);

  const handleDecChange = (val: string, setterDec: (v: string) => void, setterBin: (v: string) => void) => {
    setterDec(val);
    const num = parseInt(val);
    if (!isNaN(num)) setterBin(decimalToBinary(num, bits));
    setCurrentStep(0);
  };

  const handleBinChange = (val: string, setterBin: (v: string) => void, setterDec: (v: string) => void) => {
    const cleaned = val.replace(/[^01]/g, '').slice(0, bits);
    setterBin(cleaned);
    if (cleaned.length === bits) setterDec(binaryToDecimal(cleaned, bits).toString());
    setCurrentStep(0);
  };

  const calc = useMemo(() => calculateBinarySubtraction(inputA, inputB, bits), [inputA, inputB, bits]);
  const carries = calc.carries.slice(0, -1).split('');
  const carryOut = calc.carries.slice(-1);
  const firstOneIdx = findFirstOneIndexFromRight(inputB);

  const steps = [
    { title: "Input", icon: <Icons.Settings size={18}/>, desc: "Configurazione dei dati di ingresso." },
    { title: "Trova '1'", icon: <Icons.Search size={18}/>, desc: "Identificazione del primo '1' da destra." },
    { title: "Inversione", icon: <Icons.FlipHorizontal size={18}/>, desc: "Inversione dei bit a sinistra del primo '1'." },
    { title: "Somma", icon: <Icons.PlusCircle size={18}/>, desc: "Esecuzione della somma bit a bit (ALU)." },
    { title: "Risultato", icon: <Icons.CheckCircle size={18}/>, desc: "Verifica finale e controllo overflow." }
  ];

  const askAI = async () => {
    setLoading(true);
    try {
      const text = await getAIExplanation(calc);
      setExplanation(text || "Analisi non disponibile.");
    } catch (e) {
      setExplanation("Errore di connessione.");
    } finally {
      setLoading(false);
    }
  };

  const isOutOfRangeA = parseInt(decA) < minRange || parseInt(decA) > maxRange;
  const isOutOfRangeB = parseInt(decB) < minRange || parseInt(decB) > maxRange;

  const nextSumStep = () => {
    if (sumBitIndex > 0) {
      setSumBitIndex(prev => prev - 1);
    } else {
      setCurrentStep(4);
    }
  };

  const prevSumStep = () => {
    if (sumBitIndex < bits - 1) {
      setSumBitIndex(prev => prev + 1);
    } else {
      setCurrentStep(2);
    }
  };

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200">
      <div className="max-w-7xl mx-auto p-4 md:p-10">
        <header className="flex flex-col md:flex-row justify-between items-center mb-10 gap-6">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-indigo-600 rounded-xl shadow-xl shadow-indigo-500/20">
              <Icons.Binary size={32} className="text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-black text-white uppercase italic tracking-tighter">Binary<span className="text-indigo-500">Master</span></h1>
              <p className="text-slate-500 text-[10px] font-bold uppercase tracking-widest">Procedura Didattica ALU</p>
            </div>
          </div>

          <div className="flex bg-slate-900 border border-slate-800 p-2 rounded-2xl items-center gap-4">
            <div className="px-4 border-r border-slate-800 flex flex-col items-center">
              <span className="text-[9px] font-bold text-slate-500 uppercase">Parola</span>
              <select value={bits} onChange={(e) => setBits(Number(e.target.value))} className="bg-transparent text-indigo-400 font-bold outline-none cursor-pointer">
                {[4, 8, 12, 16].map(n => <option key={n} value={n} className="bg-slate-900 text-white">{n} Bit</option>)}
              </select>
            </div>
            <button onClick={() => { setCurrentStep(0); setSumBitIndex(bits - 1); setExplanation(null); }} className="p-2 text-slate-500 hover:text-white transition-colors">
              <Icons.RefreshCw size={18} />
            </button>
          </div>
        </header>

        {/* Stepper Navigation */}
        <div className="flex justify-between mb-12 max-w-4xl mx-auto relative px-4">
          <div className="absolute top-1/2 left-0 w-full h-0.5 bg-slate-800 -translate-y-1/2 z-0" />
          <div className="absolute top-1/2 left-0 h-0.5 bg-indigo-500 -translate-y-1/2 z-0 transition-all duration-500" style={{ width: `${(currentStep / (steps.length - 1)) * 100}%` }} />
          {steps.map((step, idx) => (
            <button 
              key={idx}
              onClick={() => { setCurrentStep(idx); if (idx === 3) setSumBitIndex(bits - 1); }}
              className={`relative z-10 w-10 h-10 rounded-xl flex items-center justify-center border-2 transition-all ${
                idx <= currentStep ? 'bg-indigo-600 border-indigo-400 text-white' : 'bg-slate-950 border-slate-800 text-slate-700'
              } ${idx === currentStep ? 'ring-4 ring-indigo-500/20 scale-110' : ''}`}
            >
              {step.icon}
            </button>
          ))}
        </div>

        <main className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Istruzioni */}
          <div className="lg:col-span-4 bg-slate-900/50 border border-slate-800 p-8 rounded-[2rem] shadow-xl">
            <h2 className="text-lg font-black text-white uppercase italic mb-4 flex items-center gap-2">
              <span className="text-indigo-500 text-2xl">#</span> {steps[currentStep].title}
            </h2>
            <div className="bg-slate-950/50 p-5 rounded-2xl border border-slate-800 text-sm leading-relaxed text-slate-400 mb-8 italic">
              {currentStep === 0 && "Definisci i numeri. Vedremo come la CPU trasforma la sottrazione in somma."}
              {currentStep === 1 && "Cerchiamo il punto di svolta: il primo '1' da destra rimane uguale insieme agli zeri successivi."}
              {currentStep === 2 && "Invertiamo i restanti bit a sinistra. Ora abbiamo il valore negativo di B pronto per la somma."}
              {currentStep === 3 && `Somma bit a bit: colonna ${bits - sumBitIndex} di ${bits}. Calcoliamo A + Comp2(B) + Riporto.`}
              {currentStep === 4 && "L'operazione è conclusa. Analizziamo se il risultato finale è corretto o se i bit non sono stati sufficienti (Overflow)."}
            </div>
            <div className="flex gap-4">
              <button 
                onClick={currentStep === 3 ? prevSumStep : () => setCurrentStep(Math.max(0, currentStep - 1))} 
                className="flex-1 py-4 bg-slate-800 rounded-2xl font-bold hover:bg-slate-700 transition-all"
              >
                Indietro
              </button>
              <button 
                onClick={currentStep === 3 ? nextSumStep : () => setCurrentStep(Math.min(steps.length - 1, currentStep + 1))} 
                className="flex-1 py-4 bg-indigo-600 rounded-2xl font-bold hover:bg-indigo-500 text-white shadow-lg shadow-indigo-500/20 transition-all"
              >
                {currentStep === 3 ? "Prossimo Bit" : "Avanti"}
              </button>
            </div>
          </div>

          {/* Area Calcolo */}
          <div className="lg:col-span-8 bg-slate-900/50 border border-slate-800 p-8 rounded-[2.5rem] shadow-2xl relative overflow-hidden flex flex-col items-center justify-center min-h-[500px]">
            <div className="absolute top-0 right-0 p-8 opacity-5">
              <Icons.Cpu size={120} />
            </div>

            <div className="w-full relative z-10 flex flex-col items-center">
              {currentStep === 0 && (
                <div className="space-y-10 w-full max-w-xl animate-in fade-in duration-500">
                   <div className="space-y-4">
                      <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block ml-2">Minuendo (A)</label>
                      <div className="flex gap-3">
                        <input type="number" value={decA} onChange={(e) => handleDecChange(e.target.value, setDecA, setInputA)} className={`w-28 bg-slate-950 border ${isOutOfRangeA ? 'border-red-500' : 'border-slate-800'} rounded-2xl p-4 text-center text-xl font-black text-indigo-400 outline-none`} />
                        <div className="flex-1 flex gap-1 justify-center bg-slate-950/50 p-4 rounded-2xl border border-slate-800">
                          {inputA.split('').map((b, i) => <BinaryCell key={i} bit={b} isSign={i === 0} label={i === 0 ? "SGN" : ""} />)}
                        </div>
                      </div>
                   </div>
                   <div className="space-y-4">
                      <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block ml-2">Sottraendo (B)</label>
                      <div className="flex gap-3">
                        <input type="number" value={decB} onChange={(e) => handleDecChange(e.target.value, setDecB, setInputB)} className={`w-28 bg-slate-950 border ${isOutOfRangeB ? 'border-red-500' : 'border-slate-800'} rounded-2xl p-4 text-center text-xl font-black text-blue-400 outline-none`} />
                        <div className="flex-1 flex gap-1 justify-center bg-slate-950/50 p-4 rounded-2xl border border-slate-800">
                          {inputB.split('').map((b, i) => <BinaryCell key={i} bit={b} isSign={i === 0} label={i === 0 ? "SGN" : ""} />)}
                        </div>
                      </div>
                   </div>
                </div>
              )}

              {currentStep === 1 && (
                <div className="flex flex-col items-center gap-8 animate-in slide-in-from-right-10 duration-500">
                  <div className="flex flex-col items-center gap-4">
                    <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Identificazione Coda Immutata</span>
                    <div className="flex gap-1.5 p-6 bg-slate-950/50 rounded-3xl border border-slate-800">
                      {inputB.split('').map((b, i) => (
                        <BinaryCell key={i} bit={b} variant={i >= firstOneIdx && firstOneIdx !== -1 ? 'accent' : 'default'} label={i === firstOneIdx ? "1° UNO" : ""} />
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {currentStep === 2 && (
                <div className="flex flex-col items-center gap-8 animate-in slide-in-from-right-10 duration-500">
                  <div className="flex flex-col items-center gap-4">
                    <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Inversione Testa (Bit a Sinistra)</span>
                    <div className="flex gap-1.5 p-6 bg-indigo-500/5 rounded-3xl border border-indigo-500/20 shadow-xl">
                      {calc.twosComplementB.split('').map((b, i) => (
                        <BinaryCell key={i} bit={b} variant={i < firstOneIdx ? 'highlight' : i === firstOneIdx ? 'accent' : 'default'} label={i < firstOneIdx ? "INV" : i === firstOneIdx ? "1° 1" : "IMM"} />
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {currentStep === 3 && (
                <div className="w-full overflow-x-auto py-6 animate-in fade-in duration-700 flex flex-col items-center">
                  <div className="inline-grid gap-y-4" style={{ gridTemplateColumns: `120px 60px repeat(${bits}, 44px)` }}>
                    {/* Riporti */}
                    <div className="text-right pr-6 text-[9px] font-black text-slate-600 uppercase self-center">Riporti</div>
                    <div />
                    {carries.map((c, i) => (
                      <div key={i} className="flex justify-center h-6">
                        {i >= sumBitIndex && c === '1' && <span className="text-amber-400 font-black animate-bounce">1</span>}
                      </div>
                    ))}

                    {/* Operando A */}
                    <div className="text-right pr-6 self-center">
                      <span className="text-[10px] font-black text-white block uppercase">Valore A</span>
                    </div>
                    <div />
                    {calc.numA.split('').map((b, i) => (
                      <div key={i} className="flex justify-center">
                        <BinaryCell bit={b} variant={i === sumBitIndex ? 'active' : i > sumBitIndex ? 'default' : 'default'} />
                      </div>
                    ))}

                    {/* Operando -B */}
                    <div className="text-right pr-6 self-center">
                      <span className="text-[10px] font-black text-indigo-400 block uppercase">-B (Comp.2)</span>
                    </div>
                    <div className="flex justify-center text-slate-600 text-2xl self-center">+</div>
                    {calc.twosComplementB.split('').map((b, i) => (
                      <div key={i} className="flex justify-center">
                        <BinaryCell bit={b} variant={i === sumBitIndex ? 'active' : i > sumBitIndex ? 'highlight' : 'default'} />
                      </div>
                    ))}

                    <div className="col-start-2 h-0.5 bg-slate-800 rounded-full my-4 relative" style={{ gridColumnEnd: `span ${bits + 1}` }}>
                      <div className="absolute right-0 -top-4 text-[8px] font-black text-slate-700 uppercase">ALU Sommatore</div>
                    </div>

                    {/* Risultato parziale */}
                    <div className="text-right pr-6 self-center">
                      <span className="text-[10px] font-black text-emerald-400 block uppercase tracking-tighter">Somma</span>
                    </div>
                    <div />
                    {calc.sumResult.split('').map((b, i) => (
                      <div key={i} className="flex justify-center">
                        {i >= sumBitIndex && <BinaryCell bit={b} variant={i === sumBitIndex ? 'accent' : 'default'} />}
                        {i < sumBitIndex && <div className="w-10 h-12" />}
                      </div>
                    ))}
                  </div>

                  <div className="mt-10 flex flex-col items-center gap-2">
                    <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Dettaglio Somma Bit</p>
                    <div className="flex gap-4 items-center bg-slate-950 p-4 rounded-2xl border border-slate-800 text-sm">
                       <span className="text-white font-mono">A:{calc.numA[sumBitIndex]}</span>
                       <span className="text-slate-600">+</span>
                       <span className="text-indigo-400 font-mono">B:{calc.twosComplementB[sumBitIndex]}</span>
                       <span className="text-slate-600">+</span>
                       <span className="text-amber-400 font-mono">Rip:{carries[sumBitIndex]}</span>
                       <span className="text-slate-600">=</span>
                       <span className="text-emerald-400 font-black font-mono">Ris:{calc.sumResult[sumBitIndex]}</span>
                    </div>
                  </div>
                </div>
              )}

              {currentStep === 4 && (
                <div className="w-full overflow-x-auto py-6 animate-in fade-in duration-700 flex flex-col items-center">
                  <div className="inline-grid gap-y-4" style={{ gridTemplateColumns: `120px 60px repeat(${bits}, 44px)` }}>
                    <div className="text-right pr-6 text-[9px] font-black text-slate-600 uppercase self-center">Riporti</div>
                    <div />
                    {carries.map((c, i) => <div key={i} className="flex justify-center h-6">{c === '1' && <span className="text-amber-400 font-black">1</span>}</div>)}

                    <div className="text-right pr-6 self-center"><span className="text-[10px] font-black text-white block uppercase tracking-tighter">Valore A</span></div>
                    <div />
                    {calc.numA.split('').map((b, i) => <div key={i} className="flex justify-center"><BinaryCell bit={b} /></div>)}

                    <div className="text-right pr-6 self-center"><span className="text-[10px] font-black text-indigo-400 block uppercase tracking-tighter">-B (Comp.2)</span></div>
                    <div className="flex justify-center text-slate-600 text-2xl self-center">+</div>
                    {calc.twosComplementB.split('').map((b, i) => <div key={i} className="flex justify-center"><BinaryCell bit={b} variant="highlight" /></div>)}

                    <div className="col-start-2 h-0.5 bg-slate-800 rounded-full my-4" style={{ gridColumnEnd: `span ${bits + 1}` }} />

                    <div className="text-right pr-6 self-center"><span className="text-[10px] font-black text-emerald-400 block uppercase tracking-tighter">Risultato</span></div>
                    <div className="flex flex-col items-center">
                      <span className="text-[7px] text-slate-600 font-black uppercase mb-1">C-Out</span>
                      <div className={`w-9 h-11 border-2 border-dashed flex items-center justify-center rounded-lg font-black text-sm ${carryOut === '1' ? 'border-amber-500 text-amber-500' : 'border-slate-800 text-slate-800'}`}>{carryOut}</div>
                    </div>
                    {calc.sumResult.split('').map((b, i) => (
                      <div key={i} className="flex justify-center">
                        <BinaryCell bit={b} variant={calc.overflow && i === 0 ? 'error' : !calc.overflow ? 'accent' : 'default'} isSign={i === 0} label={i === 0 ? "SGN" : ""} />
                      </div>
                    ))}
                  </div>

                  <div className="mt-12 w-full max-w-2xl grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="bg-slate-950/50 p-6 rounded-3xl border border-slate-800 text-center">
                      <p className="text-[9px] font-black text-slate-600 uppercase mb-2">Atteso</p>
                      <p className="text-3xl font-black text-white italic">{(parseInt(decA) - parseInt(decB)).toLocaleString()}</p>
                    </div>
                    <div className="bg-slate-950/50 p-6 rounded-3xl border border-slate-800 text-center">
                      <p className="text-[9px] font-black text-slate-600 uppercase mb-2">Ottenuto</p>
                      <p className={`text-3xl font-black italic ${calc.overflow ? 'text-red-500' : 'text-emerald-400'}`}>{binaryToDecimal(calc.sumResult, bits)}</p>
                    </div>
                    <div className={`p-6 rounded-3xl border flex flex-col items-center justify-center gap-2 ${calc.overflow ? 'bg-red-500/10 border-red-500/30 text-red-400' : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'}`}>
                      {calc.overflow ? <Icons.AlertTriangle size={24} /> : <Icons.ShieldCheck size={24} />}
                      <span className="text-[9px] font-black uppercase tracking-widest">{calc.overflow ? "Overflow!" : "Successo"}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </main>

        {currentStep === 4 && (
          <div className="mt-10 flex flex-col items-center">
            {explanation ? (
              <div className="bg-slate-900 border border-indigo-500/20 p-8 rounded-[2rem] shadow-2xl animate-in slide-in-from-bottom-5 w-full">
                 <div className="flex items-center gap-3 mb-6">
                   <Icons.Sparkles className="text-indigo-400" />
                   <h3 className="text-xl font-black text-white uppercase italic">Analisi Didattica AI</h3>
                 </div>
                 <div className="prose prose-invert max-w-none text-slate-400 text-sm italic leading-relaxed border-l-2 border-indigo-500/30 pl-6">
                   {explanation}
                 </div>
              </div>
            ) : (
              <button onClick={askAI} disabled={loading} className="bg-indigo-600 hover:bg-indigo-500 text-white px-8 py-4 rounded-2xl font-black uppercase italic tracking-tighter flex items-center gap-3 shadow-lg shadow-indigo-500/20 transition-all active:scale-95 disabled:opacity-50">
                <Icons.BrainCircuit size={24} className={loading ? 'animate-pulse' : ''} />
                {loading ? "Generazione analisi..." : "Chiedi spiegazione a Gemini"}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default App;
