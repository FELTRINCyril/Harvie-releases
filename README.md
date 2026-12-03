# Harvie

Harvie télécharge les vidéos, les sons et les photos de plus de 1800 sites (YouTube, Instagram,
TikTok, X, Facebook, Reddit, Vimeo, Dailymotion...) : un lien collé, le bouton "Coller", la barre
des menus, ou les extensions Safari et Chrome. Disponible sur Mac ; la version iPhone arrive
bientôt. Sans compte, sans serveur, sans publicité, sans pisteur. Harvie ne fournit aucun
contenu.

**Site : https://feltrincyril.github.io/Harvie-releases/**

Ce dépôt sert à distribuer l'application : les fichiers `.dmg` (Mac) et bientôt `.ipa` (iPhone),
dans les Releases, et le site. Il ne contient aucune ligne du code de l'app.

## Mac

[Dernière version](https://github.com/FELTRINCyril/Harvie-releases/releases/latest), fichier
`Harvie-<version>.dmg`. Harvie exige macOS 26 ou plus récent.

1. Ouvrez le fichier `.dmg`.
2. Glissez Harvie dans le dossier Applications, puis ouvrez-le.
3. Les nouvelles versions s'installent ensuite d'elles-mêmes, quand vous quittez Harvie (Réglages >
   Général > Application).

Le moteur (yt-dlp et gallery-dl) se met à jour depuis Harvie, Réglages > Moteur.

## iPhone (bientôt)

Harvie pour iPhone ne sera pas sur l'App Store : il s'installera avec
[AltStore](https://altstore.io/) ou [SideStore](https://sidestore.io/), qui le signent avec votre
identifiant Apple (iOS 26 ou plus récent). Avec un identifiant Apple gratuit, l'app doit être
signée à nouveau tous les 7 jours : AltStore et SideStore s'en chargent.

## Retours

Les retours passent par les issues de ce dépôt :

- [Signaler un problème](https://github.com/FELTRINCyril/Harvie-releases/issues/new?template=probleme.yml)
- [Proposer une idée ou une amélioration](https://github.com/FELTRINCyril/Harvie-releases/issues/new?template=idee.yml)
- [Poser une question](https://github.com/FELTRINCyril/Harvie-releases/issues/new?template=question.yml)

**Les issues sont publiques.** N'y mettez jamais de mot de passe, de cookie ni de lien privé
(message, compte, lien de partage personnel), même dans une capture d'écran.

## Licences

Harvie utilise yt-dlp (Unlicense), gallery-dl (GPL-2.0), FFmpeg (LGPL) et Python. La liste des
composants et de leurs licences est dans l'app : Réglages > Général > Composants et licences.
Harvie pour Mac utilise aussi Sparkle (MIT) pour ses mises à jour.

Harvie n'est affilié à aucun des sites cités ni à leurs éditeurs.

## Contenu du dépôt

| Fichier | Rôle |
|---|---|
| `index.html`, `versions.html`, `assets/` | Le site (GitHub Pages, branche `main`, racine) et sa page des versions. |
| `.github/ISSUE_TEMPLATE/` | Formulaires des issues. |
| `appcast.xml` | Flux des mises à jour de Harvie pour Mac (Sparkle), écrit à chaque publication : ne pas le modifier à la main. |
| Releases | Mac : `Harvie-<version>.dmg` ; iPhone (bientôt) : `Harvie-<version>-<build>.ipa`. Notes (Markdown) dans la description de chaque release. |
