import { LayoutGrid, LogOut, Pencil, Settings2, Type } from 'lucide-react';
import { useEdit } from '../contexts/EditContext.tsx';

export function EditorDock() {
  const edit = useEdit();
  if (!edit) return null;

  if (!edit.isEditor) {
    return (
      <button
        type="button"
        onClick={() => edit.openPinModal()}
        aria-label="Buka Mode Editor"
        title="Mode Editor"
        className="fixed bottom-4 right-4 z-40 w-11 h-11 rounded-xl flex items-center justify-center skeuo-btn-key text-[#334155] dark:text-[#cbd5e1] hover:text-[#1d4ed8] dark:hover:text-[#60a5fa] transition-transform duration-150 hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563eb]"
      >
        <Pencil className="w-4 h-4" aria-hidden="true" />
      </button>
    );
  }

  const activePage = edit.activePage;
  const isCanvasActive = Boolean(activePage && edit.canvasEditPage === activePage);

  const toggleInlineEdit = () => {
    const next = !edit.inlineEditMode;
    edit.setInlineEditMode(next);
    if (next && edit.canvasEditPage) {
      edit.setCanvasEditPage(null);
    }
  };

  const toggleCanvasMode = () => {
    if (!activePage) {
      edit.openStudioTab('canvas');
      return;
    }
    const nextPage = isCanvasActive ? null : activePage;
    edit.setCanvasEditPage(nextPage);
    if (nextPage && edit.inlineEditMode) {
      edit.setInlineEditMode(false);
    }
  };

  const handleOpenStudio = () => {
    const tab =
      activePage === 'about'
        ? 'about'
        : activePage === 'documentation'
          ? 'documentation'
          : activePage === 'projects'
            ? 'projects'
            : activePage === 'ideas'
              ? 'all-texts'
              : 'landing';
    edit.openStudioTab(tab);
  };

  return (
    <div
      role="region"
      aria-label="Bilah Alat Mode Editor"
      className="fixed bottom-3 right-3 sm:bottom-4 sm:right-4 z-40 max-w-[calc(100vw-1.5rem)] oled-housing rounded-2xl p-1.5 flex flex-wrap items-center gap-1.5 text-white shadow-2xl"
    >
      <button
        type="button"
        aria-pressed={edit.inlineEditMode}
        onClick={toggleInlineEdit}
        className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap shrink-0 transition-all ${
          edit.inlineEditMode
            ? 'skeuo-btn-coral text-white'
            : 'text-white/90 hover:bg-white/10'
        }`}
      >
        <Type className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Edit Teks</span>
      </button>

      <button
        type="button"
        aria-pressed={isCanvasActive}
        onClick={toggleCanvasMode}
        title={
          activePage
            ? 'Tata letak blok teks & foto bebas dengan snap grid presisi'
            : 'Buka pengelola blok kanvas halaman'
        }
        className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap shrink-0 transition-all ${
          isCanvasActive
            ? 'skeuo-btn-primary text-white'
            : 'text-white/90 hover:bg-white/10'
        }`}
      >
        <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Kanvas + Snap</span>
      </button>

      <button
        type="button"
        onClick={handleOpenStudio}
        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold text-[#0b1322] bg-[#f5f8fc] hover:bg-white shadow-sm whitespace-nowrap shrink-0 transition-colors"
      >
        <Settings2 className="w-3.5 h-3.5 text-[#1d4ed8]" aria-hidden="true" />
        <span>Panel Studio</span>
      </button>

      <button
        type="button"
        onClick={() => void edit.logoutEditor()}
        aria-label="Keluar Mode Editor"
        title="Keluar Mode Editor"
        className="inline-flex items-center justify-center w-9 h-9 rounded-xl text-white/80 hover:text-white hover:bg-white/15 shrink-0 transition-colors"
      >
        <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}
