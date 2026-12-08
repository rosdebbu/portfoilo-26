import { useEffect, useState } from 'react';
import { ArrowUpRight, Bot, CheckCircle2, Code2, Cpu, Play, RotateCcw, Terminal } from 'lucide-react';
import type { ProjectItem } from '../data/portfolioData';
import { ProjectSimCanvas } from './ProjectSimCanvas';

interface AgenticBuildViewProps {
  projects: ProjectItem[];
  onSelectProject: (project: ProjectItem) => void;
}

const BUILD_STAGES = [
  { tag: 'PLAN', label: 'Analyzing architecture & dependencies' },
  { tag: 'CORE', label: 'Synthesizing solver & backend pipeline' },
  { tag: 'SIM', label: 'Compiling WebGL / visualization canvas' },
  { tag: 'TEST', label: 'Running verification & production bundle' },
  { tag: 'LIVE', label: 'Deployed & ready for inspection' },
];

export function AgenticBuildView({ projects, onSelectProject }: AgenticBuildViewProps) {
  const [activeId, setActiveId] = useState<string>(projects[0]?.id ?? 'openzess');
  const [step, setStep] = useState<number>(0);
  const [runKey, setRunKey] = useState<number>(0);

  const project = projects.find((p) => p.id === activeId) ?? projects[0];

  useEffect(() => {
    setStep(0);
    const timers: ReturnType<typeof setTimeout>[] = [];
    BUILD_STAGES.forEach((_, idx) => {
      timers.push(
        setTimeout(() => {
          setStep(idx + 1);
        }, 380 * (idx + 1))
      );
    });
    return () => timers.forEach(clearTimeout);
  }, [activeId, runKey, projects]);

  if (!project) return null;

  const isComplete = step >= BUILD_STAGES.length;

  return (
    <div className="space-y-5">
      {/* Project Target Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {projects.map((p) => {
            const active = p.id === project.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setActiveId(p.id)}
                className={`rounded-full px-3.5 py-1.5 font-mono text-[11px] transition-all ${
                  active
                    ? 'bg-[#455CE9] text-white shadow-md shadow-[#455CE9]/30'
                    : 'border border-white/10 bg-white/5 text-white/70 hover:bg-white/12 hover:text-white'
                }`}
              >
                {p.title}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setRunKey((k) => k + 1)}
          className="liquid-glass inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-mono text-[11px] text-white/85 transition-colors hover:bg-white/15"
        >
          {isComplete ? <RotateCcw className="h-3 w-3" /> : <Play className="h-3 w-3" />}
          <span>{isComplete ? 'Re-run Build' : 'Building…'}</span>
        </button>
      </div>

      {/* Split Agentic Orchestrator + Live Assembling Preview */}
      <div className="grid grid-cols-1 overflow-hidden rounded-3xl border border-white/12 bg-[#11131C] shadow-2xl lg:grid-cols-12">
        {/* Left: Agentic Build Stream */}
        <div className="flex flex-col justify-between border-b border-white/10 p-5 sm:p-7 lg:col-span-5 lg:border-r lg:border-b-0">
          <div>
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="inline-flex items-center gap-2 font-mono text-xs text-[#60A5FA]">
                <Bot className="h-4 w-4" />
                <span>agentic.build / {project.id}</span>
              </div>
              <span className="inline-flex items-center gap-1.5 font-mono text-[10px] text-emerald-400">
                <span className={`h-1.5 w-1.5 rounded-full bg-emerald-400 ${!isComplete ? 'animate-ping' : ''}`} />
                {isComplete ? 'COMPLETE' : `STEP ${step}/${BUILD_STAGES.length}`}
              </span>
            </div>

            <div className="mt-4 space-y-2.5 font-mono text-xs">
              {BUILD_STAGES.map((stage, idx) => {
                const done = step > idx;
                const running = step === idx;
                return (
                  <div
                    key={stage.tag}
                    className={`flex items-start gap-2.5 rounded-xl border px-3 py-2.5 transition-all duration-300 ${
                      done
                        ? 'border-emerald-500/25 bg-emerald-500/8 text-white'
                        : running
                          ? 'border-[#455CE9]/50 bg-[#455CE9]/12 text-white'
                          : 'border-white/5 bg-white/[0.02] text-white/30'
                    }`}
                  >
                    {done ? (
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    ) : running ? (
                      <Cpu className="mt-0.5 h-3.5 w-3.5 shrink-0 animate-spin text-[#60A5FA]" />
                    ) : (
                      <Terminal className="mt-0.5 h-3.5 w-3.5 shrink-0 opacity-40" />
                    )}
                    <div className="min-w-0">
                      <span className="mr-2 text-[10px] font-semibold text-[#60A5FA]">[{stage.tag}]</span>
                      <span className="text-[11px]">{stage.label}</span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Synthesized Stack Chips */}
            <div className="mt-5">
              <div className="mb-2 font-mono text-[10px] tracking-widest text-white/45 uppercase">
                Mounted Modules
              </div>
              <div className="flex flex-wrap gap-1.5">
                {project.stack.map((tech, idx) => (
                  <span
                    key={tech}
                    className={`rounded-full border px-2.5 py-0.5 font-mono text-[10.5px] transition-all duration-500 ${
                      step >= 2 || idx < step * 2
                        ? 'scale-100 border-white/15 bg-white/8 text-white/85 opacity-100'
                        : 'scale-90 border-white/5 bg-transparent text-white/20 opacity-40'
                    }`}
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-2.5 border-t border-white/10 pt-4">
            <button
              type="button"
              onClick={() => onSelectProject(project)}
              className="light-sweep inline-flex items-center gap-2 rounded-full bg-[#455CE9] px-5 py-2 text-xs font-medium text-white transition-colors hover:bg-[#334BD3]"
            >
              <span>Inspect Full Case Study</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
            <a
              href={project.githubUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-4 py-2 text-xs font-medium text-white/85 transition-colors hover:border-white hover:text-white"
            >
              <Code2 className="h-3.5 w-3.5" />
              <span>Source</span>
            </a>
          </div>
        </div>

        {/* Right: Progressive Self-Assembling UI Preview */}
        <div className="relative flex flex-col justify-between bg-[#090A0F] p-5 sm:p-7 lg:col-span-7">
          <div className="mb-3 flex items-center justify-between font-mono text-[11px] text-white/55">
            <span>preview://{project.id}.build</span>
            <span>{Math.min(100, step * 20)}% assembled</span>
          </div>

          <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-white/12 bg-[#0D0F16]">
            {/* Wireframe skeleton grid before step 3 */}
            <div
              className={`absolute inset-0 z-10 grid grid-cols-3 gap-3 p-4 transition-opacity duration-700 ${
                step >= 3 ? 'pointer-events-none opacity-0' : 'opacity-100'
              }`}
            >
              <div className="col-span-2 rounded-xl border border-dashed border-white/15 bg-white/[0.03] animate-pulse" />
              <div className="rounded-xl border border-dashed border-white/15 bg-white/[0.03] animate-pulse" />
              <div className="col-span-3 h-12 rounded-xl border border-dashed border-white/15 bg-white/[0.03] animate-pulse" />
            </div>

            {/* Live Simulation Canvas materializes at step >= 3 */}
            <div
              className={`h-full w-full transition-all duration-700 ${
                step >= 3 ? 'scale-100 opacity-100' : 'scale-95 opacity-15'
              }`}
            >
              <ProjectSimCanvas
                visualType={project.visualType}
                accentFrom={project.accentFrom}
                accentTo={project.accentTo}
                bgTone={project.bgTone}
              />
            </div>

            {/* Floating Telemetry Chips materialize at step >= 4 */}
            <div
              className={`liquid-glass absolute right-3 bottom-3 left-3 flex flex-wrap items-center justify-between gap-3 rounded-xl px-4 py-2.5 transition-all duration-500 ${
                step >= 4 ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'
              }`}
            >
              <div>
                <div className="font-display text-sm font-semibold text-white">{project.title}</div>
                <div className="text-[11px] text-white/65">{project.tagline}</div>
              </div>
              <div className="flex items-center gap-4">
                {project.metrics.map((m) => (
                  <div key={m.label} className="text-right">
                    <div className="font-mono text-[9px] text-white/50 uppercase">{m.label}</div>
                    <div className="font-mono text-xs font-semibold text-[#60A5FA]">{m.value}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
