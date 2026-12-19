import { useState } from "react";
import { blankDraft, useStudio } from "../studio";
import { PublishForm } from "../components/PublishForm";
import { UploadPanel } from "../components/UploadPanel";

export function HomePage() {
  const { draft, setDraft, pending } = useStudio();
  const [version, setVersion] = useState(0);
  const dirty =
    draft.media ||
    draft.title ||
    draft.caption ||
    draft.selected.length ||
    draft.schedule;
  return (
    <main>
      <div className="studio-heading">
        <h1>
          Nova publicação<span>.</span>
        </h1>
        {!!dirty && (
          <button
            className="manage"
            disabled={pending}
            onClick={() => {
              if (
                window.confirm("Remover o arquivo e limpar esta publicação?")
              ) {
                setDraft(blankDraft);
                setVersion((v) => v + 1);
              }
            }}
          >
            Limpar
          </button>
        )}
      </div>
      <div className="home-grid" key={version}>
        <UploadPanel />
        <PublishForm />
      </div>
    </main>
  );
}
