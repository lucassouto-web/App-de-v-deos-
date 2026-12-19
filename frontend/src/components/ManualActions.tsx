import { useState } from "react";
import { NETWORK_LABELS, type SocialNetwork } from "../types";
import { CopyIcon } from "./Icons";
import { NetworkIcon } from "./NetworkIcon";

const links = {
  youtube: "https://www.youtube.com/upload",
  instagram: "https://www.instagram.com/",
  tiktok: "https://www.tiktok.com/upload",
  pinterest: "https://www.pinterest.com/pin-creation-tool/",
};

interface Props {
  targets: SocialNetwork[];
  caption: string;
  title: string;
  file?: File;
  image: boolean;
}
export function ManualActions({ targets, caption, title, file, image }: Props) {
  const [notice, setNotice] = useState("");
  const [fallback, setFallback] = useState("");
  const share = file && { files: [file], title, text: caption };
  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setFallback("");
      setNotice("Copiado. Cole o texto na rede escolhida.");
    } catch {
      setFallback(text);
      setNotice("Selecione o texto abaixo para copiar.");
    }
  }
  return (
    <div className="manual-actions">
      <div className="row">
        {caption && (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => copy(caption)}
          >
            <CopyIcon />
            Copiar legenda
          </button>
        )}
        {title && (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => copy(title)}
          >
            Copiar título
          </button>
        )}
        {share && navigator.canShare?.({ files: share.files }) && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={async () => {
              try {
                await navigator.share(share);
              } catch (e) {
                if (!(e instanceof DOMException && e.name === "AbortError"))
                  setNotice("Abra a rede e selecione o arquivo original.");
              }
            }}
          >
            Compartilhar arquivo
          </button>
        )}
      </div>
      {notice && (
        <p className="hint" role="status">
          {notice}
        </p>
      )}
      {fallback && (
        <textarea
          aria-label="Texto para copiar"
          readOnly
          value={fallback}
          onFocus={(e) => e.target.select()}
        />
      )}
      {targets.map((n) => (
        <a
          key={n}
          className="manual-link"
          href={n === "tiktok" && image ? "https://www.tiktok.com/" : links[n]}
          target="_blank"
          rel="noreferrer"
        >
          <NetworkIcon network={n} size="sm" />
          Abrir {NETWORK_LABELS[n]} <span aria-hidden="true">↗</span>
        </a>
      ))}
    </div>
  );
}
