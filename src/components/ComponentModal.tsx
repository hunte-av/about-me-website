import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  PORTFOLIO_BY_LANG,
  type ComponentId,
  type Language,
} from '../data/portfolioData';
import { soundEngine } from '../utils/soundEngine';

interface AnonMessage {
  id: string;
  alias: string;
  text: string;
  createdAt: string;
}

interface ComponentModalProps {
  active: ComponentId | null;
  onClose: () => void;
  onSelectComponent: (id: ComponentId) => void;
  lang: Language;
  onToggleLang: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  fanRpmMode: 'idle' | 'boost' | 'turbo';
  onChangeFanRpmMode: (mode: 'idle' | 'boost' | 'turbo') => void;
  boardWidth: number;
  boardHeight: number;
  isWinter?: boolean;
}

const getSectionTitle = (id: ComponentId, lang: Language, isWinter = true): string => {
  const isTr = lang === 'tr';
  const map: Record<ComponentId, string> = {
    cpu: isTr ? 'Hakkımda' : 'About',
    'ram-1': isTr ? 'Birikimim' : 'What I Know',
    'ram-2': isTr ? 'Hobilerim' : 'Hobbies',
    ssd: isTr ? 'Projelerim' : 'Projects',
    bios: isTr ? 'Deneyim' : 'Experience',
    cmos: isTr ? 'Sertifikalar' : 'Certificates',
    battery: isTr ? 'Durum' : 'Status',
    fan: isTr ? 'Şu An' : 'Now',
    'io-email': 'E-Posta',
    'io-github': 'GitHub',
    'io-linkedin': 'LinkedIn',
    'io-resume': 'Instagram',
    'io-instagram': 'Instagram',
    'io-anon': isWinter
      ? isTr ? 'Yeni Yıl Notu' : "New Year's Note"
      : isTr ? 'Anonim Not' : 'Anonymous Note',
  };
  return map[id];
};

const SectionHeading: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <h3 className="text-[11.5px] font-semibold uppercase tracking-[0.16em] text-[#c8a85b] mb-2">
    {children}
  </h3>
);

const ArrowList: React.FC<{ items: readonly string[] }> = ({ items }) => (
  <ul className="space-y-1.5 text-[15.5px] text-[#dcdfdc]">
    {items.map((item, i) => (
      <li key={i} className="flex items-baseline gap-2">
        <span className="text-[#c8a85b] font-semibold select-none">&gt;</span>
        <span>{item}</span>
      </li>
    ))}
  </ul>
);

export const ComponentModal: React.FC<ComponentModalProps> = ({
  active,
  onClose,
  onSelectComponent,
  lang,
  boardWidth,
  boardHeight,
  isWinter = true,
}) => {
  const [copied, setCopied] = useState(false);
  const [anonAlias, setAnonAlias] = useState('');
  const [anonText, setAnonText] = useState('');
  const [anonSavedToast, setAnonSavedToast] = useState(false);
  const [anonMessages, setAnonMessages] = useState<AnonMessage[]>(() => {
    try {
      const raw = window.localStorage.getItem('pcb_portfolio_anon_msgs');
      if (raw) return JSON.parse(raw) as AnonMessage[];
    } catch {
      // ignore storage errors
    }
    return [];
  });
  const data = PORTFOLIO_BY_LANG[lang];
  const isSpecialIo = active === 'io-anon';
  const isIo = Boolean(active && active.startsWith('io-') && !isSpecialIo);
  const activeChannel = isIo ? data.contacts.find((c) => c.id === active) ?? null : null;
  const title = active ? getSectionTitle(active, lang, isWinter) : null;
  const isTr = lang === 'tr';

  const handleCopy = (val: string) => {
    navigator.clipboard?.writeText(val).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleAnonSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = anonText.trim();
    if (!cleaned) return;
    const entry: AnonMessage = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      alias: anonAlias.trim() || (isTr ? 'Anonim' : 'Anonymous'),
      text: cleaned.slice(0, 400),
      createdAt: new Date().toLocaleDateString(isTr ? 'tr-TR' : 'en-US', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      }),
    };
    const next = [entry, ...anonMessages].slice(0, 20);
    setAnonMessages(next);
    try {
      window.localStorage.setItem('pcb_portfolio_anon_msgs', JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
    soundEngine.playDipSwitch();
    setAnonText('');
    setAnonAlias('');
    setAnonSavedToast(true);
    window.setTimeout(() => setAnonSavedToast(false), 2400);
  };

  const handleDeleteAnon = (id: string) => {
    const next = anonMessages.filter((m) => m.id !== id);
    setAnonMessages(next);
    try {
      window.localStorage.setItem('pcb_portfolio_anon_msgs', JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const [viewport, setViewport] = useState<{ w: number; h: number }>(() => ({
    w: typeof window !== 'undefined' ? (window.visualViewport?.width ?? window.innerWidth) : 1280,
    h: typeof window !== 'undefined' ? (window.visualViewport?.height ?? window.innerHeight) : 800,
  }));

  useEffect(() => {
    const onResize = () => {
      setViewport({
        w: window.visualViewport?.width ?? window.innerWidth,
        h: window.visualViewport?.height ?? window.innerHeight,
      });
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    window.visualViewport?.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
      window.visualViewport?.removeEventListener('resize', onResize);
    };
  }, []);

  const isCompact = viewport.w < 768 || viewport.h < 520;
  const sheetMaxHeight = isCompact
    ? Math.max(260, Math.floor(viewport.h - 28))
    : Math.max(320, Math.floor(boardHeight - 24));
  const sheetWidth = isCompact
    ? Math.min(viewport.w - 20, 520)
    : isIo
      ? Math.min(400, Math.max(290, Math.floor(boardWidth * 0.34)))
      : Math.min(548, Math.max(320, Math.floor(boardWidth * 0.475)));

  return (
    <AnimatePresence>
      {active && title && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none"
          role="dialog"
          aria-modal="true"
          aria-label={title}
        >
          {/* Click-outside dismissal layer (dimmed slightly on mobile so ejected parts never clash!) */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28 }}
            onClick={onClose}
            className={`fixed inset-0 pointer-events-auto ${isCompact ? 'bg-[#060908]/75 backdrop-blur-[2px]' : 'bg-transparent'}`}
          />

          {/* Exact Motherboard-Sized Bounds on Desktop / Centered Full-Width Bottom Sheet on Mobile */}
          <div
            className={
              isCompact
                ? 'relative z-10 w-full h-full flex items-end sm:items-center justify-center p-2.5 pointer-events-none'
                : 'relative z-10 flex items-center justify-end pr-3 sm:pr-4 pointer-events-none'
            }
            style={
              isCompact
                ? { paddingBottom: 'max(10px, env(safe-area-inset-bottom))' }
                : {
                    width: boardWidth,
                    height: boardHeight,
                  }
            }
          >
            <motion.div
              key={`${active}-${lang}`}
              initial={isCompact ? { opacity: 0, y: 24, scale: 0.98 } : { opacity: 0, x: 30, scale: 0.97 }}
              animate={{
                opacity: 1,
                x: 0,
                y: 0,
                scale: 1,
                transition: {
                  delay:
                    active === 'cpu' || active === 'ram-1' || active === 'ram-2' || active === 'ssd'
                      ? 0.7
                      : 0.35,
                  type: 'spring',
                  stiffness: 175,
                  damping: 25,
                  mass: 0.95,
                },
              }}
              exit={
                isCompact
                  ? { opacity: 0, y: 18, scale: 0.98, transition: { duration: 0.18, ease: 'easeInOut' } }
                  : { opacity: 0, x: 20, scale: 0.98, transition: { duration: 0.18, ease: 'easeInOut' } }
              }
              className="font-harvard relative flex flex-col overflow-hidden pointer-events-auto rounded-[6px] bg-[#121614] text-[#eceeeb] border border-[#36423c]"
              style={{
                width: sheetWidth,
                maxHeight: sheetMaxHeight,
                fontFamily: "'EB Garamond', Georgia, 'Times New Roman', serif",
                boxShadow:
                  '0 26px 64px rgba(0, 0, 0, 0.82), inset 0 1px 0 rgba(224, 242, 254, 0.16)',
              }}
            >
              {/* Delicate Frosted Winter Snow-Cap Top Ridge (Winter theme only) */}
              {isWinter && (
                <svg
                  viewBox="0 0 400 12"
                  preserveAspectRatio="none"
                  className="w-full h-[10px] shrink-0 block pointer-events-none"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient id="modalSnowCap" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#f4faff" stopOpacity="0.92" />
                      <stop offset="100%" stopColor="#c5dced" stopOpacity="0.2" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M 0 0 L 400 0 L 400 5 Q 372 11, 342 5 Q 312 1, 282 7 Q 250 12, 214 5 Q 178 1, 146 8 Q 112 12, 78 5 Q 40 1, 0 6 Z"
                    fill="url(#modalSnowCap)"
                  />
                </svg>
              )}

              {/* Refined Single-Title Header */}
              <div className="px-4 sm:px-7 pt-3.5 pb-3 flex items-center justify-between gap-3 shrink-0">
                <h2 className="text-[20px] sm:text-[24px] font-semibold leading-tight tracking-[0.02em] text-[#f4f5f2] flex items-center gap-2">
                  {isWinter && (
                    <span className="text-[18px] text-[#dbeafe] drop-shadow-[0_0_6px_rgba(227,193,111,0.55)] select-none" aria-hidden="true">
                      ❄
                    </span>
                  )}
                  <span>{title}</span>
                </h2>

                <button
                  type="button"
                  onClick={onClose}
                  title={isTr ? 'Sokete geri tak (ESC)' : 'Reseat component (ESC)'}
                  className="shrink-0 min-w-[38px] min-h-[38px] px-3 py-1 text-[13.5px] text-[#b4bdb7] border border-[#323b36] hover:border-[#c8a85b] hover:text-[#f4f5f2] transition-colors cursor-pointer rounded-[2px] flex items-center justify-center"
                >
                  {isTr ? 'Kapat ×' : 'Close ×'}
                </button>
              </div>

              {/* Smooth Mouse-Wheel & Touch Scrollable Body */}
              <div
                className="px-4 sm:px-7 pb-6 pt-2 overflow-y-auto flex-1 min-h-0 no-scrollbar touch-scroll space-y-5 text-[15.5px] sm:text-[16px] font-medium leading-[1.48] text-[#e2e5e2]"
                onWheel={(e) => e.stopPropagation()}
              >
                {/* 1. CPU: ABOUT ME */}
                {active === 'cpu' && (
                  <>
                    <div>
                      <SectionHeading>{isTr ? 'Kısaca Ben' : 'About Me'}</SectionHeading>
                      <p className="text-[16px] text-[#e3e6e3]">{data.profile.bio}</p>
                    </div>

                    <div>
                      <SectionHeading>{isTr ? 'Okul' : 'Education'}</SectionHeading>
                      <div className="space-y-2.5">
                        {data.profile.education.map((edu) => (
                          <div key={edu.institution}>
                            <div className="flex items-baseline justify-between gap-3">
                              <span className="font-semibold text-[16px] text-[#f4f5f2]">
                                {edu.institution}
                              </span>
                              <span className="text-[13.5px] text-[#c8a85b] shrink-0">
                                {edu.period}
                              </span>
                            </div>
                            {edu.degree && (
                              <div className="text-[14.5px] text-[#9da6a0]">
                                {edu.degree}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <SectionHeading>{isTr ? 'Neye Kafa Yoruyorum?' : 'What I Focus On'}</SectionHeading>
                      <ArrowList items={data.profile.focusAreas} />
                    </div>

                    <div>
                      <SectionHeading>{isTr ? 'Diller' : 'Languages'}</SectionHeading>
                      <ArrowList
                        items={data.profile.languages.split('·').map((l) => l.trim())}
                      />
                    </div>
                  </>
                )}

                {/* 2. RAM A1 & B1: SKILLS */}
                {(active === 'ram-1' || active === 'ram-2') && (
                  <>
                    <div className="flex gap-6 text-[15px]">
                      {(['ram-1', 'ram-2'] as const).map((bankKey) => {
                        const isCurr = active === bankKey;
                        return (
                          <button
                            key={bankKey}
                            type="button"
                            onClick={() => onSelectComponent(bankKey)}
                            className={`pb-1 border-b-[1.5px] transition-colors cursor-pointer ${
                              isCurr
                                ? 'border-[#c8a85b] text-[#f4f5f2] font-semibold'
                                : 'border-transparent text-[#858f89] hover:text-[#dcdfdc]'
                            }`}
                          >
                            {data.ramBanks[bankKey].bank}
                          </button>
                        );
                      })}
                    </div>

                    <div className="space-y-5">
                      {data.ramBanks[active].sections.map((sec, sIdx) => (
                        <div key={sIdx}>
                          {sec.heading && <SectionHeading>{sec.heading}</SectionHeading>}
                          <div className="space-y-3.5">
                            {sec.categories.map((cat, cIdx) => (
                              <div key={`${cat.label}-${cIdx}`}>
                                {cat.label && (
                                  <div className="font-semibold text-[16px] text-[#f4f5f2]">
                                    {cat.label}
                                  </div>
                                )}
                                {cat.items && (
                                  <div className="text-[15.5px] text-[#d6dcd8] mt-0.5 flex items-baseline gap-2">
                                    <span className="text-[#c8a85b] font-semibold select-none">&gt;</span>
                                    <span>{cat.items}</span>
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}

                {/* 3. SSD: ALL PROJECTS (Pure logic only) */}
                {active === 'ssd' && (
                  <div className="space-y-5">
                    {data.projects.map((project) => (
                      <article key={project.id}>
                        <div className="flex items-baseline justify-between gap-3">
                          <h4 className="font-semibold text-[17px] text-[#f4f5f2]">
                            {project.name}
                          </h4>
                          <a
                            href={project.repoUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[14px] text-[#c8a85b] underline decoration-[#6f623d] underline-offset-4 hover:text-[#e7cb7f] shrink-0"
                          >
                            GitHub ↗
                          </a>
                        </div>
                        <p className="text-[15.5px] text-[#cfd5d1] mt-1 leading-[1.45]">
                          {project.logic}
                        </p>
                      </article>
                    ))}
                  </div>
                )}

                {/* 4. BIOS: EXPERIENCE + CHRONOLOGICAL EVENTS */}
                {active === 'bios' && (
                  <>
                    <div className="space-y-5">
                      {data.experience.map((exp) => (
                        <article key={exp.address}>
                          <div className="flex items-baseline justify-between gap-3">
                            <h4 className="font-semibold text-[17px] text-[#f4f5f2]">
                              {exp.company}
                            </h4>
                            <span className="text-[13.5px] text-[#c8a85b] shrink-0">
                              {exp.period}
                            </span>
                          </div>
                          <div className="text-[15px] text-[#b4bdb7] mb-2">
                            {exp.role}
                          </div>
                          <ArrowList items={exp.highlights} />
                        </article>
                      ))}
                    </div>

                    <div className="pt-2">
                      <SectionHeading>
                        {isTr ? 'Katıldığım Etkinlikler' : 'Events Attended'}
                      </SectionHeading>
                      <div className="space-y-3.5">
                        {data.events.map((ev) => (
                          <article key={ev.title}>
                            <div className="flex items-baseline justify-between gap-3">
                              <span className="font-semibold text-[15.5px] text-[#f4f5f2] flex items-baseline gap-2">
                                <span className="text-[#c8a85b] select-none">&gt;</span>
                                <span>{ev.title}</span>
                              </span>
                              <span className="text-[13.5px] text-[#c8a85b] shrink-0">
                                {ev.date}
                              </span>
                            </div>
                            <p className="text-[14.5px] text-[#b4bdb7] pl-4 mt-0.5">
                              {ev.detail}
                            </p>
                          </article>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                {/* 5. FAN: CURRENT TRAININGS & FOCUS (Principles removed!) */}
                {active === 'fan' && (
                  <>
                    <p className="text-[16px] text-[#e3e6e3]">{data.workstation.intro}</p>

                    <div>
                      <SectionHeading>
                        {isTr ? 'Şu An Aldığım Eğitimler' : 'Current Courses & Training'}
                      </SectionHeading>
                      <div className="space-y-3.5">
                        {data.workstation.currentTrainings.map((tr) => (
                          <div key={tr.title}>
                            <div className="font-semibold text-[16px] text-[#f4f5f2] flex items-baseline gap-2">
                              <span className="text-[#c8a85b] select-none">&gt;</span>
                              <span>{tr.title}</span>
                            </div>
                            <p className="text-[14.5px] text-[#b4bdb7] pl-4 mt-0.5">
                              {tr.detail}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <SectionHeading>
                        {isTr ? 'Şu Aralar Odaklandıklarım' : 'Currently Diving Into'}
                      </SectionHeading>
                      <ArrowList items={data.workstation.currentFocus} />
                    </div>
                  </>
                )}

                {/* 6. CMOS: STRICTLY CERTIFICATES ONLY (With Verified Credential Links!) */}
                {active === 'cmos' && (
                  <div>
                    {data.certificates.length > 0 ? (
                      <div className="space-y-4">
                        {data.certificates.map((cert) => (
                          <article key={cert.title}>
                            <div className="flex items-baseline justify-between gap-3">
                              <h4 className="font-semibold text-[16.5px] text-[#f4f5f2] flex items-baseline gap-2">
                                <span className="text-[#c8a85b] select-none">&gt;</span>
                                <span>{cert.title}</span>
                              </h4>
                              <span className="text-[13.5px] text-[#c8a85b] shrink-0">{cert.year}</span>
                            </div>
                            <div className="flex items-baseline justify-between gap-3 pl-4 mt-0.5">
                              <span className="text-[14.5px] text-[#9da6a0]">{cert.issuer}</span>
                              {cert.credentialUrl && (
                                <a
                                  href={cert.credentialUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-[13.5px] text-[#c8a85b] underline decoration-[#6f623d] underline-offset-4 hover:text-[#e7cb7f] shrink-0"
                                >
                                  {isTr ? 'Doğrula ↗' : 'Verify ↗'}
                                </a>
                              )}
                            </div>
                            {cert.detail && (
                              <p className="text-[15px] text-[#cfd5d1] pl-4 mt-1">{cert.detail}</p>
                            )}
                          </article>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[16px] text-[#cfd5d1] leading-relaxed">
                        {data.certificatesEmptyNote}
                      </p>
                    )}
                  </div>
                )}

                {/* 8. LEFT I/O PORT: CLEAN "BAĞLANTIYI AÇ" CONFIRMATION CARD */}
                {isIo && activeChannel && (
                  <div className="space-y-4">
                    <p className="text-[15.5px] text-[#cfd5d1]">
                      {isTr
                        ? `${activeChannel.label} bağlantısına gitmek üzeresin:`
                        : `You are about to open ${activeChannel.label}:`}
                    </p>
                    <div className="px-3.5 py-2.5 rounded-[3px] bg-[#1a1f1c] border border-[#2c3530] text-[15.5px] text-[#f4f5f2] break-all">
                      {activeChannel.value}
                    </div>
                    <div className="flex items-center gap-3 pt-1">
                      <a
                        href={activeChannel.href}
                        target={activeChannel.href.startsWith('http') ? '_blank' : undefined}
                        rel={activeChannel.href.startsWith('http') ? 'noreferrer' : undefined}
                        className="px-4 py-1.5 bg-[#c8a85b] text-[#121513] font-semibold text-[15px] hover:bg-[#dec072] transition-colors rounded-[2px]"
                      >
                        {isTr ? 'Bağlantıyı Aç ↗' : 'Open Link ↗'}
                      </a>
                      <button
                        type="button"
                        onClick={() => handleCopy(activeChannel.value)}
                        className="px-3.5 py-1.5 border border-[#3a443e] text-[#dcdfdc] text-[14.5px] hover:border-[#c8a85b] hover:text-[#f4f5f2] transition-colors cursor-pointer rounded-[2px]"
                      >
                        {copied ? data.ui.copied : data.ui.copy}
                      </button>
                    </div>
                  </div>
                )}

                {/* 8B. TOP-LEFT USB-A: NEW YEAR'S ANONYMOUS NOTE BOX */}
                {active === 'io-anon' && (
                  <div className="space-y-4">
                    <p className="text-[15.5px] text-[#cfd5d1]">
                      {isTr
                        ? 'Yeni yıl için isimsiz kısa bir dilek, not ya da selam bırakabilirsin.'
                        : "Leave an anonymous New Year's wish, note, or hello."}
                    </p>

                    <form onSubmit={handleAnonSubmit} className="space-y-3">
                      <input
                        type="text"
                        value={anonAlias}
                        onChange={(e) => setAnonAlias(e.target.value)}
                        maxLength={40}
                        placeholder={isTr ? 'Mahlas (isteğe bağlı)' : 'Alias (optional)'}
                        className="w-full px-3.5 py-2 rounded-[3px] bg-[#19201d] border border-[#32403a] text-[15px] text-[#f4f5f2] placeholder-[#727c76] focus:outline-none focus:border-[#e3c16f]"
                      />
                      <div className="relative">
                        <textarea
                          value={anonText}
                          onChange={(e) => setAnonText(e.target.value)}
                          maxLength={400}
                          rows={4}
                          placeholder={isTr ? 'Yeni yıl notunu buraya yaz...' : "Write your New Year's note here..."}
                          className="w-full px-3.5 py-2.5 rounded-[3px] bg-[#19201d] border border-[#32403a] text-[15.5px] text-[#f4f5f2] placeholder-[#727c76] focus:outline-none focus:border-[#e3c16f] resize-none"
                        />
                        <span className="absolute right-2.5 bottom-2 text-[11.5px] text-[#7a847e]">
                          {anonText.length}/400
                        </span>
                      </div>

                      <div className="flex items-center gap-3">
                        <button
                          type="submit"
                          disabled={!anonText.trim()}
                          className="px-4 py-1.5 bg-[#b92b39] hover:bg-[#cf3746] text-[#fdf8f0] border border-[#e3c16f]/45 font-semibold text-[15px] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer rounded-[3px]"
                        >
                          {isTr ? 'Gönder' : 'Send'}
                        </button>
                        {anonSavedToast && (
                          <span className="text-[14px] text-[#e3c16f]">
                            {isTr ? 'Notun bırakıldı ✓' : 'Note saved ✓'}
                          </span>
                        )}
                      </div>
                    </form>

                    <p className="text-[12.5px] text-[#7f8983] leading-snug">
                      {isTr
                        ? 'Notlar şimdilik bu tarayıcıda saklanır; canlı sunucuya alınınca doğrudan gelen kutuma bağlanacak.'
                        : 'Notes are stored locally in this browser for now; they will link to my inbox once deployed.'}
                    </p>

                    {anonMessages.length > 0 && (
                      <div className="space-y-2.5 pt-2 border-t border-[#2b3631]">
                        <SectionHeading>{isTr ? 'Son Bırakılan Notlar' : 'Recent Notes'}</SectionHeading>
                        {anonMessages.map((msg) => (
                          <div
                            key={msg.id}
                            className="p-3 rounded-[3px] bg-[#161c19] border border-[#2f3b35] space-y-1"
                          >
                            <div className="flex items-center justify-between gap-2 text-[12.5px]">
                              <span className="text-[#e3c16f] font-semibold flex items-center gap-1.5">
                                <span className="text-[11px] text-[#cfe7fb]" aria-hidden="true">❄</span>
                                <span>{msg.alias}</span>
                              </span>
                              <div className="flex items-center gap-2 text-[#7a847e]">
                                <span>{msg.createdAt}</span>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteAnon(msg.id)}
                                  title={isTr ? 'Notu sil' : 'Delete note'}
                                  className="hover:text-[#f4f5f2] cursor-pointer px-1"
                                >
                                  ×
                                </button>
                              </div>
                            </div>
                            <p className="text-[14.5px] text-[#e2e5e2] whitespace-pre-wrap break-words">
                              {msg.text}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* 7. BATTERY: STATUS (Response row removed completely!) */}
                {active === 'battery' && (
                  <>
                    <div>
                      <SectionHeading>{isTr ? 'Durumum' : 'Availability'}</SectionHeading>
                      <p className="text-[16px] text-[#e3e6e3]">{data.battery.summary}</p>
                    </div>

                    <dl className="space-y-2 text-[15.5px]">
                      <div className="flex items-baseline justify-between gap-4">
                        <dt className="font-semibold text-[#f4f5f2]">{isTr ? 'Durum' : 'Status'}</dt>
                        <dd className="text-[#c8a85b] font-semibold">{data.battery.mode}</dd>
                      </div>
                      <div className="flex items-baseline justify-between gap-4">
                        <dt className="font-semibold text-[#f4f5f2]">
                          {isTr ? 'Konum' : 'Location'}
                        </dt>
                        <dd className="text-[#cfd5d1]">{data.battery.timezone}</dd>
                      </div>
                    </dl>

                    <div>
                      <SectionHeading>{isTr ? 'İlgilendiğim Alanlar' : 'Open To'}</SectionHeading>
                      <ArrowList items={data.battery.workTypes} />
                    </div>
                  </>
                )}
              </div>
            </motion.div>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
};
