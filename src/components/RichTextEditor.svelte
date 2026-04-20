<script lang="ts">
  import { untrack } from 'svelte';
  import { Editor } from '@tiptap/core';
  import StarterKit from '@tiptap/starter-kit';

  interface Props {
    value: string;
    onChange: (html: string) => void;
    placeholder?: string;
  }

  const { value, onChange, placeholder = 'Add optional custom content for your PDF…' }: Props = $props();

  const initialContent = untrack(() => value);

  let element = $state<HTMLDivElement | null>(null);
  let editor = $state<Editor | null>(null);
  let isActive = $state({
    bold: false,
    italic: false,
    underline: false,
    strike: false,
    h1: false,
    h2: false,
    h3: false,
    bulletList: false,
    orderedList: false,
    link: false
  });

  $effect(() => {
    if (!element) return;
    const instance = new Editor({
      element,
      extensions: [StarterKit],
      content: initialContent || `<p></p>`,
      editorProps: {
        attributes: {
          class: 'tiptap-content focus:outline-none min-h-[140px] p-3 text-sm text-gray-800'
        }
      },
      onUpdate: ({ editor: ed }) => {
        onChange(ed.getHTML());
        syncActive(ed);
      },
      onSelectionUpdate: ({ editor: ed }) => syncActive(ed),
      onTransaction: ({ editor: ed }) => syncActive(ed)
    });
    editor = instance;

    return () => {
      instance.destroy();
      editor = null;
    };
  });

  function syncActive(ed: Editor) {
    isActive = {
      bold: ed.isActive('bold'),
      italic: ed.isActive('italic'),
      underline: ed.isActive('underline'),
      strike: ed.isActive('strike'),
      h1: ed.isActive('heading', { level: 1 }),
      h2: ed.isActive('heading', { level: 2 }),
      h3: ed.isActive('heading', { level: 3 }),
      bulletList: ed.isActive('bulletList'),
      orderedList: ed.isActive('orderedList'),
      link: ed.isActive('link')
    };
  }

  function toggle(action: () => void) {
    editor?.chain().focus();
    action();
  }

  function setLink() {
    if (!editor) return;
    const previousUrl = editor.getAttributes('link').href as string | undefined;
    const url = window.prompt('Enter URL (leave blank to remove):', previousUrl ?? 'https://');
    if (url === null) return;
    const trimmed = url.trim();
    if (trimmed === '') {
      editor.chain().focus().extendMarkRange('link').unsetMark('link').run();
    } else {
      editor.chain().focus().extendMarkRange('link').setMark('link', { href: trimmed }).run();
    }
  }
</script>

<div class="rounded-md border border-gray-300 bg-white">
  <div class="flex flex-wrap items-center gap-1 border-b border-gray-200 bg-gray-50 p-2">
    <button type="button" class="toolbar-btn" class:active={isActive.bold} aria-label="Bold" onclick={() => toggle(() => editor?.chain().focus().toggleBold().run())}>
      <strong>B</strong>
    </button>
    <button type="button" class="toolbar-btn italic" class:active={isActive.italic} aria-label="Italic" onclick={() => toggle(() => editor?.chain().focus().toggleItalic().run())}>I</button>
    <button type="button" class="toolbar-btn line-through" class:active={isActive.strike} aria-label="Strikethrough" onclick={() => toggle(() => editor?.chain().focus().toggleStrike().run())}
      >S</button
    >
    <span class="mx-1 h-5 w-px bg-gray-300"></span>
    <button type="button" class="toolbar-btn" class:active={isActive.h1} aria-label="Heading 1" onclick={() => toggle(() => editor?.chain().focus().toggleHeading({ level: 1 }).run())}>H1</button>
    <button type="button" class="toolbar-btn" class:active={isActive.h2} aria-label="Heading 2" onclick={() => toggle(() => editor?.chain().focus().toggleHeading({ level: 2 }).run())}>H2</button>
    <button type="button" class="toolbar-btn" class:active={isActive.h3} aria-label="Heading 3" onclick={() => toggle(() => editor?.chain().focus().toggleHeading({ level: 3 }).run())}>H3</button>
    <span class="mx-1 h-5 w-px bg-gray-300"></span>
    <button type="button" class="toolbar-btn" class:active={isActive.bulletList} aria-label="Bullet list" onclick={() => toggle(() => editor?.chain().focus().toggleBulletList().run())}>• List</button>
    <button type="button" class="toolbar-btn" class:active={isActive.orderedList} aria-label="Numbered list" onclick={() => toggle(() => editor?.chain().focus().toggleOrderedList().run())}
      >1. List</button
    >
    <span class="mx-1 h-5 w-px bg-gray-300"></span>
    <button type="button" class="toolbar-btn" class:active={isActive.link} aria-label="Link" onclick={setLink}>Link</button>
    <button type="button" class="toolbar-btn" aria-label="Clear formatting" onclick={() => toggle(() => editor?.chain().focus().unsetAllMarks().clearNodes().run())}>Clear</button>
  </div>

  <div class="min-h-[140px]" bind:this={element} data-placeholder={placeholder}></div>
</div>

<style>
  .toolbar-btn {
    padding: 0.25rem 0.5rem;
    font-size: 0.75rem;
    border-radius: 0.25rem;
    color: #374151;
    background: transparent;
    border: 1px solid transparent;
    cursor: pointer;
  }
  .toolbar-btn:hover {
    background: #e5e7eb;
  }
  .toolbar-btn.active {
    background: #e0e7ff;
    color: #3730a3;
    border-color: #c7d2fe;
  }
  :global(.tiptap-content) {
    line-height: 1.5;
  }
  :global(.tiptap-content > * + *) {
    margin-top: 0.5rem;
  }
  :global(.tiptap-content h1) {
    font-size: 1.5rem;
    font-weight: 700;
  }
  :global(.tiptap-content h2) {
    font-size: 1.25rem;
    font-weight: 700;
  }
  :global(.tiptap-content h3) {
    font-size: 1.125rem;
    font-weight: 600;
  }
  :global(.tiptap-content ul) {
    list-style: disc;
    padding-left: 1.25rem;
  }
  :global(.tiptap-content ol) {
    list-style: decimal;
    padding-left: 1.25rem;
  }
  :global(.tiptap-content a) {
    color: #4338ca;
    text-decoration: underline;
  }
  :global(.ProseMirror p.is-editor-empty:first-child::before) {
    color: #9ca3af;
    content: attr(data-placeholder);
    float: left;
    height: 0;
    pointer-events: none;
  }
</style>
