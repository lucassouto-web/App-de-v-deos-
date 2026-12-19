import { useEffect, useState } from "react";
import { mediaMime } from "../api/client";
import { useStudio, type LocalMedia } from "../studio";
import { imageLimit, type MediaKind } from "../types";
import { PublishNavIcon, ReplaceVideoIcon, UploadVideoIcon } from "./Icons";
import { MediaPreview } from "./MediaPreview";

function PhotoIcon() {
  return (
    <svg
      aria-hidden="true"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
    >
      <rect x="3" y="4" width="18" height="16" rx="3" />
      <circle cx="9" cy="9" r="1.6" />
      <path d="m4 18 5-5 3 3 5-6 4 5" />
    </svg>
  );
}

function MediaArt({ image }: { image: boolean }) {
  return (
    <svg viewBox="0 0 190 126" className="media-art" aria-hidden="true">
      <ellipse cx="94" cy="110" rx="64" ry="6" fill="#cee7de" />
      <g transform="rotate(-14 77 70)">
        <rect
          x="31"
          y="23"
          width="87"
          height="75"
          rx="11"
          fill="white"
          stroke="#addaCA"
        />
        <rect x="37" y="29" width="75" height="63" rx="7" fill="#abdace" />
        <circle cx="54" cy="46" r="8" fill="#ff865e" />
        <path d="m37 78 20-18 28 32H44q-7 0-7-7Z" fill="#53ac92" />
      </g>
      <g transform="rotate(9 112 69)">
        <rect
          x="68"
          y="29"
          width="91"
          height="75"
          rx="12"
          fill="white"
          stroke="#add8ca"
        />
        <rect x="74" y="35" width="79" height="63" rx="8" fill="#09634a" />
        {image ? (
          <>
            <circle cx="94" cy="54" r="9" fill="#ff996f" />
            <path
              d="m74 86 23-18 11 10 19-24 26 31v5q0 8-8 8H82q-8 0-8-8Z"
              fill="#80d5b6"
            />
          </>
        ) : (
          <>
            <circle cx="114" cy="66" r="19" fill="#f3fffb" />
            <path d="M109 56v20l15-10z" fill="#087354" />
          </>
        )}
      </g>
      <path
        d="M161 13v15m-7-7h14M19 66v10m-5-5h10"
        stroke="#19a47b"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <circle cx="55" cy="9" r="3" fill="#f6764d" />
    </svg>
  );
}

async function inspect(file: File, kind: MediaKind): Promise<LocalMedia> {
  const image = kind === "image";
  const formats = image
    ? ["image/png", "image/jpeg"]
    : ["video/mp4", "video/quicktime"];
  if (!formats.includes(mediaMime(file)))
    throw new Error(
      image
        ? "Selecione uma imagem JPG ou PNG."
        : "Selecione um vídeo MP4 ou MOV.",
    );
  if (file.size > (image ? imageLimit : 64 * 1024 * 1024))
    throw new Error(`O limite é ${image ? 10 : 64} MB.`);
  if (file.size < 12) throw new Error("Arquivo vazio ou corrompido.");
  const url = URL.createObjectURL(file);
  try {
    if (image) {
      const img = new Image();
      img.src = url;
      await img.decode();
      return {
        file,
        width: img.naturalWidth,
        height: img.naturalHeight,
        duration: 0,
      };
    }
    const el = document.createElement("video");
    await new Promise<void>((resolve, reject) => {
      el.preload = "metadata";
      el.onloadedmetadata = () => resolve();
      el.onerror = () => reject();
      el.src = url;
    });
    if (!Number.isFinite(el.duration) || el.duration <= 0 || !el.videoWidth)
      throw new Error();
    return {
      file,
      duration: el.duration,
      width: el.videoWidth,
      height: el.videoHeight,
    };
  } catch {
    throw new Error(
      "Não foi possível abrir o arquivo. Verifique o formato ou selecione outro.",
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function UploadPanel() {
  const { draft, setDraft, settings, pending, setPending } = useStudio();
  const kind = draft.kind ?? settings.media;
  const image = kind === "image";
  const { media } = draft;
  const [url, setUrl] = useState("");
  const [drag, setDrag] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!media) {
      setUrl("");
      return;
    }
    const src = URL.createObjectURL(media.file);
    setUrl(src);
    return () => URL.revokeObjectURL(src);
  }, [media]);

  function change(type: MediaKind) {
    if (kind === type || pending) return;
    if (
      media &&
      !window.confirm("Remover o arquivo atual para trocar o formato?")
    )
      return;
    setDraft((d) => ({
      ...d,
      media: null,
      kind: type,
      selected: d.selected.filter((n) => type === "video" || n !== "youtube"),
    }));
    setError("");
  }
  async function choose(file?: File) {
    if (!file || pending) return;
    setPending(true);
    setError("");
    try {
      const next = await inspect(file, kind);
      setDraft((d) => ({ ...d, kind, media: next }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Arquivo inválido.");
    } finally {
      setPending(false);
    }
  }
  return (
    <section className="panel panel-studio media-panel">
      <h2 className="step-title">
        <span>01</span>Seu conteúdo
      </h2>
      <div className="media-toggle" role="group" aria-label="Tipo de conteúdo">
        <button
          disabled={pending}
          aria-pressed={!image}
          onClick={() => change("video")}
        >
          <PublishNavIcon /> Vídeo
        </button>
        <button
          disabled={pending}
          aria-pressed={image}
          onClick={() => change("image")}
        >
          <PhotoIcon /> Imagem
        </button>
      </div>
      {media && url && (
        <MediaPreview
          key={url}
          src={url}
          fileName={media.file.name}
          size={media.file.size}
          duration={media.duration}
          image={image}
        />
      )}
      <label
        className={`dropzone${media ? " dropzone-compact" : ""}${drag ? " dragging" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          void choose(e.dataTransfer.files[0]);
        }}
      >
        <input
          type="file"
          disabled={pending}
          aria-label={image ? "Selecionar imagem" : "Selecionar vídeo"}
          accept={
            image
              ? "image/jpeg,image/png,.jpg,.jpeg,.png"
              : "video/mp4,video/quicktime,.mp4,.mov"
          }
          onChange={(e) => {
            void choose(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        {media ? (
          <span className="dropzone-compact-inner">
            <ReplaceVideoIcon /> Trocar arquivo
          </span>
        ) : (
          <div className="dropzone-inner">
            <MediaArt image={image} />
            <strong>
              {drag
                ? "Solte o arquivo aqui"
                : image
                  ? "Adicione uma imagem"
                  : "Adicione um vídeo"}
            </strong>
            <p>{image ? "JPG ou PNG · até 10 MB" : "MP4 ou MOV · até 64 MB"}</p>
            <span className="btn btn-secondary">
              <UploadVideoIcon />
              Selecionar arquivo
            </span>
            <small>ou arraste e solte aqui</small>
          </div>
        )}
      </label>
      {error && (
        <p className="toast error" role="alert">
          {error}
        </p>
      )}
      {media && (
        <div className="row media-info">
          <span>
            {media.width} × {media.height} px ·{" "}
            {media.width === media.height
              ? "Quadrado"
              : media.width > media.height
                ? "Horizontal"
                : "Vertical"}
          </span>
          <button
            disabled={pending}
            className="manage"
            onClick={() => {
              setDraft((d) => ({ ...d, media: null }));
              setError("");
            }}
          >
            Remover
          </button>
        </div>
      )}
    </section>
  );
}
