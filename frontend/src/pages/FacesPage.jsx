import React, { useEffect, useState } from "react";
import DashboardLayout from "../components/DashboardLayout";
import { api } from "../lib/api";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "../components/ui/dialog";
import { Pencil, Users, UserPlus } from "lucide-react";
import { toast, Toaster } from "sonner";

export default function FacesPage() {
  const [clusters, setClusters] = useState([]);
  const [photos, setPhotos] = useState({});
  const [active, setActive] = useState(null);
  const [clusterPhotos, setClusterPhotos] = useState([]);
  const [renaming, setRenaming] = useState(null);
  const [renameValue, setRenameValue] = useState("");

  useEffect(() => {
    refresh();
  }, []);

  async function refresh() {
    const { data } = await api.get("/clusters");
    setClusters(data);
  }

  async function openCluster(c) {
    setActive(c);
    const { data } = await api.get("/photos", { params: { cluster_id: c.id } });
    setClusterPhotos(data);
  }

  async function saveRename() {
    if (!renaming || !renameValue.trim()) return;
    await api.patch(`/clusters/${renaming.id}`, { name: renameValue.trim() });
    toast.success("Pessoa renomeada");
    setRenaming(null);
    setRenameValue("");
    await refresh();
    if (active?.id === renaming.id) setActive({ ...active, name: renameValue.trim() });
  }

  return (
    <DashboardLayout>
      <Toaster richColors position="top-right" />
      <div className="label-caps mb-3 text-neutral-500">Pessoas</div>
      <h1 className="font-heading text-3xl font-bold tracking-tight md:text-4xl" data-testid="faces-title">
        Rostos
      </h1>
      <p className="mt-2 text-sm text-neutral-600">
        A IA agrupou rostos semelhantes. Renomeie cada grupo para identificar as pessoas.
      </p>

      {clusters.length === 0 ? (
        <EmptyFaces />
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5" data-testid="clusters-grid">
          {clusters.map((c) => (
            <ClusterCard
              key={c.id}
              cluster={c}
              onOpen={() => openCluster(c)}
              onRename={() => {
                setRenaming(c);
                setRenameValue(c.name);
              }}
            />
          ))}
        </div>
      )}

      {/* Cluster detail */}
      <Dialog open={!!active} onOpenChange={(o) => !o && setActive(null)}>
        <DialogContent className="max-w-4xl" data-testid="cluster-detail-dialog">
          {active && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-3 font-heading">
                  {active.name}
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setRenaming(active);
                      setRenameValue(active.name);
                    }}
                    data-testid="cluster-rename-btn"
                  >
                    <Pencil className="mr-1 h-3.5 w-3.5" /> Renomear
                  </Button>
                </DialogTitle>
              </DialogHeader>
              <div className="text-sm text-neutral-500">{active.face_count} rosto(s) nesta pessoa</div>
              <div className="grid max-h-[60vh] grid-cols-2 gap-2 overflow-y-auto sm:grid-cols-3 md:grid-cols-4">
                {clusterPhotos.map((p) => (
                  <img
                    key={p.id}
                    src={p.image_base64}
                    alt={p.filename}
                    className="aspect-square w-full border border-neutral-200 object-cover"
                  />
                ))}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Rename dialog */}
      <Dialog open={!!renaming} onOpenChange={(o) => !o && setRenaming(null)}>
        <DialogContent data-testid="cluster-rename-dialog">
          <DialogHeader>
            <DialogTitle>Renomear pessoa</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            <Label>Nome</Label>
            <Input
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              data-testid="cluster-rename-input"
              placeholder="Ex.: Mamãe"
              autoFocus
            />
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setRenaming(null)}>
              Cancelar
            </Button>
            <Button
              className="bg-brand hover:bg-brand-hover text-white"
              onClick={saveRename}
              data-testid="cluster-rename-save"
            >
              Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}

function ClusterCard({ cluster, onOpen, onRename }) {
  // Fetch the representative photo
  const [repUrl, setRepUrl] = useState(null);
  const [box, setBox] = useState(null);

  useEffect(() => {
    let active = true;
    (async () => {
      if (!cluster.representative_photo_id) return;
      try {
        const { data } = await api.get(`/photos/${cluster.representative_photo_id}`);
        if (!active) return;
        setRepUrl(data.image_base64);
        setBox(cluster.representative_face_box || null);
      } catch (_) {}
    })();
    return () => {
      active = false;
    };
  }, [cluster.id, cluster.representative_photo_id, cluster.representative_face_box]);

  return (
    <div
      className="group relative overflow-hidden border border-neutral-200 bg-white transition-all hover:-translate-y-0.5 hover:border-brand hover:shadow-lg"
      data-testid={`cluster-${cluster.id}`}
    >
      <button
        onClick={onOpen}
        className="block aspect-square w-full overflow-hidden bg-neutral-100"
      >
        {repUrl ? (
          <FaceCrop src={repUrl} box={box} />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-neutral-400">
            <Users className="h-8 w-8" />
          </div>
        )}
      </button>
      <div className="flex items-center justify-between gap-2 border-t border-neutral-100 p-3">
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold">{cluster.name}</div>
          <div className="text-xs text-neutral-500">{cluster.face_count} foto(s)</div>
        </div>
        <Button size="icon" variant="ghost" onClick={onRename} data-testid={`cluster-rename-${cluster.id}`}>
          <Pencil className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

function FaceCrop({ src, box }) {
  // Render a square crop centered on the face box using background-image + position.
  const [nat, setNat] = useState(null);
  useEffect(() => {
    const img = new Image();
    img.onload = () => setNat({ w: img.naturalWidth, h: img.naturalHeight });
    img.src = src;
  }, [src]);

  if (!nat || !box) {
    return <img src={src} alt="" className="h-full w-full object-cover" />;
  }
  // Expand box by 40% margin for nicer crop
  const margin = 0.4;
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  const size = Math.max(box.width, box.height) * (1 + margin);
  const sx = Math.max(0, cx - size / 2);
  const sy = Math.max(0, cy - size / 2);
  const sw = Math.min(nat.w - sx, size);
  const sh = Math.min(nat.h - sy, size);
  // Use background-image positioning to crop
  const bgSizeW = (nat.w / sw) * 100;
  const bgSizeH = (nat.h / sh) * 100;
  const posX = (sx / (nat.w - sw || 1)) * 100;
  const posY = (sy / (nat.h - sh || 1)) * 100;
  return (
    <div
      className="h-full w-full bg-no-repeat"
      style={{
        backgroundImage: `url(${src})`,
        backgroundSize: `${bgSizeW}% ${bgSizeH}%`,
        backgroundPosition: `${posX}% ${posY}%`,
      }}
    />
  );
}

function EmptyFaces() {
  return (
    <div className="mt-10 flex flex-col items-center gap-3 border border-dashed border-neutral-300 bg-white p-16 text-center">
      <UserPlus className="h-10 w-10 text-neutral-400" />
      <h3 className="font-heading text-lg font-semibold">Nenhuma pessoa identificada</h3>
      <p className="max-w-md text-sm text-neutral-600">
        Envie fotos com rostos em <strong>Fotos</strong>. A IA vai agrupar
        automaticamente os rostos parecidos aqui.
      </p>
    </div>
  );
}
