# NextGame — Le projet

## Pourquoi

NextGame remplace un classeur Excel (« Gaming list.xlsm ») qui gérait un backlog de jeux vidéo :
deux listes (possédés, non possédés) classées à la main, un classement final calculé, des
filtres, des métadonnées récupérées par Power Query (Metascore via RAWG, durées via
HowLongToBeat) et une liste des jeux terminés avec une note personnelle.

L'Excel était fragile (formules, requêtes locales, saisie libre incohérente). NextGame garde le
même fonctionnement, mais dans une application de bureau fiable.

## Objectifs

- Local et hors ligne : pas de compte, pas de cloud, pas de télémétrie. Seuls les
  enrichissements de métadonnées appellent Internet, à la demande.
- Léger et multiplateforme (Tauri).
- Facile à maintenir et à faire évoluer.

## Fonctionnalités v1

- Deux listes, possédés et non possédés, ordonnées par glisser-déposer.
- Classement final automatique (voir [ranking-rules.md](./ranking-rules.md)).
- Fiche de jeu : plateforme, source, genres, modes de jeu, statut de progression, état de
  sortie, Metascore, trois durées HLTB, note personnelle, temps passé, notes.
- Jeux terminés et abandonnés masqués du classement, affichables à la demande.
- Filtres sur la source, le statut, l'état de sortie, la plateforme, le Metascore, le mode de
  jeu et le genre.
- Listes de plateformes, sources et genres paramétrables (ajout, renommage, archivage).
- Enrichissement des métadonnées : RAWG (recherche et ajout des jeux), IGDB (complément
  optionnel, à la demande). Les durées HowLongToBeat se saisissent à la main : le site n'a pas
  d'API utilisable.
- Sauvegardes JSON : export, import, sauvegardes automatiques avant les opérations à risque.

Hors v1 : import du classeur Excel, synchronisation cloud, comptes, import automatique depuis
Steam ou autres boutiques, application mobile.

## Philosophie

> « Aussi simple que possible, mais prêt à évoluer. »

C'est un projet personnel. Priorités : maintenabilité, clarté, évolution incrémentale, et un
classement à l'épreuve des balles. Pas d'architecture d'entreprise ni d'optimisation prématurée.

## Documents de référence

- [domain-model.md](./domain-model.md) — le modèle de données, seule source.
- [ranking-rules.md](./ranking-rules.md) — l'algorithme de classement.
- [architecture.md](./architecture.md) — couches et exécution dans Tauri.
- [coding-standards.md](./coding-standards.md) et [git.md](./git.md) — conventions.
