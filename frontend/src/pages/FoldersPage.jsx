import React, { useEffect, useState } from "react";
import DashboardLayout from "../components/DashboardLayout";
import { api } from "../lib/api";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "../components/ui/dialog";
import { FolderOpen, Plus, Pencil, Trash2, Folder } from "lucide-react";
import { toast, Toaster } from "sonner";

export default function FoldersPage() {
  const [folders, setFolders] = useState([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: "", description: "" });
  const [active, setActive] = useState(null);
  const [activePhotos, setActivePhotos] = useState([]);

  useEffect(() => {
    refresh();
  }, []);

  async function refresh() {
    const { data } = await api.get("/folders");
    setFolders(data);
  }

  function startCreate() {
    setEditing(null);
    setForm({ name: "", description: "" });
    setOpen(true);
  }

  function startEdit(f) {
    setEditing(f);
    setForm({ name: f.name, description: f.description || "" });
    setOpen(true);
  }

  async function save() {
    if (!form.name.trim()) return;
    if (editing) {
      await api.patch(`/folders/${editing.id}`, form);
      toast.success("Pasta atualizada");
    } else {
      await api.post("/folders", form);
      toast.success("Pasta criada");
    }
    setOpen(false);
    await refresh();
  }

  async function handleDelete(f) {
    if (!window.confirm(`Apagar a pasta "${f.name}"? As fotos continuarão na galeria.`)) return;
    await api.delete(`/folders/${f.id}`);
    toast.success("Pasta apagada");
    if (active?.id === f.id) setActive(null);
    await refresh();
  }

  async function openFolder(f) {
    setActive(f);
    const { data } = await api.get("/photos", { params: { folder_id: f.id } });
    setActivePhotos(data);
  }

  return (
    <DashboardLayout>
      <Toaster richColors position="top-right" />
      <div className="label-caps mb-3 text-neutral-500">Organização</div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-heading text-3xl font-bold tracking-tight md:text-4xl" data-testid="folders-title">
          Pastas
        </h1>
        <Button onClick={startCreate} className="bg-brand text-white hover:bg-brand-hover" data-testid="create-folder-btn">
          <Plus className="mr-2 h-4 w-4" /> Nova pasta
        </Button>
      </div>

      {folders.length === 0 ? (
        <EmptyFolders onCreate={startCreate} />
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3" data-testid="folders-list">
          {folders.map((f) => (
            <div
              key={f.id}
              className="group flex items-center justify-between gap-3 border border-neutral-200 bg-white p-4 transition-all hover:-translate-y-0.5 hover:border-brand hover:shadow-lg"
              data-testid={`folder-${f.id}`}
            >
              <button onClick={() => openFolder(f)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                <div className="flex h-10 w-10 items-center justify-center rounded-sm bg-brand/10 text-brand">
                  <FolderOpen className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="truncate font-semibold">{f.name}</div>
                  <div className="text-xs text-neutral-500">
                    {f.photo_count} foto(s){f.description ? ` • ${f.description}` : ""}
                  </div>
                </div>
              </button>
              <div className="flex gap-1">
                <Button size="icon" variant="ghost" onClick={() => startEdit(f)} data-testid={`folder-edit-${f.id}`}>
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button size="icon" variant="ghost" onClick={() => handleDelete(f)} data-testid={`folder-delete-${f.id}`}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create/edit dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent data-testid="folder-dialog">
          <DialogHeader>
            <DialogTitle>{editing ? "Editar pasta" : "Nova pasta"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Nome</Label>
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Ex.: Viagem à praia"
                data-testid="folder-name-input"
              />
            </div>
            <div className="space-y-2">
              <Label>Descrição (opcional)</Label>
              <Textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                rows={2}
                placeholder="Descreva esta pasta"
                data-testid="folder-description-input"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button
              onClick={save}
              className="bg-brand text-white hover:bg-brand-hover"
              data-testid="folder-save-btn"
            >
              Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Folder photos */}
      <Dialog open={!!active} onOpenChange={(o) => !o && setActive(null)}>
        <DialogContent className="max-w-4xl" data-testid="folder-photos-dialog">
          {active && (
            <>
              <DialogHeader>
                <DialogTitle className="font-heading">{active.name}</DialogTitle>
              </DialogHeader>
              {activePhotos.length === 0 ? (
                <div className="py-10 text-center text-sm text-neutral-500">Nenhuma foto nesta pasta.</div>
              ) : (
                <div className="grid max-h-[60vh] grid-cols-2 gap-2 overflow-y-auto sm:grid-cols-3 md:grid-cols-4">
                  {activePhotos.map((p) => (
                    <img
                      key={p.id}
                      src={p.image_base64}
                      alt={p.filename}
                      className="aspect-square w-full border border-neutral-200 object-cover"
                    />
                  ))}
                </div>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}

function EmptyFolders({ onCreate }) {
  return (
    <div className="mt-10 flex flex-col items-center gap-3 border border-dashed border-neutral-300 bg-white p-16 text-center">
      <Folder className="h-10 w-10 text-neutral-400" />
      <h3 className="font-heading text-lg font-semibold">Nenhuma pasta criada</h3>
      <p className="max-w-md text-sm text-neutral-600">
        Pastas ajudam você a organizar fotos por evento, viagem ou qualquer categoria que fizer sentido.
      </p>
      <Button onClick={onCreate} className="mt-2 bg-brand text-white hover:bg-brand-hover">
        <Plus className="mr-2 h-4 w-4" /> Criar primeira pasta
      </Button>
    </div>
  );
}
