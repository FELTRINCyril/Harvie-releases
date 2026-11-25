# Harvie

Harvie est une app pour iPhone qui télécharge les vidéos, les sons et les photos de plus de 1800
sites (YouTube, Instagram, TikTok, X, Facebook, Reddit, Vimeo, Dailymotion...) : un lien collé,
"Partager > Harvie" depuis une autre app, Raccourcis et Siri, ou l'extension Safari. Sans compte,
sans serveur, sans publicité, sans pisteur. Harvie ne fournit aucun contenu.

**Site : https://feltrincyril.github.io/Harvie-releases/**

Ce dépôt sert à distribuer l'application : les fichiers `.ipa` (Releases) et le site. Il ne
contient aucune ligne du code de l'app.

## Télécharger

[Dernière version](https://github.com/FELTRINCyril/Harvie-releases/releases/latest), fichier
`Harvie-<version>-<build>.ipa`.

Harvie exige iOS 26 ou plus récent.

## Installer

Harvie n'est pas sur l'App Store : il s'installe avec [AltStore](https://altstore.io/) ou
[SideStore](https://sidestore.io/), qui le signent avec votre identifiant Apple.

1. Installez une fois AltStore ou SideStore sur votre iPhone, en suivant le guide de leur site.
2. Téléchargez le fichier `.ipa` de Harvie, puis ouvrez-le avec AltStore ou SideStore.
3. Pour l'onglet sur les pages : Réglages > Apps > Safari > Extensions > Harvie.

Avec un identifiant Apple gratuit, l'app doit être signée à nouveau tous les 7 jours : AltStore
et SideStore s'en chargent.

## Mises à jour

- L'app : téléchargez le fichier de la nouvelle version et ouvrez-le avec AltStore ou SideStore,
  comme la première fois.
- Le moteur (yt-dlp et gallery-dl) se met à jour depuis Harvie, Réglages > Moteur.

## Retours

Les retours passent par les issues de ce dépôt :

- [Signaler un problème](https://github.com/FELTRINCyril/Harvie-releases/issues/new?template=probleme.yml)
- [Proposer une idée ou une amélioration](https://github.com/FELTRINCyril/Harvie-releases/issues/new?template=idee.yml)
- [Poser une question](https://github.com/FELTRINCyril/Harvie-releases/issues/new?template=question.yml)

**Les issues sont publiques.** N'y mettez jamais de mot de passe, de cookie ni de lien privé
(message, compte, lien de partage personnel), même dans une capture d'écran.

## Licences

Harvie utilise yt-dlp (Unlicense), gallery-dl (GPL-2.0), FFmpeg (LGPL) et Python. La liste des
composants et de leurs licences est dans l'app : Réglages > À propos de Harvie.

Harvie n'est affilié à aucun des sites cités ni à leurs éditeurs.

## Contenu du dépôt

| Fichier | Rôle |
|---|---|
| `index.html`, `versions.html`, `assets/` | Le site (GitHub Pages, branche `main`, racine) et sa page des versions. |
| `.github/ISSUE_TEMPLATE/` | Formulaires des issues. |
| Releases | Un fichier `Harvie-<version>-<build>.ipa` par version, avec ses notes (Markdown) dans la description de la release. |
