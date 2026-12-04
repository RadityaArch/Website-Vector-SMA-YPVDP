import type { CSSProperties, KeyboardEvent, MouseEvent } from 'react';
import { useEdit, type EditableTarget } from '../contexts/EditContext.tsx';

interface EditableTextProps {
  target: EditableTarget;
  as?: 'span' | 'div' | 'p' | 'h1' | 'h2' | 'h3';
  className?: string;
  style?: CSSProperties;
  fallback?: string;
  nestedInInteractive?: boolean;
}

export function EditableText({
  target,
  as = 'span',
  className = '',
  style,
  fallback,
  nestedInInteractive = false,
}: EditableTextProps) {
  const edit = useEdit();

  const rawValue = edit
    ? edit.resolveTargetValue(target)
    : target.kind === 'pageText'
      ? target.fallback ?? fallback ?? ''
      : '';
  const displayValue =
    rawValue || fallback || (target.kind === 'pageText' ? target.fallback ?? '' : '');

  const editingActive = Boolean(edit?.isEditor && edit?.inlineEditMode);

  if (!editingActive || !edit) {
    const Tag = as;
    return (
      <Tag className={className} style={style}>
        {displayValue}
      </Tag>
    );
  }

  const handleActivate = (e: MouseEvent | KeyboardEvent) => {
    e.preventDefault();
    e.stopPropagation();
    edit.beginInlineEdit(target);
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      handleActivate(e);
    }
  };

  const editClasses =
    'cursor-pointer rounded-md outline-2 outline-dashed outline-[#ea431c]/80 dark:outline-[#fb923c]/85 hover:outline-[#2563eb] hover:bg-[#ea431c]/10 transition-colors focus-visible:outline-2 focus-visible:outline-[#2563eb]';

  if (nestedInInteractive) {
    return (
      <span
        role="button"
        tabIndex={0}
        onClick={handleActivate}
        onKeyDown={handleKeyDown}
        aria-label={`Edit teks: ${target.label}`}
        title={`Klik untuk mengedit: ${target.label}`}
        className={`${className} ${editClasses}`}
        style={style}
      >
        {displayValue}
      </span>
    );
  }

  const Tag = as;
  return (
    <Tag
      role="button"
      tabIndex={0}
      onClick={handleActivate}
      onKeyDown={handleKeyDown}
      aria-label={`Edit teks: ${target.label}`}
      title={`Klik untuk mengedit: ${target.label}`}
      className={`${className} ${editClasses}`}
      style={style}
    >
      {displayValue}
    </Tag>
  );
}
