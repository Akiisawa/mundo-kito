"use client";
import { Heart } from "lucide-react";
import { useStorefrontState, type FavoriteItem } from "./StorefrontState";

export default function FavoriteToggle({ item }: { item: FavoriteItem }) {
  const { isFavorite, toggleFavorite } = useStorefrontState();
  const active = isFavorite(item.slug);

  return (
    <button
      type="button"
      className={`piece-fav-btn${active ? " is-active" : ""}`}
      aria-pressed={active}
      aria-label={active ? `Remover ${item.name} dos favoritos` : `Salvar ${item.name} nos favoritos`}
      title={active ? "Remover dos favoritos" : "Salvar nos favoritos"}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleFavorite(item);
      }}
    >
      <Heart size={17} fill={active ? "currentColor" : "none"} strokeWidth={2.2} />
    </button>
  );
}
