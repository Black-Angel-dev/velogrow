import { useState } from 'react';
import { BookOpen, ChevronDown, Download } from 'lucide-react';
import { GUIDE_SECTIONS, type GuideSection } from '@/lib/guideContent';
import { buildGuideHtml, buildGuideMarkdown, buildSectionHtml, downloadFile, mdToHtml } from '@/lib/guideExport';

// Styles for the rendered guide text (Tailwind arbitrary variants on the wrapper).
const PROSE =
  '[&_h3]:mt-5 [&_h3]:mb-1 [&_h3]:font-display [&_h3]:text-sm [&_h3]:font-bold [&_h3]:text-text ' +
  '[&_h4]:mt-3 [&_h4]:font-semibold [&_h4]:text-text [&_p]:mt-2 [&_p]:leading-relaxed ' +
  '[&_ul]:mt-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:mt-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_li]:mt-1 ' +
  '[&_strong]:font-semibold [&_strong]:text-text [&_table]:w-full [&_table]:text-xs ' +
  '[&_th]:border-b [&_th]:border-border [&_th]:py-1.5 [&_th]:pr-2 [&_th]:text-left [&_th]:font-semibold [&_th]:text-text ' +
  '[&_td]:border-b [&_td]:border-border [&_td]:py-1.5 [&_td]:pr-2 [&_td]:align-top [&_.table-wrap]:overflow-x-auto';

export function UserGuideCard() {
  const [openId, setOpenId] = useState<string | null>(null);

  const saveFull = () =>
    downloadFile('VeloGrow-User-Guide.html', buildGuideHtml(GUIDE_SECTIONS), 'text/html;charset=utf-8');
  const saveMarkdown = () =>
    downloadFile('VeloGrow-User-Guide.md', buildGuideMarkdown(GUIDE_SECTIONS), 'text/markdown;charset=utf-8');
  const saveSection = (s: GuideSection) =>
    downloadFile(`VeloGrow-${s.id}.html`, buildSectionHtml(s), 'text/html;charset=utf-8');

  return (
    <div className="rounded-2xl border border-border/70 bg-surface/85 p-6 shadow-card backdrop-blur-xl">
      <div className="flex items-center gap-2">
        <BookOpen size={20} className="text-primary-500" />
        <h2 className="font-display text-base font-bold">VeloGrow User Guide</h2>
      </div>
      <p className="mt-2 text-sm text-text-muted">
        Everything about the website, section by section: accounts, listings, contracts, escrow, disputes,
        withdrawals and more. Read a section below, download one section, or download the whole guide to read offline.
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={saveFull}
          className="flex items-center gap-1.5 rounded-xl bg-primary-600 px-3 py-2 text-xs font-semibold text-white hover:bg-primary-700"
        >
          <Download size={13} /> Full guide (.html, for offline reading)
        </button>
        <button
          type="button"
          onClick={saveMarkdown}
          className="flex items-center gap-1.5 rounded-xl border border-border px-3 py-2 text-xs font-semibold text-text-muted hover:bg-surface-2"
        >
          <Download size={13} /> Full guide (.md)
        </button>
      </div>

      <div className="mt-5 space-y-2">
        {GUIDE_SECTIONS.map((s, i) => {
          const isOpen = openId === s.id;
          return (
            <div key={s.id} className="rounded-xl border border-border bg-surface-2">
              <div className="flex items-center gap-2 p-3">
                <button
                  type="button"
                  onClick={() => setOpenId(isOpen ? null : s.id)}
                  aria-expanded={isOpen}
                  className="flex min-w-0 flex-1 items-center gap-2 text-left text-sm font-semibold"
                >
                  <span className="w-6 shrink-0 text-xs text-text-subtle">{i + 1}.</span>
                  <span className="truncate">{s.title}</span>
                  <ChevronDown size={14} className={`ml-auto shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={() => saveSection(s)}
                  title="Download this section for offline reading"
                  className="flex shrink-0 items-center gap-1 rounded-lg border border-border px-2 py-1 text-[11px] font-semibold text-text-muted hover:bg-surface"
                >
                  <Download size={11} /> Download
                </button>
              </div>
              {isOpen && (
                <div
                  className={`border-t border-border px-4 pb-4 text-sm text-text-muted ${PROSE}`}
                  dangerouslySetInnerHTML={{ __html: mdToHtml(s.body) }}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
