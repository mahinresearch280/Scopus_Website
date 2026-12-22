"use client";

import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Bold, Code, Heading2, Heading3, Italic, Link2, List, ListOrdered, Quote, Redo2, Underline, Undo2, type LucideIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

function Toolbar({ editor }: { editor: Editor }) {
  const [linkOpen, setLinkOpen] = useState(false);
  const [url, setUrl] = useState("");
  const [urlError, setUrlError] = useState("");
  const on = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive("bold"), italic: e.isActive("italic"), underline: e.isActive("underline"), h2: e.isActive("heading", { level: 2 }), h3: e.isActive("heading", { level: 3 }),
      ul: e.isActive("bulletList"), ol: e.isActive("orderedList"), quote: e.isActive("blockquote"), code: e.isActive("code"), link: e.isActive("link"), undo: e.can().undo(), redo: e.can().redo(),
    }),
  });

  const tool = (label: string, Icon: LucideIcon, run: () => void, active?: boolean, disabled?: boolean) => (
    <button
      key={label} type="button" title={label} aria-label={label} aria-pressed={active} disabled={disabled} onMouseDown={(e) => e.preventDefault()} onClick={run}
      className={cn("grid size-8 place-items-center rounded-sm text-muted-foreground hover:bg-border/70 hover:text-foreground disabled:opacity-40", active && "bg-accent text-primary")}
    ><Icon className="size-4" /></button>
  );
  const chain = () => editor.chain().focus();

  function applyLink() {
    const value = url.trim();
    if (!value) chain().extendMarkRange("link").unsetLink().run();
    else if (!/^(https?:\/\/|mailto:)\S+$/i.test(value)) return setUrlError("Enter a full address starting with https:// or mailto:");
    else if (editor.state.selection.empty && !on.link) chain().insertContent({ type: "text", text: value, marks: [{ type: "link", attrs: { href: value } }] }).run();
    else chain().extendMarkRange("link").setLink({ href: value }).run();
    setLinkOpen(false);
  }

  return (
    <div role="toolbar" aria-label="Formatting" className="flex flex-wrap gap-0.5 rounded-t-md border-b bg-background p-1">
      {tool("Bold", Bold, () => chain().toggleBold().run(), on.bold)}
      {tool("Italic", Italic, () => chain().toggleItalic().run(), on.italic)}
      {tool("Underline", Underline, () => chain().toggleUnderline().run(), on.underline)}
      {tool("Heading", Heading2, () => chain().toggleHeading({ level: 2 }).run(), on.h2)}
      {tool("Subheading", Heading3, () => chain().toggleHeading({ level: 3 }).run(), on.h3)}
      {tool("Bulleted list", List, () => chain().toggleBulletList().run(), on.ul)}
      {tool("Numbered list", ListOrdered, () => chain().toggleOrderedList().run(), on.ol)}
      {tool("Quote", Quote, () => chain().toggleBlockquote().run(), on.quote)}
      {tool("Code", Code, () => chain().toggleCode().run(), on.code)}
      {tool("Link", Link2, () => { setUrl(editor.getAttributes("link").href ?? ""); setUrlError(""); setLinkOpen(true); }, on.link)}
      {tool("Undo", Undo2, () => chain().undo().run(), false, !on.undo)}
      {tool("Redo", Redo2, () => chain().redo().run(), false, !on.redo)}
      <Dialog open={linkOpen} onOpenChange={setLinkOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Link</DialogTitle><DialogDescription>Leave the address empty to remove the link.</DialogDescription></DialogHeader>
          <div className="grid gap-2">
            <Label htmlFor="link-url">Web address</Label>
            {/* Not a <form>: the editor already sits inside one. */}
            <Input id="link-url" value={url} placeholder="https://" aria-invalid={Boolean(urlError)} onChange={(e) => { setUrl(e.target.value); setUrlError(""); }} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); applyLink(); } }} />
            {urlError && <p className="text-sm text-destructive">{urlError}</p>}
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setLinkOpen(false)}>Cancel</Button><Button onClick={applyLink}>Save link</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

interface EditorProps { id: string; value: string; onChange: (html: string) => void; onBlur?: () => void; invalid?: boolean; labelledBy: string; describedBy?: string }

export default function RichTextEditor({ id, value, onChange, onBlur, invalid, labelledBy, describedBy }: EditorProps) {
  const editor = useEditor({
    extensions: [StarterKit.configure({ heading: { levels: [2, 3] }, link: { openOnClick: false, protocols: ["mailto"] } })],
    content: value,
    immediatelyRender: false,
    editorProps: {
      attributes: {
        id, role: "textbox", "aria-multiline": "true", "aria-labelledby": labelledBy, ...(describedBy ? { "aria-describedby": describedBy } : {}),
        class: "rich-text min-h-36 max-h-[32rem] overflow-y-auto px-3 py-2.5 text-sm outline-none",
      },
    },
    onUpdate: ({ editor: e }) => onChange(e.isEmpty ? "" : e.getHTML()),
    onBlur,
  });

  // Follow changes made from outside, such as a form reset.
  useEffect(() => {
    if (editor && value !== (editor.isEmpty ? "" : editor.getHTML())) editor.commands.setContent(value, { emitUpdate: false });
  }, [editor, value]);

  return (
    <div className={cn("rounded-md border border-input bg-card focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/20", invalid && "border-destructive")}>
      {editor ? <><Toolbar editor={editor} /><EditorContent editor={editor} /></> : <div className="h-48" />}
    </div>
  );
}
