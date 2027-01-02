<!-- SPDX-License-Identifier: Apache-2.0 -->
<!-- Copyright 2026 Masanobu Koga -->
# Manuel d’utilisation de GammaDelta

Simulateur de commande robuste

<!-- BEGIN:version -->
**Version 0.79.0** (2027-01-02)
<!-- END:version -->

Masanobu Koga, Kyushu Institute of Technology

<!-- BEGIN:langs -->
[日本語](manual.ja.md) | [English](manual.en.md) | [中文（简体）](manual.zh.md) | [한국어](manual.ko.md) | [ไทย](manual.th.md) | Français | [Deutsch](manual.de.md) | [Español](manual.es.md) | [Português](manual.pt.md) | [Русский](manual.ru.md)
<!-- END:langs -->

> Ce manuel est celui qu’ouvre le bouton **Aide** du simulateur. Les noms de l’écran sont ceux qu’affiche la page en français. Les captures d’écran ne figurent que dans la version affichée sur GitHub.

## Sommaire

<!-- BEGIN:toc -->
- [1. Introduction](#1-introduction)
  - [1.1 Qu’est-ce que GammaDelta](#11-quest-ce-que-gammadelta)
  - [1.2 Environnement](#12-environnement)
  - [1.3 Écriture des noms](#13-écriture-des-noms)
- [2. Démarrage rapide](#2-démarrage-rapide)
- [3. L’écran](#3-lécran)
  - [3.1 L’en-tête et la barre de menus](#31-len-tête-et-la-barre-de-menus)
  - [3.2 Les réglages](#32-les-réglages)
  - [3.3 Les panneaux](#33-les-panneaux)
  - [3.4 Déplacer les panneaux et changer leur taille](#34-déplacer-les-panneaux-et-changer-leur-taille)
- [4. Régler le système](#4-régler-le-système)
  - [4.1 Les procédés d’exemple](#41-les-procédés-dexemple)
  - [4.2 Saisir son propre procédé](#42-saisir-son-propre-procédé)
  - [4.3 Le correcteur](#43-le-correcteur)
  - [4.4 Consigne, perturbation, bruit, saturation et instant final](#44-consigne-perturbation-bruit-saturation-et-instant-final)
  - [4.5 Incertitude du procédé](#45-incertitude-du-procédé)
  - [4.6 Variations du procédé (simulation)](#46-variations-du-procédé-simulation)
  - [4.7 Cahier des charges](#47-cahier-des-charges)
  - [4.8 Polynôme intervalle](#48-polynôme-intervalle)
  - [4.9 Paramètres incertains](#49-paramètres-incertains)
- [5. Lire les panneaux](#5-lire-les-panneaux)
  - [5.1 Schéma-bloc](#51-schéma-bloc)
  - [5.2 Réponses temporelles](#52-réponses-temporelles)
  - [5.3 Sensibilité et sensibilité complémentaire](#53-sensibilité-et-sensibilité-complémentaire)
  - [5.4 Boucle ouverte : diagramme de Bode et diagramme de Nyquist](#54-boucle-ouverte--diagramme-de-bode-et-diagramme-de-nyquist)
  - [5.5 Modèles : représentation d’état et fonctions de transfert](#55-modèles--représentation-détat-et-fonctions-de-transfert)
  - [5.6 Évaluation des performances](#56-évaluation-des-performances)
  - [5.7 Normes et valeurs singulières](#57-normes-et-valeurs-singulières)
- [6. Analyser la robustesse](#6-analyser-la-robustesse)
  - [6.1 Stabilité robuste](#61-stabilité-robuste)
  - [6.2 Performance robuste et limites](#62-performance-robuste-et-limites)
  - [6.3 Plusieurs entrées et sorties](#63-plusieurs-entrées-et-sorties)
  - [6.4 Polynôme intervalle et théorème de Kharitonov](#64-polynôme-intervalle-et-théorème-de-kharitonov)
  - [6.5 Incertitude structurée et μ](#65-incertitude-structurée-et-μ)
- [7. Concevoir une commande robuste](#7-concevoir-une-commande-robuste)
  - [7.1 Façonnage de boucle classique](#71-façonnage-de-boucle-classique)
  - [7.2 Conception H∞](#72-conception-h)
  - [7.3 Sensibilité mixte](#73-sensibilité-mixte)
  - [7.4 Façonnage de boucle H∞](#74-façonnage-de-boucle-h)
  - [7.5 Deux degrés de liberté](#75-deux-degrés-de-liberté)
  - [7.6 Verdicts du cahier des charges](#76-verdicts-du-cahier-des-charges)
  - [7.7 Comparaison des conceptions](#77-comparaison-des-conceptions)
  - [7.8 Réduction de modèle](#78-réduction-de-modèle)
  - [7.9 Commande numérique](#79-commande-numérique)
  - [7.10 Itération D–K](#710-itération-dk)
  - [7.11 Inégalités matricielles linéaires (LMI)](#711-inégalités-matricielles-linéaires-lmi)
  - [7.12 Analyse par LMI](#712-analyse-par-lmi)
  - [7.13 Conception par LMI](#713-conception-par-lmi)
  - [7.14 Commande H2 et filtre de Kalman](#714-commande-h2-et-filtre-de-kalman)
  - [7.15 LQG et recouvrement du transfert de boucle](#715-lqg-et-recouvrement-du-transfert-de-boucle)
  - [7.16 Séquencement de gain et LPV](#716-séquencement-de-gain-et-lpv)
  - [7.17 Réduction du correcteur](#717-réduction-du-correcteur)
  - [7.18 Commande échantillonnée](#718-commande-échantillonnée)
  - [7.19 Comparaison des conceptions robustes](#719-comparaison-des-conceptions-robustes)
- [8. Écrire les entrées : résumé](#8-écrire-les-entrées--résumé)
- [9. Exercices](#9-exercices)
  - [9.1 Exercices d’autoévaluation](#91-exercices-dautoévaluation)
  - [9.2 Exercices de conception](#92-exercices-de-conception)
- [10. Enregistrer, partager et exporter](#10-enregistrer-partager-et-exporter)
- [11. Le livre](#11-le-livre)
<!-- END:toc -->

## 1. Introduction

### 1.1 Qu’est-ce que GammaDelta

GammaDelta (γΔ : la borne γ de la norme H∞ et l’incertitude Δ) est un simulateur de commande robuste qui fonctionne dans un navigateur. Une boucle de rétroaction formée d’un procédé G et d’un correcteur K est analysée vis-à-vis de tout un ensemble de procédés plutôt que d’un seul modèle :

L = GK,　S = (I + L)⁻¹,　T = L(I + L)⁻¹

Vous choisissez un procédé (un exemple, ou vos propres matrices ou fonctions de transfert), décrivez son incertitude (plages de ses paramètres et retard pur, couvertes par une pondération W_I) et concevez un correcteur : PID, façonnage de boucle classique, sensibilité mixte H∞, façonnage de boucle H∞, ou découpleur pour plusieurs boucles. Les panneaux montrent les fonctions de sensibilité face à leurs pondérations, la stabilité robuste par le théorème du petit gain, la performance robuste et ses limites, les normes et valeurs singulières, le théorème de Kharitonov pour les polynômes intervalles, la comparaison des conceptions, la réduction de modèle et la commande numérique. Les exercices de conception donnent à chaque étudiant son propre exercice et notent la conception.

Il a été conçu pour les cours de commande robuste et pour le livre *Hands-On Robust Control*. C’est la troisième application d’une même famille, après SigmaOmega (commande classique) et LambdaPhi (commande moderne), et il s’utilise de la même façon.

### 1.2 Environnement

Un seul fichier HTML, dans un Chrome, Edge, Firefox ou Safari récent ; rien à installer. Tous les calculs se font dans le navigateur et les réglages ne sont envoyés nulle part. Les formules (équations d’état et fonctions de transfert des panneaux, formules de la carte « Correcteur ») sont composées par MathJax, chargé depuis Internet ; sans connexion, elles s’affichent en texte brut. Un lien de l’édition Web du livre ouvre GammaDelta avec les réglages de son exemple ou de son problème.

### 1.3 Écriture des noms

Les noms affichés à l’écran sont écrits en **gras**. Un élément d’une section des réglages s’écrit « section › élément » (par exemple **Incertitude du procédé › Créer un ensemble de procédés**), et un élément d’un menu « menu › élément » (par exemple **Fichier › Copier le lien**).

## 2. Démarrage rapide

1. Ouvrez GammaDelta. Le procédé est le **Système à deux inerties (vitesse du moteur)** : un moteur et une charge reliés par un arbre élastique, avec une résonance. Le correcteur est la **Sensibilité mixte H∞** avec les pondérations par défaut ; les panneaux montrent le **Schéma-bloc**, la **Réponse temporelle de la sortie**, le **Diagramme de Bode de la sensibilité et de la sensibilité complémentaire**, le **Diagramme de Bode de la boucle ouverte** et l’**Évaluation des performances**.
2. Dans **Système**, choisissez **Incertitude du procédé**, cochez **Créer un ensemble de procédés** et appuyez sur **Ajuster la pondération à l’ensemble**. L’inertie de la charge varie maintenant de la moitié au double de sa valeur, et la pondération W_I couvre les erreurs relatives de l’ensemble.
3. Dans **Analyse et conception**, choisissez **Stabilité robuste** : il montre ‖W_I T‖∞, le verdict du théorème du petit gain et si chaque procédé de l’ensemble donne une boucle stable.
4. Dans **Système › Correcteur**, modifiez la bande passante ω_B de W_S et regardez |S|, |T| et les réponses changer ; ou choisissez un autre type de correcteur et comparez les conceptions (7.7).
5. **Fichier › Copier le lien** donne un lien qui ouvre ces réglages.

<!-- shot: overview -->
![Le premier écran](img/overview.fr.png)

## 3. L’écran

### 3.1 L’en-tête et la barre de menus

L’en-tête contient le nom, la langue (日本語, English, 中文（简体）, 한국어, ไทย, Français, Deutsch, Español, Português, Русский ; les réglages restent tels quels, et ce manuel est écrit dans chacune d’elles) et la version, qui ouvre l’historique des versions. La barre de menus contient ces menus :

| Menu | Rôle |
|---|---|
| **Fichier** | **Ouvrir un fichier** (réglages enregistrés auparavant), **Enregistrer dans un fichier** (les réglages dans un fichier JSON), **Copier le lien** (un lien avec les réglages dans son adresse), **Valeurs par défaut** et **Exporter les résultats** (10) |
| **Graphiques** | Les panneaux de graphiques et de modèles, en cinq groupes : **Système de commande**, **Procédé**, **Correcteur**, **Sensibilité et sensibilité complémentaire** et **Boucle ouverte** (3.3). La liste reste ouverte et l’on peut en choisir autant que l’on veut. Dans les groupes Procédé, Correcteur et Sensibilité et sensibilité complémentaire, les éléments omettent les mots du titre (**Représentation d’état**, **Fonction de transfert**, **Diagramme de Bode**, …) ; le titre du panneau et l’infobulle de l’élément donnent son nom complet |
| **Système** | La section des réglages affichée (3.2) : **Procédé**, **Incertitude du procédé**, **Variations du procédé (simulation)**, **Paramètres incertains**, **Correcteur**, **Consigne**, **Perturbation**, **Bruit de mesure**, **Saturation de l’actionneur**, **Cahier des charges**, **Polynôme intervalle** |
| **Analyse et conception** | Les panneaux d’analyse et de conception, sous des thèmes numérotés placés côte à côte : 1. Analyse de la robustesse: **Normes et valeurs singulières**, **Stabilité robuste**, **Performance robuste et limites**, **Polynôme intervalle et théorème de Kharitonov**; 2. Commande H∞: **Conception H∞**, **Conception par sensibilité mixte**, **Façonnage de boucle H∞**; 3. Incertitude structurée et μ: **Structure de l’incertitude**, **Plan des paramètres**, **Valeur singulière structurée μ**, **Itération D–K**; 4. Inégalités matricielles linéaires: **Inégalités matricielles linéaires (LMI)**, **Analyse par LMI**, **Conception par LMI**; 5. Commande H2, LQG et LPV: **Commande H2 et filtre de Kalman**, **LQG et recouvrement du transfert de boucle**, **Séquencement de gain et LPV**; 6. Réduction de modèle et commande numérique: **Réduction de modèle**, **Commande numérique**, **Réduction du correcteur**, **Commande échantillonnée**; 7. Évaluation et comparaison: **Verdicts du cahier des charges**, **Évaluation des performances**, **Comparaison des conceptions**, **Comparaison des conceptions robustes** |
| **Exercices** | Les exercices d’autoévaluation et les exercices de conception, groupés par thème dans l’ordre des chapitres du livre (9) |
| **Affichage** | Les panneaux en **1 colonne**, **2 colonnes** ou **Côte à côte** ; **Réinitialiser la disposition** (3.4) ; **Rouvrir les fenêtres séparées** (si certaines étaient ouvertes) |
| **Aide** | Ce manuel (**⧉** l’ouvre dans une fenêtre séparée) |

Sur un téléphone, la page montre soit les réglages, soit les panneaux, au choix des deux boutons d’une barre en bas de l’écran.

### 3.2 Les réglages

Le panneau des réglages, à gauche, montre une section à la fois, choisie dans **Système** ; un clic sur une partie du schéma-bloc montre la section de son réglage. **≪** au-dessus le replie en un bouton étroit (**≫** le réaffiche), **⇔** l’élargit à la moitié de la fenêtre, et son bord droit peut être tiré. **⧉** en haut à droite d’une section l’ouvre dans une fenêtre séparée.

Chaque modification relance aussitôt le calcul et redessine tous les panneaux. Un nombre est pris en compte un instant après la dernière touche ; une valeur hors de sa plage est signalée en quittant le champ et n’est pas utilisée. Une matrice ou une expression illisible est signalée avec son message, et la dernière valeur sans erreur est conservée.

### 3.3 Les panneaux

Les panneaux de droite se choisissent dans **Graphiques** et **Analyse et conception** :

| Groupe | Panneaux |
|---|---|
| **Système de commande** | **Schéma-bloc** (5.1), **Réponse temporelle de la sortie**, **Réponse temporelle de l’entrée** (5.2) |
| **Procédé** | **Représentation d’état du procédé**, **Fonction de transfert du procédé** (5.5), **Ensemble de procédés et pondération** (4.5), **Représentation d’état du procédé généralisé** (5.5) |
| **Correcteur** | **Représentation d’état du correcteur**, **Fonction de transfert du correcteur** (5.5) |
| **Sensibilité et sensibilité complémentaire** | **Diagramme de Bode de la sensibilité et de la sensibilité complémentaire** (5.3), **Fonctions de transfert de S et T**, **Fonctions de transfert des pondérations** (5.5) |
| **Boucle ouverte** | **Diagramme de Bode de la boucle ouverte**, **Diagramme de Nyquist** (5.4) |
| Analyse et conception | les panneaux des chapitres 5 à 7 |

Un panneau que les réglages n’utilisent pas (par exemple **Façonnage de boucle H∞** avec un correcteur PID) le signale. Les panneaux **Exercice d’autoévaluation** et **Exercice de conception** viennent du menu **Exercices**.

### 3.4 Déplacer les panneaux et changer leur taille

Chaque panneau a des boutons en haut : **⠿** (en haut à gauche) le déplace (tirez-le vers une autre rangée, à côté d’un autre panneau ou entre deux rangées ; ou utilisez les flèches), **⧉** l’ouvre dans une fenêtre séparée, **⇤** le place sous le panneau des réglages (**⇥** le ramène), et **×** le masque (réaffichez-le depuis son menu). Le bord inférieur d’un panneau règle sa hauteur, et la limite entre deux panneaux côte à côte partage leurs largeurs ; un double-clic revient à la première taille. La disposition est gardée dans le navigateur ; **Affichage › Réinitialiser la disposition** ramène la première.

## 4. Régler le système

### 4.1 Les procédés d’exemple

**Procédé › Modèle** choisit l’un de ces procédés. Sous le choix, un croquis montre le procédé avec les symboles de ses paramètres, son entrée $u$ (en rouge) et sa sortie $y$ (en bleu) ; ses paramètres suivent, avec leurs unités pour un modèle physique. Pour un modèle physique (les systèmes à deux inerties, le système masse-ressort-amortisseur, la colonne de distillation et le système à quatre réservoirs), la carte liste ensuite ses **États** (symbole, signification, unité, dans l’ordre de sa représentation d’état) et son **État initial** $x(0)$, une entrée par état : les réponses temporelles ajoutent la réponse libre de la boucle depuis $x(0)$ (le correcteur partant de 0) aux réponses aux signaux ; les mesures du cahier des charges restent celles de l’échelon depuis le repos. Pour les autres procédés (le premier ordre, le premier ordre avec un zéro instable, le système du premier ordre instable et les procédés saisis), la carte a un **État initial** pour chaque état de la représentation d’état du procédé : les états des matrices saisies, ou de la réalisation de la fonction de transfert que montre le panneau **Représentation d’état du procédé**.

| Procédé | Ce qu’il montre |
|---|---|
| **Système à deux inerties (vitesse du moteur)** | Un moteur et une charge reliés par un arbre élastique (inerties, raideur et amortissement de l’arbre, frottement) ; la vitesse du moteur est mesurée. La résonance de l’arbre est l’exemple suivi tout au long du livre |
| **Système à deux inerties (vitesse de la charge)** | Le même système avec la vitesse de la charge mesurée : plus difficile à commander, car l’arbre se trouve entre l’entrée et la sortie |
| **Premier ordre** | K/(Ts + 1) : le procédé le plus simple, avec un retard pur donné dans **Incertitude du procédé** |
| **Masse-ressort-amortisseur** | Une résonance peu amortie (masse, amortissement, raideur) |
| **Premier ordre avec un zéro instable** | Un zéro dans le demi-plan droit, qui limite la bande passante (6.2) |
| **Système du premier ordre instable** | Un pôle instable avec un retard d’actionneur, qui demande une bande passante supérieure (6.2) |
| **Colonne de distillation (2 × 2)** | Un procédé dont le gain varie fortement avec la direction de l’entrée (6.3) |
| **Système à quatre réservoirs (2 × 2)** | Le système à quatre réservoirs linéarisé (sections, constantes des pompes, répartitions des vannes) |

### 4.2 Saisir son propre procédé

**Procédé › Modèle** propose aussi **Représentation d’état (saisie)** et **Fonction de transfert (saisie)** :

- **Représentation d’état (saisie)** : les matrices A, B, C, D écrites comme dans MATLAB, les lignes séparées par ; ou un saut de ligne : `[0 1; -10 -2]`. `D = 0` est la matrice nulle.
- **Fonction de transfert (saisie)** : chaque élément est une expression en s, comme `10/(s^2 + 2 s + 10)` ou `1/(s + 1)(0.5 s + 1)` (un produit peut s’écrire sans *, et il est prioritaire sur /). Plusieurs éléments forment une matrice, les éléments séparés par des virgules et les lignes par ; : `[12.8/(16.7 s + 1), -18.9/(21 s + 1); 6.6/(10.9 s + 1), -19.4/(14.4 s + 1)]`. Chaque élément est mis sous forme irréductible.

Le procédé a autant d’entrées que de sorties (au plus 4) et au plus 20 états, et chaque élément est propre. Un texte est lu en quittant le champ. Un procédé saisi n’a pas de paramètres : son ensemble de procédés ne contient que son retard pur, et aucun paramètre ne peut varier.

### 4.3 Le correcteur

**Correcteur › Nature** choisit le correcteur K (u = K e, e = r − y) :

| Nature | Réglages |
|---|---|
| **Correcteur PID** | **Gain proportionnel** K_P, **Gain intégral** K_I, **Gain dérivé** K_D et **Filtre de la dérivée** τ. Avec plusieurs boucles, un PID par boucle, son signe tiré de G(0) |
| **Sensibilité mixte H∞** | Les pondérations W_S (**Bande passante de S** ω_B, **Facteur de pente de W_S** M, **Borne de \|S\| aux basses fréquences** A), W_T (**Bande passante de T** ω_T, les bornes M_T et A_T de \|T\|) et W_u (**Pondération sur u**), et **γ / γ_opt** : le correcteur est construit pour un γ un peu au-dessus du plus petit γ_opt (7.2, 7.3) |
| **Découpleur G(0)⁻¹ avec PID** | Pour plusieurs boucles : G(0)⁻¹ suivi du même PID sur chaque boucle (6.3) |
| **Façonnage de boucle (gain, PI, avance, coupe-bande, filtre)** | K(s) = k · (s + ω_I)/s · avance ou retard · coupe-bande · filtre passe-bas ; une fréquence nulle supprime l’élément (7.1) |
| **Façonnage de boucle H∞ (Glover–McFarlane)** | Le compensateur du façonnage de boucle est la pondération de façonnage W₁, et le correcteur K∞ qui stabilise G W₁ de façon robuste est placé après lui, K = W₁ K∞ ; **γ / γ_min**. Avec plusieurs boucles, **Plusieurs boucles : W₁ contient G(0)⁻¹** aligne les boucles aux basses fréquences (7.4) |

Chaque fonction de transfert de la carte, K(s) (ou la pondération de façonnage W₁(s), ou le PID C(s) de chaque boucle avec le découpleur), W_S(s), W_T(s), W_u et F(s), est dans son propre cadre, sa formule juste avant ses paramètres, et les onglets sous **Nature** (K(s), W₁(s) ou C(s), γ, W_S(s), W_T(s), W_u, F(s)) choisissent le cadre affiché (les flèches passent de l’un à l’autre) ; un nouveau type de correcteur montre son premier onglet, le correcteur lui-même. Le cadre **Conception H∞** (onglet γ) contient γ / γ_opt ou γ / γ_min. Hormis la conception H∞, les pondérations ne servent qu’à évaluer les performances (panneaux de S et T, performance robuste). Le **Préfiltre de la consigne F(s)** = 1/(s/ω_F + 1)ⁿ (sa **Bande passante du préfiltre** et son **Ordre du préfiltre** ; ω_F = 0 : aucun) donne à tout correcteur un second degré de liberté (7.5).

### 4.4 Consigne, perturbation, bruit, saturation et instant final

- **Consigne** : la consigne r₁ des réponses temporelles, un **Échelon**, une **Rampe** ou une **Sinusoïde**, avec son **Amplitude** (et la **Pulsation ω (rad/s)** d’une sinusoïde), ou **Aucune (réponse libre)** : r = 0, de sorte que les réponses temporelles ne montrent que la réponse depuis l’**État initial** du procédé (4.1), avec la perturbation et le bruit s’il y en a. r dans le schéma-bloc ouvre cette section.
- **Perturbation** : aucune, un échelon ou une sinusoïde, ajoutée **À l’entrée du procédé (u + d)** ou **À la sortie du procédé (y + d)**, sur une voie d’un procédé multivariable, à partir de l’**Instant de début t₀ (s)**. Le schéma-bloc la dessine quand son amplitude n’est pas nulle.
- **Bruit de mesure** : son **Écart type σ (0 : aucun)**, ajouté à chaque sortie mesurée (e = r − (y + n)) ; nombres pseudo-aléatoires normaux, identiques à chaque fois.
- **Saturation de l’actionneur** : **Limiter chaque entrée à |u| ≤ u_max** avec la **Plus grande entrée u_max**. Chaque entrée calculée par le correcteur est limitée avant d’entrer dans le procédé, et les réponses temporelles sont simulées pas à pas. Il n’y a pas d’anti-emballement : un intégrateur continue d’intégrer tant que l’entrée est limitée. Le schéma-bloc dessine son bloc, et le panneau Réponse temporelle de l’entrée les limites ±u_max.

L’**Instant final (s)** des réponses temporelles se règle en haut du panneau **Réponse temporelle de la sortie** (et de **Réponse temporelle de l’entrée** ; une seule valeur pour les deux). Le cahier des charges et la comparaison des conceptions sont mesurés sur la réponse indicielle sans saturation, quels que soient ces signaux.

### 4.5 Incertitude du procédé

**Incertitude du procédé › Créer un ensemble de procédés** crée un ensemble de procédés autour du procédé nominal : jusqu’à deux paramètres variant sur des plages données en facteurs de leurs valeurs nominales (par exemple 0,5 à 2), avec les **Points de chaque plage**, et un **Plus grand retard pur (s)**. **Erreur** choisit l’erreur relative (multiplicative) ou additive. La pondération

W_I(s) = (τ s + r₀)/((τ/r∞) s + 1)

doit couvrir les erreurs relatives |G_k − G|/|G| de chaque procédé de l’ensemble à chaque fréquence ; ses r₀, r∞ et τ peuvent être saisis, ou **Ajuster la pondération à l’ensemble** les trouve (r₀ d’après l’erreur aux basses fréquences, r∞ d’après sa plus grande valeur, et le plus petit τ qui couvre). L’ensemble représente alors G(I + W_I Δ) avec ‖Δ‖∞ ≤ 1.

Le panneau **Ensemble de procédés et pondération** trace les gains des procédés de l’ensemble sur le |G| nominal, et leurs erreurs relatives sous |W_I|, avec le nombre de procédés, si la pondération couvre l’ensemble, le plus grand rapport de l’erreur à la pondération, et W_I(s).

<!-- shot: set -->
![L’ensemble de procédés (inertie de la charge de 0,5 à 2 fois) et la pondération ajustée](img/set.fr.png)

### 4.6 Variations du procédé (simulation)

Cette section change le procédé de la simulation tandis que le correcteur reste celui du procédé nominal :

- **Erreurs de gain du procédé** : G(I + E) (à l’entrée) ou (I + E)G (à la sortie) avec E = diag(e₁, e₂, …), les **Erreurs relatives** écrites en liste. Leurs réponses sont tracées en pointillés, et le panneau Évaluation des performances indique si cette boucle est stable. Pour un procédé multivariable, de petites erreurs à l’entrée peuvent perturber un correcteur fondé sur l’inverse (6.3).
- **Faire varier un paramètre du procédé** : un **Paramètre** multiplié par chacun des **Facteurs** ; les réponses et |S| de ces procédés sont tracés sur les nominaux, avec la stabilité de chaque boucle.

### 4.7 Cahier des charges

**Cahier des charges** fixe les limites de la réponse indicielle de r₁ à y₁ (0 : non exigé) : **Dépassement ≤ (%)**, **Temps de réponse ≤ (s)** et **Plus grand |u| ≤**, et avec **Pour chaque procédé de l’ensemble aussi** pour le pire procédé de l’ensemble également. Les verdicts de performance nominale, de stabilité robuste et de performance robuste peuvent aussi être exigés. Le panneau **Verdicts du cahier des charges** montre si le correcteur les satisfait (7.6). Le dépassement est mesuré par rapport à la valeur finale.

### 4.8 Polynôme intervalle

**Polynôme intervalle** donne p(s) = a₀ + a₁s + … + aₙsⁿ, chaque aᵢ entre ses **Bornes inférieures** et **Bornes supérieures** (à partir de a₀, séparés par des virgules ou des espaces), et la **Plus grande ω des ensembles des valeurs**. Le panneau **Polynôme intervalle et théorème de Kharitonov** le teste (6.4).

### 4.9 Paramètres incertains

**Paramètres incertains** donne la plage de chaque paramètre de l’installation en pourcentage de sa valeur : p = p₀(1 + (pct/100)δ) avec −1 ≤ δ ≤ 1 (0 % : certain). Elle vaut pour les systèmes à deux inerties, le système masse-ressort-amortisseur et le premier ordre, dont les modèles sont écrits pour que chaque paramètre n’apparaisse qu’une fois (un bloc scalaire réel de Δ chacun). Les panneaux **Structure de l’incertitude**, **Plan des paramètres** et **Valeur singulière structurée μ** l’utilisent (6.5).

Avec **Dynamique non modélisée à l’entrée : W_I Δ_I (W_I de la carte Incertitude de l’installation)**, la dynamique non modélisée à l’entrée de l’installation, G(I + W_I Δ_I) avec ‖Δ_I‖∞ ≤ 1 et la pondération W_I de 4.5, est ajoutée comme bloc plein complexe après les paramètres réels ; la marge k_m et le plan sont alors ceux des paramètres réels avec Δ_I = 0.

## 5. Lire les panneaux

### 5.1 Schéma-bloc

Le schéma-bloc montre le système que décrivent les réglages, dessiné à partir des parties qu’ils utilisent : le préfiltre, le correcteur avec sa structure (les termes du PID, les éléments du façonnage de boucle, K∞ et W₁, les pondérations W_S, W_u, W_T de la sensibilité mixte avec z₁, z₂, z₃) et les valeurs de ses paramètres, le correcteur numérique avec son échantillonneur et son bloqueur, le procédé, les erreurs de gain, l’incertitude W_I Δ de l’ensemble, la perturbation, le bruit et la saturation. Un clic sur une partie ouvre son réglage.

**Afficher** choisit **Système de commande** ou **Procédé généralisé**. Le procédé généralisé P (entrées w, u ; sorties z, y) est dessiné avec le correcteur en dessous : le procédé de la sensibilité mixte (avec l’incertitude Δ de l’ensemble de procédés, w_Δ et z_Δ), ou, pour le façonnage de boucle H∞, le procédé de son problème de facteurs premiers entre eux. **Fichier › Exporter les résultats** enregistre le schéma en PNG ou SVG.

<!-- shot: genplant -->
![Le procédé généralisé de la sensibilité mixte avec l’incertitude de l’ensemble](img/genplant.fr.png)

### 5.2 Réponses temporelles

**Réponse temporelle de la sortie** trace les sorties y avec la consigne r ; **Réponse temporelle de l’entrée** trace les entrées u (avec la limite de |u| du cahier des charges, et ±u_max en cas de saturation). Les procédés avec un paramètre modifié ou des erreurs de gain sont tracés sur la réponse nominale. Ce sont les réponses à la consigne, à la perturbation et au bruit de 4.4 ; avec les valeurs par défaut, la réponse indicielle.

### 5.3 Sensibilité et sensibilité complémentaire

**Diagramme de Bode de la sensibilité et de la sensibilité complémentaire** trace |S| et |T| (leurs valeurs singulières pour plusieurs boucles) sous les bornes 1/|W_S| et 1/|W_T| : là où une courbe reste sous sa borne, la fonction pondérée est inférieure à 1. |S| petit aux basses fréquences signifie un bon suivi et un bon rejet des perturbations ; |T| petit aux hautes fréquences signifie de la robustesse aux erreurs de modèle et au bruit ; S + T = I les empêche d’être petits tous les deux à une même fréquence.

### 5.4 Boucle ouverte : diagramme de Bode et diagramme de Nyquist

**Diagramme de Bode de la boucle ouverte** trace les gains de G, K et L = GK et la phase de L, avec la coupure du gain ; avec le **Façonnage de boucle**, il ajoute les bornes |W_S| + 1 (|L| au-dessus aux basses fréquences) et 1/(|W_T| + 1) (|L| au-dessous aux hautes fréquences). **Diagramme de Nyquist** trace L(jω) avec le point −1 et le cercle de la marge de module ; avec un ensemble de procédés, les disques |W_I L| autour de L(jω), en rouge là où un disque contient −1. La phase, les marges et le diagramme de Nyquist concernent une seule boucle (une entrée et une sortie).

### 5.5 Modèles : représentation d’état et fonctions de transfert

- **Représentation d’état du procédé** : la matrice [A B; C D] de G, ses lignes et colonnes étiquetées par x, u et y.
- **Fonction de transfert du procédé**, **Fonction de transfert du correcteur** : chaque élément comme rapport de polynômes sous forme irréductible (pôles et zéros qui se compensent retirés, dénominateur unitaire), avec ses pôles et zéros. G_ij va de l’entrée u_j à la sortie y_i ; K_ij de l’écart e_j à l’entrée u_i.
- **Représentation d’état du correcteur** : [A_K B_K; C_K D_K] de K.
- **Représentation d’état du procédé généralisé** : [A B₁ B₂; C₁ D₁₁ D₁₂; C₂ D₂₁ D₂₂] du procédé généralisé du schéma-bloc, ses lignes et colonnes étiquetées par les états de G et des pondérations (x_S (W_S), …), les entrées w, u et les sorties z, y, avec les tailles des blocs.
- **Fonctions de transfert de S et T** : chaque élément de S = (I + GK)⁻¹ et T = GK(I + GK)⁻¹ (S_ij et T_ij de r_j à e_i et y_i).
- **Fonctions de transfert des pondérations** : W_S, W_T et W_u, W_I quand l’ensemble de procédés est activé, et la pondération de façonnage W₁ du façonnage de boucle H∞, avec l’usage de chacune.

### 5.6 Évaluation des performances

**Évaluation des performances** liste les résultats des réglages : si la boucle fermée est stable, γ_opt et le γ du correcteur (correcteurs H∞), les normes H∞ ‖S‖∞, ‖T‖∞, ‖W_S S‖∞, ‖W_T T‖∞, ‖W_u KS‖∞ et ‖[W_S S; W_u KS; W_T T]‖∞, les marges de gain, de phase et de module (1/‖S‖∞), l’ordre du correcteur, le pic de |u| dans la réponse indicielle, la plus grande partie réelle des pôles en boucle fermée et les pôles eux-mêmes, et la stabilité des boucles avec erreurs de gain ou paramètre modifié.

### 5.7 Normes et valeurs singulières

**Normes et valeurs singulières** trace les valeurs singulières en fonction de la fréquence du **Système** choisi : G, L, S, T, KS, ou pour plusieurs boucles S_I et T_I en entrée. Il donne la norme H∞ avec sa fréquence et la norme H2, la décomposition en valeurs singulières en **SVD en ω₀ (rad/s)** avec les directions principales d’entrée et de sortie et le conditionnement σ₁/σ₂, la matrice des gains relatifs Λ(ω₀), et pour deux entrées le gain dans la **Direction de l’entrée θ (°)**.

## 6. Analyser la robustesse

### 6.1 Stabilité robuste

**Stabilité robuste** vérifie la boucle vis-à-vis de la pondération W_I de l’ensemble (4.5) : il trace |T| sous 1/|W_I| et |W_I T|, et donne ‖W_I T‖∞ avec sa fréquence, le verdict du théorème du petit gain (robustement stable si ‖W_I T‖∞ < 1), la marge de stabilité 1/‖W_I T‖∞, et les procédés de l’ensemble vérifiés un par un (un retard pur par son approximation de Padé d’ordre 2).

Le test du petit gain est suffisant, pas nécessaire : dans la capture, la pondération du premier ordre qui couvre la résonance de l’ensemble est grande, si bien que le test répond non, alors que chaque procédé de l’ensemble donne une boucle stable. Une pondération d’ordre plus élevé, ou un ensemble décrit de plus près, serait moins conservateur.

<!-- shot: robust -->
![Stabilité robuste du façonnage de boucle H∞ sur l’ensemble](img/robust.fr.png)

### 6.2 Performance robuste et limites

**Performance robuste et limites** trace |W_S S|, |W T| et leur somme, W étant le W_I de l’ensemble ou sinon W_T, avec les trois verdicts : performance nominale (‖W_S S‖∞ < 1), stabilité robuste (‖W T‖∞ < 1) et performance robuste (‖|W_S S| + |W T|‖∞ < 1, pour une entrée et une sortie). Il trace ln|S| sur un axe des fréquences linéaire avec l’intégrale de sensibilité de Bode (calculée, et par sa formule à partir des pôles instables), et donne les zéros et pôles instables de G avec les bornes inférieures |W_S(z)| et |W(p)| qu’ils imposent : un zéro instable lent limite la bande passante par le haut, un pôle instable rapide par le bas. Essayez **Premier ordre avec un zéro instable** et **Système du premier ordre instable**.

### 6.3 Plusieurs entrées et sorties

Avec un procédé 2 × 2, **Normes et valeurs singulières** montre à quel point le gain dépend de la direction de l’entrée (le conditionnement et la matrice des gains relatifs). Le **Découpleur G(0)⁻¹ avec PID** inverse le procédé aux basses fréquences ; **Variations du procédé (simulation) › Erreurs de gain du procédé** montre alors comment de petites erreurs à l’entrée peuvent le gâcher, et **Comparaison des conceptions** le compare à la sensibilité mixte et au façonnage de boucle H∞ pour toutes les combinaisons des signes des erreurs, avec l’interaction (le plus grand |y₂| après un échelon de r₁).

### 6.4 Polynôme intervalle et théorème de Kharitonov

**Polynôme intervalle et théorème de Kharitonov** teste le polynôme intervalle de 4.8 : les quatre polynômes de Kharitonov, leur stabilité et leurs racines, et le verdict (tous les polynômes de la famille sont stables si les quatre le sont) ; et les ensembles des valeurs p(jω) — des rectangles — en 31 fréquences jusqu’à la plus grande ω, en indiquant si l’un d’eux, sur une grille fine, contient l’origine (la condition d’exclusion du zéro).

### 6.5 Incertitude structurée et μ

Les paramètres incertains de 4.9, extraits de l’installation et bouclés par le correcteur, donnent la boucle M–Δ avec Δ = diag(δ₁, δ₂, …).

**Structure de l’incertitude** montre les blocs de Δ et leurs plages, la taille de M(s), et la plus grande erreur de F_u(P, Δ) par rapport au modèle aux sommets de la boîte (la vérification de la LFT).

**Plan des paramètres** montre la stabilité de la boucle sur une grille de deux paramètres (choisis au-dessus du tracé ; les autres nominaux), avec la boîte des plages, la plus grande boîte où toute boucle est stable (la marge k_m des paramètres réels) et la boîte que garantit le théorème du petit gain avec un bloc plein (1/‖M‖∞).

**Valeur singulière structurée μ** trace les bornes supérieure et inférieure de μ(M(jω)) avec σ̄(M), et donne le pic de μ, le verdict de stabilité robuste (μ < 1), la marge k_m = 1/μ avec la pire combinaison des paramètres et la fréquence de son pôle sur l’axe imaginaire, et le verdict du théorème du petit gain ; en dessous, les réponses indicielles des installations aux sommets de la boîte, celle de la pire direction en gras. Le calcul de μ prend quelques secondes : il n’est fait que lorsque le panneau est affiché. Les fréquences sont celles d'une grille, affinée autour des pics de μ (le μ de paramètres réels a des pics aigus entre les points d'une grille) ; les fréquences ajoutées sont les petits points sur les courbes. Le tableau donne aussi le plus grand dépassement et le plus long temps d'établissement dans la boîte, cherchés aussi à l'intérieur (recherche par motifs depuis les sommets et la pire direction), et indique si chacun est à un sommet ou à l'intérieur ; la réponse du plus grand dépassement est en tirets.

Avec **Performance robuste (W_S S et W_u KS de la carte Correcteur)** coché, le panneau calcule aussi μ de performance robuste par le théorème de la boucle principale : un bloc plein de performance de [W_S e; W_u u] (les pondérations de la carte Correcteur) vers la consigne est ajouté à Δ, et μ < 1 signifie que toute installation de la boîte satisfait la performance.

Les calculs qui prennent une seconde ou plus (ici μ ; au chapitre 7 les LMI, les marges de la LQG, la LPV, l’itération D–K, la réduction, les conceptions échantillonnées et la comparaison des conceptions) s’exécutent en arrière-plan, dans des Web Workers : la page répond pendant qu’ils tournent, et leur panneau montre le bouton **Arrêter**. Un calcul arrêté reprend avec **Recalculer**, ou avec **Continuer** pour un calcul fait pas à pas.

## 7. Concevoir une commande robuste

### 7.1 Façonnage de boucle classique

Avec **Façonnage de boucle (gain, PI, avance, coupe-bande, filtre)**, le compensateur est construit à partir d’un gain, d’une action intégrale (pulsation de coupure ω_I), d’une avance ou d’un retard (centre ω_m et rapport α), d’un coupe-bande (fréquence ω_n et amortissement de ses zéros et pôles) et d’un filtre passe-bas (pulsation de coupure ω_f). Le diagramme de Bode de la boucle ouverte montre |L| entre les bornes |W_S| + 1 et 1/(|W_T| + 1) ; un coupe-bande à la résonance du système à deux inerties fait disparaître le pic.

### 7.2 Conception H∞

**Conception H∞** montre comment le correcteur H∞ du procédé généralisé est trouvé : les niveaux de la dichotomie sur γ avec la raison de chaque échec (une équation de Riccati sans solution stabilisante, ou ρ(X∞Y∞) ≥ γ²), les solutions X∞ et Y∞ avec ρ(X∞Y∞) et γ² au γ choisi, et l’ordre et les pôles du correcteur. Un **γ / γ_opt** inférieur à 1 montre pourquoi aucun correcteur n’existe à ce niveau.

### 7.3 Sensibilité mixte

**Conception par sensibilité mixte** montre les fonctions pondérées |W_S S|, |W_u KS| et |W_T T| face à γ, et |S|, |T| et |KS| face à γ/|W|, avec le pic de chaque terme et le plus grand (le terme qui fixe γ), les bandes passantes de S et T, ‖S‖∞, ‖T‖∞, le plus grand |u|, la pente de |K| aux hautes fréquences, les ordres de G et des pondérations, et avec l’ensemble de procédés ‖W_I T‖∞ et les boucles stables de l’ensemble. Augmentez ω_B pour une boucle plus rapide, diminuez ω_T pour la robustesse aux hautes fréquences, augmentez w_u pour une entrée plus petite.

<!-- shot: mix -->
![Conception par sensibilité mixte](img/mix.fr.png)

### 7.4 Façonnage de boucle H∞

Avec **Façonnage de boucle H∞ (Glover–McFarlane)**, la boucle est d’abord façonnée par W₁ (le compensateur du façonnage de boucle), puis K∞ stabilise G W₁ de façon robuste vis-à-vis d’une incertitude sur les facteurs premiers entre eux. Le panneau **Façonnage de boucle H∞** trace la boucle façonnée |G W₁| et la boucle obtenue |G K|, avec γ_min, la plus grande marge de stabilité ε_max = 1/γ_min, le γ et l’ε du correcteur, son ordre et ses pôles, et les marges de gain et de phase. Un ε_max supérieur à environ 0,25 signifie que la forme peut être conservée de façon robuste ; un petit ε_max demande une nouvelle forme.

<!-- shot: hls -->
![Façonnage de boucle H∞ du système à deux inerties](img/hls.fr.png)

### 7.5 Deux degrés de liberté

Le **Préfiltre de la consigne F(s)** = 1/(s/ω_F + 1)ⁿ (4.3) façonne la réponse à la consigne sans modifier la boucle : la robustesse est fixée par K, le suivi par F. Il est dessiné dans le schéma-bloc et utilisé par tout correcteur.

### 7.6 Verdicts du cahier des charges

**Verdicts du cahier des charges** mesure la réponse indicielle du procédé nominal et, avec **Pour chaque procédé de l’ensemble aussi**, du pire procédé de l’ensemble : dépassement, temps de réponse et plus grand |u| face à leurs limites (4.7), et les verdicts de performance nominale, de stabilité robuste et de performance robuste quand ils sont exigés.

### 7.7 Comparaison des conceptions

**Comparaison des conceptions** garde jusqu’à quatre conceptions (**Garder cette conception** : le correcteur et le préfiltre des réglages actuels) et les fait fonctionner sur le procédé et l’ensemble des réglages : les réponses indicielles de y et u (le procédé nominal en trait épais, les procédés de l’ensemble en trait fin), et un tableau des dépassements, temps de réponse et plus grands |u| nominaux et pires, des boucles stables de l’ensemble, de ‖S‖∞ et d’ε. **Limite de |u| (0 : aucune)** simule les conceptions avec l’entrée limitée. **Effacer les conceptions gardées** les oublie.

<!-- shot: compare -->
![PI, sensibilité mixte et façonnage de boucle H∞ sur le même ensemble](img/compare.fr.png)

### 7.8 Réduction de modèle

**Réduction de modèle** abaisse l’ordre du correcteur (K, ou K∞ du façonnage de boucle H∞) par troncature équilibrée : **Ordre du correcteur (0 : complet)**. Elle trace les valeurs singulières de Hankel (en bleu : gardées, en rouge : retirées) et donne la borne 2 Σ σᵢ des valeurs retirées, l’erreur réelle ‖K − K_r‖∞ et l’erreur qui garantit la stabilité de la boucle. Le correcteur réduit est utilisé par tous les panneaux.

### 7.9 Commande numérique

**Commande numérique** échantillonne le correcteur (le correcteur réduit quand un ordre est fixé) avec la **Période d’échantillonnage Ts (0 : aucune)** et la **Discrétisation** (**Tustin (transformation bilinéaire)** ou **Bloqueur d’ordre zéro**). Elle trace la réponse indicielle aux instants d’échantillonnage face à la réponse continue, et donne le rayon spectral de la boucle échantillonnée, ses marges de gain, de phase et de module, les procédés de l’ensemble avec une boucle échantillonnée stable, et les équations de mise à jour du correcteur discret, x[k+1] = A x[k] + B e[k] et u[k] = C x[k] + D e[k], avec les valeurs de A, B, C, D.

### 7.10 Itération D–K

**Itération D–K** conçoit un correcteur de performance robuste avec les paramètres incertains de 4.9 et les pondérations W_S et W_u de la carte Correcteur (synthèse μ). Chaque itération calcule le correcteur H∞ de l’installation mise à l’échelle par D(s) (l’étape K ; la première avec D = I), calcule μ de sa boucle, et ajuste les mises à l’échelle d_i(ω) de la borne supérieure de μ par des D_i(s) stables à minimum de phase de l’**Ordre des ajustements de D** (l’étape D). Les paramètres réels sont pris comme complexes à l’étape D : la synthèse est conservatrice pour eux.

**Itération suivante** lance une itération, **Lancer l’itération D–K** les suivantes jusqu’aux **Itérations au plus** ; chaque itération prend quelques secondes, et l’itération s’arrête aussi quand le pic de μ baisse de moins de 1 % ou qu’un correcteur ne stabilise pas la boucle. Le panneau montre la borne supérieure de μ de chaque itération, les mises à l’échelle de la dernière étape D et leurs ajustements, le relevé des itérations (γ atteint, pic de μ avec les paramètres réels réels et tout complexe, ordre du correcteur, méthode), et les réponses indicielles du meilleur correcteur aux sommets de la boîte avec la réponse nominale du correcteur des réglages.

### 7.11 Inégalités matricielles linéaires (LMI)

**Inégalités matricielles linéaires (LMI)** dessine l’ensemble réalisable d’une LMI F(x) ⪰ 0 en deux variables x = (x₁, x₂) et résout le programme semi-défini qui minimise cᵀx sur cet ensemble par une méthode primale–duale de points intérieurs. La **LMI** est l’une des trois : **Complément de Schur [[x₁, 1], [1, x₂]] ⪰ 0** ; **Inégalité de Lyapunov de A (X₂₂ = 1)**, c’est-à-dire X ⪰ 0 et −(AᵀX + XA) ⪰ 0 avec X = [[x₁, x₂], [x₂, 1]] pour une matrice **A** 2 × 2, qui a des points intérieurs exactement quand A est stable ; et **F₀ + x₁F₁ + x₂F₂ ⪰ 0 (saisie)**, avec des matrices symétriques **F₀**, **F₁**, **F₂** de même taille. Le **Coût c** et les plages de x₁ et x₂ se règlent en dessous.

Le plan montre les points d’une grille où chaque bloc est défini positif, les itérés de la méthode de points intérieurs depuis x = 0 (le départ n’a pas besoin d’être réalisable), la solution et la droite cᵀx = coût optimal ; en dessous, l’écart et le plus grand résidu de chaque itéré en log₁₀. Le tableau donne l’état, la solution, le coût primal cᵀx et le coût dual −Σ tr(F₀Z), l’écart de dualité, le nombre d’itérations, la plus petite valeur propre de chaque bloc à la solution (nulle pour un bloc sur la frontière) et, pour l’inégalité de Lyapunov, les valeurs propres de A.

### 7.12 Analyse par LMI

**Analyse par LMI** résout des LMI sur la boucle fermée des réglages. Pour le **Système des normes** choisi (**sensibilité complémentaire T**, **sensibilité S** ou **KS (de r à u)**), il donne la norme H∞ par le lemme réel borné et la norme H2 par sa LMI, chacune à côté de la valeur obtenue par la dichotomie hamiltonienne ou le grammien. Pour les paramètres incertains de la carte **Paramètres incertains**, il examine la boucle fermée aux sommets de leur boîte : stabilité quadratique (une seule matrice de Lyapunov X pour tous les sommets) sur la boîte des réglages et plus grand facteur k_Q de la boîte qui la garde, à côté de la marge de stabilité exacte k_m des paramètres réels. Le bouton **X dépendant des paramètres** fait de même avec une matrice de Lyapunov par sommet (un X dépendant des paramètres, avec des matrices auxiliaires communes), une LMI à la fois : il donne le verdict sur la boîte et le plus grand facteur k_P. Un graphique compare k_Q, k_P et k_m à la boîte des réglages (facteur 1).

La matrice de la boucle fermée est multi-affine en les paramètres (en les inverses des inerties, masses et constantes de temps) : une LMI vraie aux sommets est vraie sur toute la boîte. Les modes très rapides que peuvent avoir les correcteurs H∞ (plus de 1000 fois le pôle le plus rapide du procédé) sont remplacés par leurs gains statiques pour les LMI, comme l’indique le tableau ; une valeur que le solveur n’a pas atteinte à sa tolérance est marquée comme meilleur itéré.

### 7.13 Conception par LMI

**Conception par LMI** conçoit par LMI un retour d’état u = Kx pour le procédé des réglages, avec la perturbation d’entrée w qui entre avec u et la sortie z = [y; ρu]. L’**Objectif** est la norme H2 ou la norme H∞ de w à z, avec le **Poids de u ρ** ; le **Taux de décroissance α** demande aux pôles en boucle fermée une partie réelle inférieure à −α, et l’**Amortissement ζ** un amortissement d’au moins ζ (0 supprime l’une ou l’autre). Avec **Tous les sommets de la boîte**, le même K doit satisfaire les LMI à tous les sommets de la boîte de la carte **Paramètres incertains** (un K qui stabilise quadratiquement). Les LMI sont écrites en X ≻ 0 et Y = KX, d’où K = YX⁻¹ ; la plus petite borne est d’abord trouvée, puis K est pris bien à l’intérieur des LMI à 1,05 fois celle-ci.

Le graphique montre les pôles en boucle fermée (nominal et aux sommets de la boîte) avec la frontière de la région, et en dessous la réponse de y à un échelon unité de w. Le tableau donne K, la borne des LMI (γ ou √tr W), la norme avec K pour le procédé nominal et la plus grande aux sommets, la plus grande partie réelle et le plus petit amortissement des pôles, le pôle le plus rapide, et si les pôles sont dans la région. Avec la région et l’objectif dans un seul X, la borne dépasse la norme atteinte : c’est le prix d’une matrice de Lyapunov commune. Avec l’objectif H∞ et un petit ρ, la borne est proche de ρ : une perturbation constante doit être compensée par u. En dessous, pour comparaison, le tableau donne γ_opt du retour de sortie H∞ des pondérations de sensibilité mixte de la carte Correcteur par les équations de Riccati et par LMI, ainsi que ‖F_l(P, K)‖∞ et l’ordre du correcteur LMI construit pour 1,1 γ_opt.

### 7.14 Commande H2 et filtre de Kalman

**Commande H2 et filtre de Kalman** ajoute au système des réglages un bruit de processus blanc w, qui entre avec u, et un bruit de mesure blanc v, ajouté à y, d’intensités **Bruit de processus W** et **Bruit de mesure V**. Le filtre de Kalman x̂' = Ax̂ + Bu + L(y + v − Cx̂) a le gain L = PCᵀ/V, où P, la covariance de l’erreur d’estimation en régime permanent, est solution de l’équation de Riccati du filtre AP + PAᵀ − PCᵀCP/V + W BBᵀ = 0. Le LQR u = −Kx minimise E[yᵀy + ρ²uᵀu] avec le **Poids de u ρ**, et le correcteur H2 (LQG) est u = −Kx̂.

Avec **Boucle** sur **Estimation (u un échelon unité)**, le premier graphique montre y vrai, y + v mesuré et l’estimation Cx̂ pour un échelon unité de u ; avec **Commande LQG (H2)**, il montre y avec le correcteur H2 et y sans commande sous le même w. Le second graphique montre l’**État affiché** et son estimation, avec la bande x̂ ± 2σ de P. Les bruits sont maintenus sur chacun des 2000 pas (variances W/h et V/h) ; la **Graine des bruits** les change. Le tableau donne L, les écarts types √P_ii et le RMS des erreurs dans la seconde moitié de la simulation, les pôles du filtre, K et les pôles du régulateur, la norme H2 de la boucle LQG des bruits normalisés vers [y; ρu] avec son carré décomposé en tr(CᵀC P) + tr(X L V Lᵀ), et si les pôles en boucle fermée sont ceux du régulateur et du filtre (la séparation). Le correcteur H2 demande D = 0.

### 7.15 LQG et recouvrement du transfert de boucle

**LQG et recouvrement du transfert de boucle** compare, pour un système à une entrée et une sortie, la boucle du LQR, K(sI − A)⁻¹B, aux boucles K(s)G(s) de correcteurs LQG, ouvertes à l’entrée du système. Le LQR est celui du **Poids de u ρ**, comme en 7.14 ; le filtre de chaque correcteur LQG est conçu avec le bruit de mesure **Bruit de mesure V** et le bruit de processus W + q², qui entre avec u, pour chaque valeur de **Recouvrement q (liste)** (un à cinq nombres) : q = 0 donne le correcteur LQG du **Bruit de processus W**, et un grand q recouvre la boucle du LQR quand le système est à minimum de phase (recouvrement du transfert de boucle, Doyle et Stein), au prix d’un filtre rapide.

Le diagramme de Nyquist montre les boucles près de −1 avec le cercle |1 + L| = 1, où la boucle du LQR n’entre jamais (marges de gain [1/2, ∞) et marge de phase d’au moins 60°) ; en dessous figurent leurs gains. Le tableau donne, pour le LQR, chaque correcteur LQG et le correcteur des réglages, l’intervalle des gains qui gardent la boucle stable, la marge de phase, le plus petit |1 + L| et la marge k_m des paramètres incertains (6.5), calculée après le tracé de la page.

### 7.16 Séquencement de gain et LPV

**Séquencement de gain et LPV** fait varier un paramètre d’un système d’exemple, le **Paramètre θ** (par défaut l’inertie de la charge du système à deux inerties), sur **Plage ± (%)** autour de sa valeur dans les réglages. Les systèmes aux deux extrémités sont les sommets d’un polytope qui contient tous les systèmes intermédiaires quand la matrice d’état est affine en θ ou en 1/θ (le tableau donne la distance) ; les matrices d’entrée et de sortie ne doivent pas changer avec θ. La performance est la norme H∞ de la perturbation w (qui entre comme indiqué dans **Entrée de la perturbation w** : avec u, ou comme dérivée d’un état) vers z = [y; ρu], avec le **Poids de u ρ**. Deux retours d’état sont conçus par LMI : le gain robuste fixe, avec une seule matrice de Lyapunov pour les deux extrémités, valable quelle que soit la vitesse de variation de θ ; et le gain LPV K(θ) d’une matrice de Lyapunov dépendant de θ, pour la plus grande vitesse d’une variation sinusoïdale de θ de **Période de la variation T (s)** (Wu ; Apkarian et Adams).

Le premier graphique montre les normes H∞ des deux boucles fermées avec θ figé sur la plage, avec les bornes des LMI et la borne avec θ figé (vitesse 0). Le deuxième montre leurs réponses à un échelon unité de w pendant que θ varie comme dans le troisième (deux périodes). Le tableau donne la vitesse, les trois bornes, les plus grandes normes avec θ figé, les gains, les pics des réponses et la distance des systèmes au polytope.

### 7.17 Réduction du correcteur

**Réduction du correcteur** réduit le correcteur d'une boucle à une entrée et une sortie à chaque ordre inférieur au sien, par la **Méthode** choisie : **Troncature équilibrée** (la borne 2 Σ σᵢ de ‖K − K_r‖∞) ; **Approximation en norme de Hankel** (l'approximation optimale en norme de Hankel de Glover : ‖K − K_r‖_H = σᵣ₊₁, et ‖K − K_r‖∞ vaut au plus Σ σᵢ, la moitié de la borne de la troncature équilibrée) ; **Facteurs premiers entre eux** (troncature équilibrée des facteurs premiers entre eux normalisés de K, qui peut être instable ; la boucle reste stable tant que l'erreur des facteurs est inférieure à la marge de stabilité b(G, K)) ; et **Pondérée par la boucle fermée** (la troncature équilibrée pondérée en fréquence d'Enns avec le poids d'entrée S et le poids de sortie S G, car T − T_r ≈ S G (K − K_r) S ; ni la stabilité ni une borne ne sont assurées). Les trois autres méthodes gardent telle quelle la partie instable de K (un intégrateur). **Correcteur** choisit le correcteur : **Celui des réglages**, ou **Le meilleur de l'itération D–K**, le meilleur correcteur de l'exécution de l'**Itération D–K** (lancez-la d'abord dans son panneau). **Ordre r** fixe l'ordre montré dans les graphiques.

Le premier graphique montre les gains de K, de K_r et de leur différence ; le deuxième les réponses indicielles des boucles avec K et avec K_r ; le troisième, avec des paramètres incertains, le pic de μ de la performance robuste (comme dans l'**Itération D–K**) en fonction de l'ordre, avec celui de K, calculé un ordre à la fois après le tracé de la page (sans paramètres incertains, ‖T − T_r‖∞). Le tableau donne pour chaque ordre la valeur tronquée, la borne, ‖K − K_r‖∞ (pour les facteurs premiers entre eux, l'erreur des facteurs, en vert sous b(G, K)), ‖S G (K − K_r)‖∞ (en vert sous 1 : la boucle reste stable à coup sûr par le théorème du petit gain), ‖T − T_r‖∞ et le pic de μ ; en dessous viennent l'ordre de K, les états de sa partie instable, μ de K et la norme de Hankel de l'erreur de l'ordre montré.

### 7.18 Commande échantillonnée

**Commande échantillonnée** place un correcteur numérique sur le procédé des réglages (une seule boucle) : son entrée est bloquée pendant chaque **Période d'échantillonnage h (s)** et sa sortie échantillonnée au début de celle-ci. Le problème est la sensibilité mixte des pondérations de la carte Correcteur, la consigne passant par le passe-bas (ω_r/(s + ω_r))² de **Bande passante de la consigne ω_r**, de sorte que l'entrée exogène n'atteint l'échantillonneur qu'à travers des systèmes strictement propres (un signal qui l'atteint directement subit le repliement). Trois correcteurs sont comparés : **Conception continue, Tustin** (le correcteur des réglages discrétisé par Tustin), **Conception discrète aux instants d'échantillonnage** (la conception H∞ discrète qui ne voit les signaux qu'aux instants d'échantillonnage) et **Conception échantillonnée (N = 4)** (la conception H∞ du procédé relevé avec **Échantillons rapides N** instants par période, qui voit les signaux entre les échantillons). Les conceptions, par LMI à travers la transformation bilinéaire, prennent chacune quelques secondes et sont calculées après un appui sur **Lancer les conceptions** (puis à chaque changement des réglages).

Le premier graphique montre les réponses indicielles des boucles entre les échantillons (les échantillons en points) avec la boucle continue du correcteur des réglages. Avec **Balayer la période**, le deuxième graphique montre les normes échantillonnées des trois correcteurs pour des périodes de h/2 à 3h, calculées une à une. Le tableau donne pour chaque correcteur la norme aux instants d'échantillonnage, la norme échantillonnée (relèvement à 32 instants), le rayon spectral de la boucle aux échantillons et les pics de y entre les échantillons et aux échantillons ; la dernière ligne donne la norme de la boucle continue.

### 7.19 Comparaison des conceptions robustes

**Comparaison des conceptions robustes** fait les conceptions des deux manuels pour la boucle des paramètres incertains des réglages (une seule boucle d'un système d'exemple) et les mesure de la même façon, une à une après un appui sur **Lancer les conceptions** : **Sensibilité mixte H∞** et **Façonnage de boucle H∞** (avec les pondérations et la mise en forme des réglages), **LQG** (W, V et ρ de **Commande H2 et filtre de Kalman** ; sans action intégrale), **Synthèse μ (D–K)** (deux itérations, ajustements d'ordre 1, comme **Itération D–K** ; quelques dizaines de secondes) et le correcteur μ réduit à l'ordre 4 par les pondérations de la boucle fermée.

Le premier graphique montre les réponses indicielles nominales, le second les bornes supérieures de μ de la performance robuste (log₁₀). Le tableau donne pour chaque conception l'ordre, le pic de μ (en vert sous 1), la marge k_m des paramètres incertains (la boîte peut croître k_m fois ; en vert au-dessus de 1), le dépassement et le temps d'établissement de la réponse nominale et de la pire réponse dans la boîte (cherchée aussi à l'intérieur, pas seulement aux sommets), la plus grande période jusqu'à laquelle la boucle du correcteur discrétisé par Tustin est stable aux échantillons, et la durée de la conception.

## 8. Écrire les entrées : résumé

| Champ | Écriture | Exemple |
|---|---|---|
| Matrices A, B, C, D | éléments séparés par des espaces ou des virgules, lignes par ; ou un saut de ligne | `[0 1; -10 -2]` |
| Fonction de transfert | une expression en s ; un produit sans * est prioritaire sur / | `10/(s^2 + 2 s + 10)`, `1/(s + 1)(0.5 s + 1)` |
| Matrice de fonctions de transfert | éléments séparés par des virgules, lignes par ; | `[1/(s + 1), 0; 0, 2/(s + 3)]` |
| Erreurs relatives, facteurs | une liste séparée par des virgules ou des espaces | `0.2, -0.2`, `0.5, 2` |
| Bornes d’un polynôme intervalle | à partir de a₀ | `1, 3, 2, 1` |

## 9. Exercices

Le menu **Exercices** liste, sous les thèmes des chapitres du livre (numérotés), les types d’exercice d’autoévaluation et, en dernier, les exercices de conception. On choisit un exercice à la fois ; **Aucun (pas d’exercice)** y met fin.

### 9.1 Exercices d’autoévaluation

Un exercice d’autoévaluation est un petit problème à résoudre à la main. Choisir un type montre seulement le panneau **Exercice d’autoévaluation** (les autres panneaux sont fermés) ; cela ne change pas les réglages. Chaque **Numéro** (1 à 9999) donne son propre problème, toujours le même ; **Nouveau problème** tire un numéro au hasard. Saisissez chaque réponse (un nombre ; une liste séparée par des virgules quand l’étiquette le demande) et appuyez sur **Vérifier** : chaque entrée est marquée juste ou fausse, à environ 1 % près. **Afficher la réponse** donne les valeurs exactes, et **Afficher les étapes** montre la solution étape par étape (**Étape suivante**). **Essayer dans le simulateur** met le problème dans les réglages (le procédé, le correcteur, l’ensemble de procédés, la pondération ou la période d’échantillonnage du problème ; les autres réglages à leurs valeurs par défaut) et ne montre que les panneaux où lire la réponse, avec l’exercice.

| Thème | Types |
|---|---|
| Sensibilité, normes et incertitude | **Sensibilité d’une boucle du premier ordre**, **Pulsation de coupure et marge de phase**, **Normes H∞ et H2 d’un système du premier ordre**, **Pic de résonance d’un système du second ordre**, **Valeurs singulières d’une matrice**, **Erreur relative d’un retard pur**, **Gain nominal d’un gain incertain** |
| Stabilité et performance robustes | **Théorème du petit gain**, **Théorème de Kharitonov**, **Intégrale de sensibilité de Bode**, **Limite due à un zéro instable**, **Matrice des gains relatifs** |
| Conception et mise en œuvre | **Pondération de la sensibilité**, **Valeur singulière de Hankel d’un correcteur du premier ordre**, **Discrétisation par la méthode de Tustin** |
| μ et LMI | **Marge de stabilité d’un gain incertain**, **Une LMI à deux variables** |
| Commande H2, LQG et échantillonnée | **Filtre de Kalman d’un système du premier ordre**, **LQR d’un système du premier ordre**, **Discrétisation par bloqueur d’ordre zéro**, **Limite de gain d’une boucle échantillonnée** |

<!-- shot: quiz -->
![Un exercice d’autoévaluation sur le théorème du petit gain, avec ses premières étapes](img/quiz.fr.png)

### 9.2 Exercices de conception

**Exercices** liste les types d’exercice de conception sous **Exercices de conception** : **Commande robuste d’un premier ordre avec retard pur** (son gain dans une plage et un retard pur), **Stabilisation robuste d’un système du premier ordre instable** (son gain dans une plage, un retard d’actionneur), **Commande robuste en position d’un système masse-ressort-amortisseur** (sa masse et son amortissement dans des plages) et **Commande robuste en vitesse d’un système à deux inerties** (l’inertie de la charge dans une plage). En choisir un affiche le panneau **Exercice de conception** en haut, avec seulement les panneaux dont l’exercice a besoin (**Réponse temporelle de la sortie**, **Réponse temporelle de l’entrée**, **Verdicts du cahier des charges** et **Stabilité robuste** ; les autres sont fermés) ; choisissez un **Numéro** (chaque numéro donne d’autres valeurs) et appuyez sur **Commencer l’exercice**. Le procédé, l’ensemble de procédés, les exigences et l’instant final de l’exercice sont fixés, et le correcteur devient nul. Concevez n’importe quel correcteur ; chaque modification est notée sur le pire procédé de l’ensemble (dépassement, temps de réponse, plus grand |u| et boucles stables de l’ensemble), et le panneau indique si le procédé, l’ensemble, les exigences et l’instant final sont toujours ceux de l’exercice. **Conception de référence** montre une conception qui réussit l’exercice (un correcteur PI ; un correcteur PID pour le système masse-ressort-amortisseur). En classe, chaque étudiant peut recevoir un numéro et montrer le lien de sa conception (**Fichier › Copier le lien**). **Commande numérique robuste d'un système à deux inerties** (l'inertie de charge et la raideur dans des plages) demande en plus un correcteur d'ordre au plus donné (réduisez-le dans **Réduction de modèle**) dont la boucle, discrétisée par Tustin avec la période du sujet, est stable pour tous les procédés de l'ensemble ; il ouvre aussi **Réduction de modèle** et **Commande numérique**.

<!-- shot: task -->
![Un exercice de conception réussi par la conception de référence](img/task.fr.png)

## 10. Enregistrer, partager et exporter

- **Fichier › Copier le lien** : un lien avec la langue et les réglages dans son adresse, sous la forme `#lang=…&s=…` ; l’ouvrir démarre avec les mêmes réglages. Les liens de l’édition Web du livre ont la même forme.
- **Fichier › Enregistrer dans un fichier**, **Fichier › Ouvrir un fichier** : les réglages dans un fichier JSON. Les réglages sont aussi gardés dans le navigateur.
- **Fichier › Valeurs par défaut** : tous les réglages reviennent à leur première valeur.
- **Fichier › Exporter les résultats** :
  - **Réponse temporelle (CSV)** : le temps t, la consigne r, chaque sortie y et chaque entrée u.
  - **Réponses fréquentielles (CSV)** : la pulsation ω et les gains (dB) de G, K, L, S et T (la plus grande valeur singulière pour plusieurs boucles), et la phase de L pour une seule boucle.
  - **Schéma-bloc (PNG)**, **Schéma-bloc (SVG)** : le schéma-bloc des réglages en image.
  - **Procédé, correcteur et procédé généralisé (MATLAB/Octave)**, **Procédé, correcteur et procédé généralisé (Python)** : leurs matrices sous forme de script.
- Dans l’artefact, le visualiseur demande confirmation avant d’enregistrer un fichier.

## 11. Le livre

Chaque chapitre de *Hands-On Robust Control* a des encadrés « Essayer dans GammaDelta » ; dans l’édition Web, ils ont des liens qui ouvrent GammaDelta avec leurs réglages.

| Livre | Fonctions de GammaDelta |
|---|---|
| Chapitre 1 | le système à deux inerties, faire varier un paramètre |
| Chapitre 2 | S et T, les marges, le diagramme de Nyquist |
| Chapitre 3 | normes et valeurs singulières |
| Chapitre 4 | l’ensemble de procédés et la pondération W_I |
| Chapitre 5 | stabilité robuste, théorème de Kharitonov |
| Chapitre 6 | performance robuste, limites de performance |
| Chapitre 7 | plusieurs entrées et sorties, erreurs de gain |
| Chapitre 8 | cahier des charges, exercices de conception |
| Chapitre 9 | façonnage de boucle classique |
| Chapitre 10 | conception H∞, procédé généralisé |
| Chapitre 11 | sensibilité mixte |
| Chapitre 12 | façonnage de boucle H∞, deux degrés de liberté, comparaison des conceptions |
| Chapitre 13 | commande robuste de plusieurs boucles |
| Chapitre 14 | réduction de modèle, commande numérique |
