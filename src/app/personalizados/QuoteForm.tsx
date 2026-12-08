"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent, type DragEvent } from "react";
import {
  UploadCloud,
  X,
  Check,
  Copy,
  ShoppingBag,
  Sparkles,
} from "lucide-react";
import { WhatsAppIcon } from "@/components/BrandIcons";
import { EventTracker } from "@/modules/analytics/client";
import { resolveColorSwatch } from "@/lib/colors";
import { useStorefrontState } from "@/components/StorefrontState";
import styles from "./quote.module.css";

const COLOR_PRESETS = [
  "Turquesa",
  "Lima",
  "Azul-marinho",
  "Amarelo",
  "Preto",
  "Branco",
  "Dourado",
  "Roxo",
  "Rosa",
  "Vermelho",
  "Prata",
  "Arco-íris",
];

type PreviewFile = {
  id: string;
  file: File;
  url: string;
};

type Props = {
  id: string;
  stamp: string;
  signature: string;
  productSlug: string;
  productName: string;
  variant: string;
  kind: string;
  fromBag?: boolean;
  whatsappReady?: boolean;
};

function formatBrPhone(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 11);
  if (digits.length <= 2) return digits;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

export default function QuoteForm({
  id,
  stamp,
  signature,
  productSlug,
  productName,
  variant,
  kind,
  fromBag = false,
  whatsappReady = false,
}: Props) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState("");
  const [copied, setCopied] = useState(false);
  const [phone, setPhone] = useState("");
  const [color, setColor] = useState("");
  const [idea, setIdea] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [files, setFiles] = useState<PreviewFile[]>([]);
  const [dragging, setDragging] = useState(false);
  const [bagImported, setBagImported] = useState(false);
  const busy = useRef(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const { bag, clearBag } = useStorefrontState();
  const consultation = kind === "consulta";

  const applyBagToForm = () => {
    if (bag.length === 0) return;
    const summaryLines = bag.map(
      (item) => `• ${item.quantity}x ${item.name}${item.variant ? ` (${item.variant})` : ""}`
    );
    const totalQty = bag.reduce((sum, item) => sum + item.quantity, 0);
    setIdea((prev) => {
      const intro = "Peças da minha sacola de orçamento:\n" + summaryLines.join("\n");
      if (!prev.trim()) return intro;
      if (prev.includes("Peças da minha sacola de orçamento:")) return prev;
      return `${intro}\n\n${prev}`;
    });
    setQuantity(String(Math.max(1, totalQty)));
    setBagImported(true);
  };

  useEffect(() => {
    if (fromBag && bag.length > 0 && !bagImported) {
      applyBagToForm();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fromBag, bag.length, bagImported]);

  useEffect(() => {
    return () => {
      files.forEach((f) => URL.revokeObjectURL(f.url));
    };
  }, [files]);

  function addFiles(incoming: FileList | File[]) {
    const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
    const nextList: PreviewFile[] = [...files];
    let warning = "";

    for (const file of Array.from(incoming)) {
      if (!allowedTypes.has(file.type)) {
        warning = "Envie apenas imagens JPG, PNG ou WebP.";
        continue;
      }
      if (file.size > 2 * 1024 * 1024) {
        warning = "Cada imagem deve ter até 2 MB.";
        continue;
      }
      if (nextList.length >= 2) {
        warning = "Você pode anexar até duas imagens de referência.";
        break;
      }
      nextList.push({
        id: `${file.name}-${file.size}-${Date.now()}-${Math.random()}`,
        file,
        url: URL.createObjectURL(file),
      });
    }

    setFiles(nextList);
    setError(warning);
    if (fileInput.current) fileInput.current.value = "";
  }

  function removeFile(targetId: string) {
    setFiles((prev) => {
      const target = prev.find((f) => f.id === targetId);
      if (target) URL.revokeObjectURL(target.url);
      return prev.filter((f) => f.id !== targetId);
    });
    setError("");
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    if (event.dataTransfer.files?.length) {
      addFiles(event.dataTransfer.files);
    }
  }

  function togglePresetColor(name: string) {
    setColor((prev) => (prev.trim().toLowerCase() === name.toLowerCase() ? "" : name));
  }

  async function copyProtocol() {
    try {
      await navigator.clipboard.writeText(receipt);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2600);
    } catch {
      setCopied(false);
    }
  }

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current) return;
    const form = new FormData(event.currentTarget);
    form.delete("referencias");
    for (const item of files) {
      form.append("referencias", item.file);
    }
    if (files.length > 2 || files.some((item) => item.file.size > 2 * 1024 * 1024)) {
      setError("Escolha até duas imagens de até 2 MB cada.");
      return;
    }

    busy.current = true;
    setPending(true);
    setError("");
    try {
      const res = await fetch("/api/v1/quotes", { method: "POST", body: form });
      const result = await res.json();
      if (!res.ok) {
        setError(result.error || "Não foi possível enviar a solicitação.");
        return;
      }
      setReceipt(result.id);
      if (bagImported) clearBag();
    } catch {
      setError("Falha na conexão. Seus campos foram preservados. Tente enviar novamente.");
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  if (receipt) {
    return (
      <section className={styles.confirmation} role="status">
        <div className={styles.confirmBadge} aria-hidden="true">
          <Check size={24} strokeWidth={3} />
        </div>
        <h2>Solicitação recebida</h2>
        <p>A equipe vai analisar os detalhes e responder pelo contato informado.</p>
        <div className={styles.protocolBox}>
          <p>
            Seu protocolo é <strong>{receipt}</strong>.
          </p>
          <button type="button" className={styles.copyBtn} onClick={copyProtocol}>
            {copied ? <Check size={15} /> : <Copy size={15} />}
            {copied ? "Protocolo copiado!" : "Copiar protocolo"}
          </button>
        </div>
        <div className={styles.confirmActions}>
          {whatsappReady && (
            <a
              className={styles.waConfirmBtn}
              href={"/api/v1/contact?" + new URLSearchParams({ protocolo: receipt }).toString()}
            >
              <WhatsAppIcon size={17} />
              Enviar resumo pelo WhatsApp
            </a>
          )}
          <Link href="/catalogo">Voltar ao catálogo</Link>
        </div>
      </section>
    );
  }

  return (
    <form onSubmit={send} className={styles.form}>
      <EventTracker event={{ type: "quote_start", productSlug: productSlug || undefined }} />
      <input type="hidden" name="tipo" value={kind} />
      <input type="hidden" name="produto" value={productSlug} />
      <input type="hidden" name="variacao" value={variant} />
      <input type="hidden" name="protocolo" value={id} />
      <input type="hidden" name="emitido" value={stamp} />
      <input type="hidden" name="assinatura" value={signature} />

      <div className={styles.honey} aria-hidden="true">
        <label>
          Website
          <input name="website" autoComplete="off" tabIndex={-1} />
        </label>
      </div>

      {productName && (
        <p className={styles.selected}>
          Peça selecionada{" "}
          <strong>
            {productName}
            {variant ? " · " + variant : ""}
          </strong>
        </p>
      )}

      {!productName && bag.length > 0 && (
        <div className={styles.bagBanner}>
          <div className={styles.bagBannerHead}>
            <ShoppingBag size={18} aria-hidden="true" />
            <div>
              <strong>
                {bagImported
                  ? `Sacola incluída (${bag.length} ${bag.length === 1 ? "item" : "itens"})`
                  : `Você tem ${bag.length} ${bag.length === 1 ? "peça" : "peças"} na sua sacola de orçamento`}
              </strong>
              <p>
                {bagImported
                  ? "Os itens foram preenchidos na descrição abaixo — você pode complementar com qualquer detalhe extra."
                  : "Deseja incluir todas as peças salvas nesta solicitação?"}
              </p>
            </div>
          </div>
          {!bagImported && (
            <button type="button" className={styles.bagImportBtn} onClick={applyBagToForm}>
              <Sparkles size={15} aria-hidden="true" />
              Incluir peças da sacola
            </button>
          )}
        </div>
      )}

      <fieldset>
        <legend>Seu contato</legend>
        <div className={styles.grid}>
          <label>
            Nome *
            <input required autoComplete="name" maxLength={120} name="nome" placeholder="Como podemos te chamar?" />
          </label>
          <label>
            Telefone com DDD *
            <input
              required
              type="tel"
              name="telefone"
              autoComplete="tel"
              maxLength={40}
              value={phone}
              onChange={(e) => setPhone(formatBrPhone(e.target.value))}
              placeholder="(11) 99999-9999"
            />
          </label>
          <label className={styles.wide}>
            E-mail <small>(opcional)</small>
            <input
              type="email"
              maxLength={254}
              autoComplete="email"
              name="email"
              placeholder="voce@exemplo.com"
            />
          </label>
        </div>
      </fieldset>

      <fieldset>
        <legend>{consultation ? "Sua consulta" : "Detalhes da ideia"}</legend>
        <label>
          {consultation ? "O que gostaria de saber?" : "Descreva a sua ideia"} *
          <textarea
            required
            name="ideia"
            minLength={10}
            maxLength={4000}
            rows={4}
            value={idea}
            onChange={(e) => setIdea(e.target.value)}
            placeholder={
              consultation
                ? "Conte sua dúvida sobre tamanho, cor, material ou prazo."
                : "Ex.: Quero um topo de bolo ou chaveiro personalizado com nome e cores do tema..."
            }
          />
        </label>

        <div className={styles.grid}>
          <label>
            Quantidade
            <input
              type="number"
              name="quantidade"
              min={1}
              max={100000}
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
            />
          </label>
          <label>
            Data desejada
            <input type="date" name="data" />
          </label>
          <label>
            Dimensões aproximadas
            <input name="dimensoes" maxLength={140} placeholder="Ex. 12 × 8 cm" />
          </label>
          <label>
            Cor desejada
            <input
              name="cor"
              maxLength={140}
              value={color}
              onChange={(e) => setColor(e.target.value)}
              placeholder="Escolha abaixo ou digite"
            />
          </label>

          <div className={`${styles.wide} ${styles.colorPickerWrap}`}>
            <span className={styles.colorPickerLabel} id="quote-color-palette">
              Sugestões rápidas de filamento
            </span>
            <div className={styles.colorRow} role="group" aria-labelledby="quote-color-palette">
              {COLOR_PRESETS.map((preset) => {
                const sw = resolveColorSwatch(preset);
                const active = color.trim().toLowerCase() === preset.toLowerCase();
                return (
                  <button
                    key={preset}
                    type="button"
                    aria-pressed={active}
                    className={`${styles.colorChip}${active ? " " + styles.colorChipActive : ""}`}
                    onClick={() => togglePresetColor(preset)}
                  >
                    <span
                      className={`${styles.colorDot}${sw.isLight ? " " + styles.colorDotLight : ""}`}
                      style={{ background: sw.background }}
                      aria-hidden="true"
                    />
                    <span>{preset}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <label className={styles.wide}>
            Finalidade
            <input name="finalidade" maxLength={250} placeholder="Presente, decoração, evento, brinde..." />
          </label>
        </div>

        <div className={styles.uploadGroup}>
          <span className={styles.uploadTitle}>Imagens de referência <small>(opcional)</small></span>
          <div
            className={`${styles.dropzone}${dragging ? " " + styles.dropzoneActive : ""}`}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
          >
            <UploadCloud size={26} aria-hidden="true" />
            <p>
              <strong>Arraste suas imagens aqui</strong> ou{" "}
              <label className={styles.fileTrigger}>
                escolha do dispositivo
                <input
                  ref={fileInput}
                  type="file"
                  name="referencias"
                  multiple
                  accept="image/jpeg,image/png,image/webp"
                  aria-describedby="reference-help"
                  className={styles.hiddenFile}
                  onChange={(e) => {
                    if (e.target.files?.length) addFiles(e.target.files);
                  }}
                />
              </label>
            </p>
            <span className={styles.hint} id="reference-help">
              Até duas imagens JPG, PNG ou WebP de até 2 MB cada ({files.length}/2 selecionadas).
            </span>
          </div>

          {files.length > 0 && (
            <ul className={styles.previewList} aria-label="Imagens selecionadas">
              {files.map((item) => (
                <li key={item.id} className={styles.previewCard}>
                  <img src={item.url} alt={`Prévia de ${item.file.name}`} />
                  <div className={styles.previewInfo}>
                    <strong>{item.file.name}</strong>
                    <small>{Math.max(1, Math.round(item.file.size / 1024))} KB</small>
                  </div>
                  <button
                    type="button"
                    className={styles.previewRemove}
                    aria-label={`Remover imagem ${item.file.name}`}
                    onClick={() => removeFile(item.id)}
                  >
                    <X size={16} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <label>
          Outras observações
          <textarea name="observacoes" maxLength={2000} rows={2} placeholder="Algum detalhe adicional importante?" />
        </label>
      </fieldset>

      <label className={styles.check}>
        <input type="checkbox" name="privacy" required />
        <span>
          Li as{" "}
          <Link href="/privacidade" target="_blank">
            informações de privacidade
          </Link>{" "}
          e autorizo o contato sobre esta solicitação.
        </span>
      </label>
      <p className={styles.hint}>A equipe confirma os valores e a possibilidade de produção após a análise.</p>
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
      <button className={styles.submit} type="submit" disabled={pending}>
        {pending ? "Enviando…" : consultation ? "Enviar consulta" : "Solicitar orçamento"}
      </button>
    </form>
  );
}
