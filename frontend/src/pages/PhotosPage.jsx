import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useDropzone } from "react-dropzone";
import DashboardLayout from "../components/DashboardLayout";
import { api } from "../lib/api";
import { loadFaceModels, detectFacesInImage, fileToDataURL, loadImage } from "../lib/faceapi";
import { Button } from "../components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "../components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import { Upload, Trash2, FolderInput, Loader2, ScanFace, ImageOff } from "lucide-react";
import { toast, Toaster } from "sonner";

export default function PhotosPage() {
  const [photos, setPhotos] = useState([]);
  const [folders, setFolders] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [modelsReady, setModelsReady] = useState(false);
  const [selected, setSelected] = useState(null);
  const [assignOpen, setAssignOpen] = useState(false);
  const [assignTarget, setAssignTarget] = useState("none");

  useEffect(() => {
    loadFaceModels().then(setModelsReady);
    refresh();
  }, []);

  async function refresh() {
    const [p, f] = await Promise.all([
      api.get("/photos"),
      api.get("/folders"),
    ]);
    setPhotos(p.data);
    setFolders(f.data);
  }

  const onDrop = useCallback(
    async (accepted) => {
      if (!accepted?.length) return;
      setUploading(true);
      setProgress({ done: 0, total: accepted.length });
      try {
        for (const file of accepted) {
          const dataUrl = await fileToDataURL(file);
          let faces = [];
          try {
            const img = await loadImage(dataUrl);
            if (modelsReady) {
              const raw = await detectFacesInImage(img);
              faces = raw.map((f) => ({ descriptor: f.descriptor, box: f.box }));
            }
          } catch (err) {
            console.warn("detect failed", err);
          }
          await api.post("/photos", {
            image_base64: dataUrl,
            filename: file.name,
            faces,
          });
          setProgress((p) => ({ ...p, done: p.done + 1 }));
        }
        toast.success("Upload concluído");
        await refresh();
      } catch (err) {
        toast.error("Falha no upload");
      } finally {
        setUploading(false);
        setProgress({ done: 0, total: 0 });
      }
    },
    [modelsReady]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "image/*": [".jpg", ".jpeg", ".png", ".webp"] },
    disabled: uploading,
  });

  async function handleDelete(photoId) {
    if (!window.confirm("Apagar esta foto?")) return;
    await api.delete(`/photos/${photoId}`);
    setSelected(null);
    toast.success("Foto apagada");
    await refresh();
  }

  async function handleAssignFolder() {
    if (!selected) return;
    const payload = { folder_id: assignTarget === "none" ? null : assignTarget };
    await api.patch(`/photos/${selected.id}/folder`, payload);
    toast.success("Pasta atualizada");
    setAssignOpen(false);
    await refresh();
    const updated = await api.get(`/photos/${selected.id}`);
    setSelected(updated.data);
  }

  return (
    <DashboardLayout>
      <Toaster richColors position="top-right" />
      <div className="label-caps mb-3 text-neutral-500">Galeria</div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-heading text-3xl font-bold tracking-tight md:text-4xl" data-testid="photos-title">
          Fotos
        </h1>
        <div className="flex items-center gap-2 text-xs text-neutral-500">
          <ScanFace className="h-4 w-4" />
          {modelsReady ? "IA pronta" : "Carregando IA..."}
        </div>
      </div>

      <div
        {...getRootProps()}
        className="dropzone mt-6 grid place-items-center border-2 border-dashed border-neutral-300 bg-white p-10 text-center transition-all hover:border-brand"
        data-drag={isDragActive ? "true" : "false"}
        data-testid="photo-upload-zone"
      >
        <input {...getInputProps()} data-testid="photo-upload-input" />
        <Upload className="mb-3 h-8 w-8 text-brand" strokeWidth={1.5} />
        <p className="font-medium">
          {isDragActive ? "Solte as imagens aqui..." : "Arraste fotos ou clique para enviar"}
        </p>
        <p className="mt-1 text-xs text-neutral-500">
          JPG, PNG ou WEBP. Detecção facial 128-d no seu navegador.
        </p>
        {uploading && (
          <div className="mt-4 flex items-center gap-2 text-sm text-neutral-700">
            <Loader2 className="h-4 w-4 animate-spin" />
            Enviando {progress.done}/{progress.total}...
          </div>
        )}
      </div>

      {photos.length === 0 ? (
        <EmptyPhotos />
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5" data-testid="photos-grid">
          {photos.map((p) => (
            <PhotoTile key={p.id} photo={p} onOpen={() => setSelected(p)} />
          ))}
        </div>
      )}

      {/* Photo detail dialog */}
      <Dialog open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent className="max-w-4xl" data-testid="photo-detail-dialog">
          {selected && (
            <>
              <DialogHeader>
                <DialogTitle className="font-heading">{selected.filename || "Foto"}</DialogTitle>
              </DialogHeader>
              <div className="relative bg-neutral-900">
                <img
                  src={selected.image_base64}
                  alt={selected.filename}
                  className="mx-auto block max-h-[60vh] w-auto"
                />
                <FaceOverlay photo={selected} />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 text-sm">
                <div className="text-neutral-600">
                  {selected.faces?.length || 0} rosto(s) detectado(s) •{" "}
                  {selected.folder_id
                    ? folders.find((f) => f.id === selected.folder_id)?.name || "Pasta"
                    : "Sem pasta"}
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setAssignTarget(selected.folder_id || "none");
                      setAssignOpen(true);
                    }}
                    data-testid="photo-move-btn"
                  >
                    <FolderInput className="mr-2 h-4 w-4" /> Mover
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => handleDelete(selected.id)}
                    data-testid="photo-delete-btn"
                  >
                    <Trash2 className="mr-2 h-4 w-4" /> Apagar
                  </Button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Assign folder dialog */}
      <Dialog open={assignOpen} onOpenChange={setAssignOpen}>
        <DialogContent data-testid="assign-folder-dialog">
          <DialogHeader>
            <DialogTitle>Mover para pasta</DialogTitle>
          </DialogHeader>
          <Select value={assignTarget} onValueChange={setAssignTarget}>
            <SelectTrigger data-testid="assign-folder-select">
              <SelectValue placeholder="Selecione uma pasta" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Sem pasta</SelectItem>
              {folders.map((f) => (
                <SelectItem key={f.id} value={f.id}>
                  {f.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setAssignOpen(false)}>
              Cancelar
            </Button>
            <Button
              className="bg-brand hover:bg-brand-hover text-white"
              onClick={handleAssignFolder}
              data-testid="assign-folder-save"
            >
              Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}

function PhotoTile({ photo, onOpen }) {
  return (
    <button
      onClick={onOpen}
      className="group relative aspect-square overflow-hidden border border-neutral-200 bg-neutral-100 transition-all duration-200 hover:border-brand hover:shadow-lg"
      data-testid={`photo-tile-${photo.id}`}
    >
      <img
        src={photo.image_base64}
        alt={photo.filename}
        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
      />
      {photo.faces?.length > 0 && (
        <div className="absolute left-2 top-2 flex items-center gap-1 rounded-sm bg-[#FFCC00] px-2 py-1 text-[10px] font-semibold text-black">
          <ScanFace className="h-3 w-3" />
          {photo.faces.length}
        </div>
      )}
    </button>
  );
}

function FaceOverlay({ photo }) {
  // We don't know rendered image dimensions from backend; use absolute boxes with %.
  // Box coords are in original image pixels — we render as % using the natural size.
  const [nat, setNat] = useState({ w: 0, h: 0 });
  return (
    <>
      <img
        src={photo.image_base64}
        alt=""
        className="hidden"
        onLoad={(e) => setNat({ w: e.target.naturalWidth, h: e.target.naturalHeight })}
      />
      <div className="pointer-events-none absolute inset-0">
        {nat.w > 0 &&
          (photo.faces || []).map((f, i) => {
            const b = f.box || {};
            const left = (b.x / nat.w) * 100;
            const top = (b.y / nat.h) * 100;
            const w = (b.width / nat.w) * 100;
            const h = (b.height / nat.h) * 100;
            return (
              <div
                key={i}
                className="absolute border-2 border-[#FFCC00]"
                style={{ left: `${left}%`, top: `${top}%`, width: `${w}%`, height: `${h}%` }}
              />
            );
          })}
      </div>
    </>
  );
}

function EmptyPhotos() {
  return (
    <div className="mt-10 flex flex-col items-center gap-3 border border-dashed border-neutral-300 bg-white p-16 text-center">
      <ImageOff className="h-10 w-10 text-neutral-400" />
      <h3 className="font-heading text-lg font-semibold">Sua galeria está vazia</h3>
      <p className="max-w-md text-sm text-neutral-600">
        Envie suas primeiras fotos. A IA vai detectar os rostos e agrupá-los automaticamente em
        <strong> Rostos</strong>.
      </p>
    </div>
  );
}
