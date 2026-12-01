import React, { useCallback, useRef, useState } from "react";
import { FiMap, FiRefreshCw, FiTrash2, FiUpload } from "react-icons/fi";

import api from "../../services/api";
import { useToast } from "../../hooks/toast";
import type { AttractionTrailFields, TrailSummary } from "../../types/Attraction";
import {
  TRAIL_FILE_ACCEPT,
  TRAIL_FILE_MAX_SIZE_MB,
  formatTrailDistance,
  hasTrailFile,
  isTrailGeoJson,
  isTrailSummary,
  trailErrorMessage,
  apiErrorMessage,
  validateTrailFile,
} from "../../utils/trail";
import TrailPreviewMap from "./TrailPreviewMap";
import {
  ActionButton,
  Actions,
  Container,
  ErrorText,
  FileBox,
  Hint,
  Summary,
} from "./styles";

interface AttractionTrailFileProps {
  attractionId?: string;
  initialData?: AttractionTrailFields | null;
  /** Preenche distância e elevação da ficha com o resumo do traçado. */
  onApplySummary?: (summary: TrailSummary) => void;
}

function pickTrailFields(
  data?: AttractionTrailFields | null
): AttractionTrailFields {
  return {
    trailFile: data?.trailFile ?? null,
    trailFileName: data?.trailFileName ?? null,
    trailFileType: data?.trailFileType ?? null,
    trailFileUrl: data?.trailFileUrl ?? null,
    trailSummary: data?.trailSummary ?? null,
    trailGeoJson: data?.trailGeoJson ?? null,
    trailUpdatedAt: data?.trailUpdatedAt ?? null,
  };
}

const AttractionTrailFile: React.FC<AttractionTrailFileProps> = ({
  attractionId,
  initialData,
  onApplySummary,
}) => {
  const { addToast } = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const [trail, setTrail] = useState<AttractionTrailFields>(() =>
    pickTrailFields(initialData)
  );
  const [busy, setBusy] = useState<"upload" | "remove" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const upload = useCallback(
    async (file: File) => {
      if (!attractionId) return;
      const validationError = validateTrailFile(file);
      if (validationError) {
        setError(validationError);
        return;
      }

      setError(null);
      setBusy("upload");
      try {
        const formData = new FormData();
        formData.append("file", file);
        const response = await api.put(
          `/attractions/${attractionId}/trail-file`,
          formData,
          { headers: { "Content-Type": "multipart/form-data" } }
        );
        setTrail(pickTrailFields(response.data));
        addToast({
          type: "success",
          title: "Trilha enviada!",
          description: "O traçado da trilha foi salvo na atração.",
        });
      } catch (err) {
        setError(trailErrorMessage(err));
      } finally {
        setBusy(null);
        if (inputRef.current) inputRef.current.value = "";
      }
    },
    [attractionId, addToast]
  );

  const remove = useCallback(async () => {
    if (!attractionId) return;
    if (!window.confirm("Remover o arquivo da trilha desta atração?")) return;

    setError(null);
    setBusy("remove");
    try {
      await api.delete(`/attractions/${attractionId}/trail-file`);
      setTrail(pickTrailFields(null));
      addToast({
        type: "success",
        title: "Trilha removida",
        description: "O arquivo da trilha foi removido da atração.",
      });
    } catch (err) {
      setError(apiErrorMessage(err) || "Erro ao remover o arquivo da trilha");
    } finally {
      setBusy(null);
    }
  }, [attractionId, addToast]);

  if (!attractionId) {
    return (
      <Hint>
        Salve a atração primeiro. Depois, na edição, você poderá enviar o
        arquivo KMZ/KML com o traçado da trilha.
      </Hint>
    );
  }

  const summary = isTrailSummary(trail.trailSummary)
    ? trail.trailSummary
    : null;
  const geoJson = isTrailGeoJson(trail.trailGeoJson)
    ? trail.trailGeoJson
    : null;
  const hasFile = hasTrailFile(trail);

  return (
    <Container>
      <input
        ref={inputRef}
        type="file"
        accept={TRAIL_FILE_ACCEPT}
        style={{ display: "none" }}
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void upload(file);
        }}
      />

      {hasFile ? (
        <FileBox>
          <div>
            <a href={trail.trailFileUrl as string} target="_blank" rel="noreferrer">
              {trail.trailFileName || `trilha.${trail.trailFileType || "kmz"}`}
            </a>
            <small>
              {(trail.trailFileType || "").toUpperCase()}
              {trail.trailUpdatedAt
                ? ` · enviado em ${new Date(
                    trail.trailUpdatedAt
                  ).toLocaleString("pt-BR")}`
                : ""}
            </small>
          </div>
          <Actions>
            <ActionButton
              type="button"
              $variant="ghost"
              disabled={busy !== null}
              onClick={() => inputRef.current?.click()}
            >
              <FiRefreshCw size={16} />
              {busy === "upload" ? "Enviando..." : "Substituir"}
            </ActionButton>
            <ActionButton
              type="button"
              $variant="danger"
              disabled={busy !== null}
              onClick={() => void remove()}
            >
              <FiTrash2 size={16} />
              {busy === "remove" ? "Removendo..." : "Remover"}
            </ActionButton>
          </Actions>
        </FileBox>
      ) : (
        <>
          <Hint>
            Envie o arquivo .kmz ou .kml exportado do Google Earth, Wikiloc ou
            outro app de GPS (até {TRAIL_FILE_MAX_SIZE_MB}MB). O arquivo é salvo
            na hora, sem precisar clicar em "Atualizar Atração".
          </Hint>
          <Actions>
            <ActionButton
              type="button"
              disabled={busy !== null}
              onClick={() => inputRef.current?.click()}
            >
              <FiUpload size={16} />
              {busy === "upload" ? "Enviando..." : "Selecionar arquivo da trilha"}
            </ActionButton>
          </Actions>
        </>
      )}

      {error ? <ErrorText role="alert">{error}</ErrorText> : null}

      {hasFile && summary ? (
        <Summary>
          <li>
            <strong>{formatTrailDistance(summary.distanceMeters)}</strong>
            distância
          </li>
          {summary.elevationGainMeters != null ? (
            <li>
              <strong>{Math.round(summary.elevationGainMeters)} m</strong>
              ganho de elevação
            </li>
          ) : null}
          <li>
            <strong>{summary.trackCount}</strong>
            {summary.trackCount === 1 ? "traçado" : "traçados"}
          </li>
          {summary.waypointCount > 0 ? (
            <li>
              <strong>{summary.waypointCount}</strong>
              {summary.waypointCount === 1 ? "marcador" : "marcadores"}
            </li>
          ) : null}
        </Summary>
      ) : null}

      {hasFile && summary && onApplySummary ? (
        <Actions>
          <ActionButton
            type="button"
            $variant="ghost"
            onClick={() => onApplySummary(summary)}
          >
            <FiMap size={16} />
            Usar distância e elevação da trilha na ficha
          </ActionButton>
        </Actions>
      ) : null}

      {hasFile && geoJson && geoJson.features.length > 0 ? (
        <TrailPreviewMap geoJson={geoJson} />
      ) : null}
    </Container>
  );
};

export default AttractionTrailFile;
