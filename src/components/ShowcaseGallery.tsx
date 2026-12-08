"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { Star, Quote, ZoomIn, X, ChevronLeft, ChevronRight, Sparkles, WandSparkles } from "lucide-react";
import type { ShowcaseProject, Testimonial } from "@/modules/settings/showcase";

export default function ShowcaseGallery({
  projects,
  testimonials,
  customEnabled,
}: {
  projects: ShowcaseProject[];
  testimonials: Testimonial[];
  customEnabled: boolean;
}) {
  const visibleProjects = projects.filter((p) => p.enabled);
  const visibleTestimonials = testimonials.filter((t) => t.enabled);
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  if (visibleProjects.length === 0 && visibleTestimonials.length === 0) return null;

  function openProject(idx: number) {
    setActiveIdx(idx);
    dialog.current?.showModal();
  }

  function closeProject() {
    dialog.current?.close();
    setActiveIdx(null);
  }

  function step(delta: number) {
    if (activeIdx === null || visibleProjects.length <= 1) return;
    setActiveIdx((activeIdx + delta + visibleProjects.length) % visibleProjects.length);
  }

  const current = activeIdx !== null ? visibleProjects[activeIdx] : null;

  return (
    <section className="wrap home-section showcase-section" aria-label="Projetos entregues e depoimentos">
      {visibleProjects.length > 0 && (
        <div className="showcase-block">
          <div className="section-heading">
            <div>
              <div className="kicker">
                <span /> GALERIA DO ATELIÊ
              </div>
              <h2>Projetos entregues</h2>
            </div>
            {customEnabled && (
              <Link className="text-link" href="/personalizados">
                Criar meu projeto sob medida
              </Link>
            )}
          </div>

          <div className="showcase-grid">
            {visibleProjects.map((proj, idx) => (
              <article key={proj.id} className="showcase-card">
                <button
                  type="button"
                  className="showcase-photo-btn"
                  aria-label={`Ampliar projeto ${proj.title}`}
                  onClick={() => openProject(idx)}
                >
                  {proj.imageUrl ? (
                    <>
                      <img className="photo-bg" src={proj.imageUrl} alt="" aria-hidden="true" loading="lazy" />
                      <img className="photo-fg" src={proj.imageUrl} alt={proj.title} loading="lazy" />
                    </>
                  ) : (
                    <Sparkles size={42} />
                  )}
                  <span className="showcase-zoom-chip" aria-hidden="true">
                    <ZoomIn size={16} />
                  </span>
                  {proj.material && <span className="showcase-mat-chip">{proj.material}</span>}
                </button>
                <div className="showcase-copy">
                  {proj.category && <small>{proj.category}</small>}
                  <h3>{proj.title}</h3>
                  {proj.caption && <p>{proj.caption}</p>}
                </div>
              </article>
            ))}
          </div>

          <dialog
            ref={dialog}
            className="zoom-dialog showcase-dialog"
            aria-label={current ? current.title : "Projeto entregue"}
            onClose={() => setActiveIdx(null)}
            onClick={(e) => {
              if (e.target === dialog.current) closeProject();
            }}
          >
            {current && (
              <div className="zoom-dialog-inner">
                <div className="zoom-dialog-top">
                  <div className="zoom-dialog-meta">
                    <strong>{current.title}</strong>
                    {visibleProjects.length > 1 && activeIdx !== null && (
                      <span className="zoom-counter">
                        {activeIdx + 1} / {visibleProjects.length}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    className="close-dialog"
                    onClick={closeProject}
                    aria-label="Fechar prévia do projeto"
                  >
                    <X />
                  </button>
                </div>

                <div className="zoom-stage">
                  {visibleProjects.length > 1 && (
                    <button
                      type="button"
                      className="zoom-nav prev"
                      aria-label="Projeto anterior"
                      onClick={() => step(-1)}
                    >
                      <ChevronLeft size={24} />
                    </button>
                  )}
                  {current.imageUrl && (
                    <img
                      key={current.id}
                      className="gallery-swap"
                      src={current.imageUrl}
                      alt={current.title}
                    />
                  )}
                  {visibleProjects.length > 1 && (
                    <button
                      type="button"
                      className="zoom-nav next"
                      aria-label="Próximo projeto"
                      onClick={() => step(1)}
                    >
                      <ChevronRight size={24} />
                    </button>
                  )}
                </div>

                <div className="showcase-dialog-caption">
                  <p>{current.caption}</p>
                  {customEnabled && (
                    <Link href="/personalizados" className="btn navy" onClick={closeProject}>
                      <WandSparkles size={16} aria-hidden="true" />
                      Quero algo parecido
                    </Link>
                  )}
                </div>
              </div>
            )}
          </dialog>
        </div>
      )}

      {visibleTestimonials.length > 0 && (
        <div className="testimonials-block">
          <div className="section-heading">
            <div>
              <div className="kicker">
                <span /> QUEM JÁ RECEBEU
              </div>
              <h2>O que nossos clientes dizem</h2>
            </div>
          </div>

          <div className="testimonial-grid">
            {visibleTestimonials.map((t) => (
              <figure key={t.id} className="testimonial-card">
                <div className="testimonial-top">
                  <div className="testimonial-stars" aria-label={`Avaliação ${t.rating} de 5 estrelas`}>
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        size={15}
                        fill={i < t.rating ? "currentColor" : "none"}
                        aria-hidden="true"
                      />
                    ))}
                  </div>
                  <Quote size={20} className="testimonial-quote-icon" aria-hidden="true" />
                </div>
                <blockquote>“{t.quote}”</blockquote>
                <figcaption>
                  <strong>{t.author}</strong>
                  <span>
                    {t.context}
                    {t.project ? ` · ${t.project}` : ""}
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
