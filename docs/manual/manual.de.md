<!-- SPDX-License-Identifier: Apache-2.0 -->
<!-- Copyright 2026 Masanobu Koga -->
# GammaDelta Benutzerhandbuch

Simulator für robuste Regelung

<!-- BEGIN:version -->
**Version 0.79.0** (2027-01-02)
<!-- END:version -->

Masanobu Koga, Kyushu Institute of Technology

<!-- BEGIN:langs -->
[日本語](manual.ja.md) | [English](manual.en.md) | [中文（简体）](manual.zh.md) | [한국어](manual.ko.md) | [ไทย](manual.th.md) | [Français](manual.fr.md) | Deutsch | [Español](manual.es.md) | [Português](manual.pt.md) | [Русский](manual.ru.md)
<!-- END:langs -->

> Dieses Handbuch ist das, das die Schaltfläche **Hilfe** des Simulators öffnet. Die Namen auf dem Bildschirm sind die der deutschen Seite. Die Bildschirmfotos stehen nur in der auf GitHub angezeigten Fassung.

## Inhalt

<!-- BEGIN:toc -->
- [1. Einführung](#1-einführung)
  - [1.1 Was GammaDelta ist](#11-was-gammadelta-ist)
  - [1.2 Systemvoraussetzungen](#12-systemvoraussetzungen)
  - [1.3 Schreibweise der Namen](#13-schreibweise-der-namen)
- [2. Schnellstart](#2-schnellstart)
- [3. Der Bildschirm](#3-der-bildschirm)
  - [3.1 Kopfzeile und Menüleiste](#31-kopfzeile-und-menüleiste)
  - [3.2 Die Einstellungen](#32-die-einstellungen)
  - [3.3 Die Bereiche](#33-die-bereiche)
  - [3.4 Bereiche verschieben und ihre Größe ändern](#34-bereiche-verschieben-und-ihre-größe-ändern)
- [4. Das System einstellen](#4-das-system-einstellen)
  - [4.1 Die Beispielstrecken](#41-die-beispielstrecken)
  - [4.2 Eine eigene Strecke eingeben](#42-eine-eigene-strecke-eingeben)
  - [4.3 Der Regler](#43-der-regler)
  - [4.4 Führungsgröße, Störung, Rauschen, Begrenzung und Endzeit](#44-führungsgröße-störung-rauschen-begrenzung-und-endzeit)
  - [4.5 Unsicherheit der Strecke](#45-unsicherheit-der-strecke)
  - [4.6 Streckenänderungen (Simulation)](#46-streckenänderungen-simulation)
  - [4.7 Entwurfsvorgaben](#47-entwurfsvorgaben)
  - [4.8 Intervallpolynom](#48-intervallpolynom)
  - [4.9 Unsichere Parameter](#49-unsichere-parameter)
- [5. Die Bereiche lesen](#5-die-bereiche-lesen)
  - [5.1 Blockschaltbild](#51-blockschaltbild)
  - [5.2 Zeitantworten](#52-zeitantworten)
  - [5.3 Empfindlichkeit und komplementäre Empfindlichkeit](#53-empfindlichkeit-und-komplementäre-empfindlichkeit)
  - [5.4 Offener Kreis: Bode-Diagramm und Nyquist-Diagramm](#54-offener-kreis-bode-diagramm-und-nyquist-diagramm)
  - [5.5 Modelle: Zustandsraum und Übertragungsfunktionen](#55-modelle-zustandsraum-und-übertragungsfunktionen)
  - [5.6 Gütebewertung](#56-gütebewertung)
  - [5.7 Normen und Singulärwerte](#57-normen-und-singulärwerte)
- [6. Robustheit analysieren](#6-robustheit-analysieren)
  - [6.1 Robuste Stabilität](#61-robuste-stabilität)
  - [6.2 Robuste Güte und Grenzen](#62-robuste-güte-und-grenzen)
  - [6.3 Mehrere Ein- und Ausgänge](#63-mehrere-ein--und-ausgänge)
  - [6.4 Intervallpolynom und Satz von Kharitonov](#64-intervallpolynom-und-satz-von-kharitonov)
  - [6.5 Strukturierte Unsicherheit und μ](#65-strukturierte-unsicherheit-und-μ)
- [7. Robuste Regelung entwerfen](#7-robuste-regelung-entwerfen)
  - [7.1 Klassisches Loop-Shaping](#71-klassisches-loop-shaping)
  - [7.2 H∞-Entwurf](#72-h-entwurf)
  - [7.3 Gemischte Empfindlichkeit](#73-gemischte-empfindlichkeit)
  - [7.4 H∞-Loop-Shaping](#74-h-loop-shaping)
  - [7.5 Zwei Freiheitsgrade](#75-zwei-freiheitsgrade)
  - [7.6 Urteile der Entwurfsvorgaben](#76-urteile-der-entwurfsvorgaben)
  - [7.7 Vergleich der Entwürfe](#77-vergleich-der-entwürfe)
  - [7.8 Modellreduktion](#78-modellreduktion)
  - [7.9 Digitale Regelung](#79-digitale-regelung)
  - [7.10 D–K-Iteration](#710-dk-iteration)
  - [7.11 Lineare Matrixungleichungen (LMI)](#711-lineare-matrixungleichungen-lmi)
  - [7.12 Analyse mit LMIs](#712-analyse-mit-lmis)
  - [7.13 Entwurf mit LMIs](#713-entwurf-mit-lmis)
  - [7.14 H2-Regelung und Kalman-Filter](#714-h2-regelung-und-kalman-filter)
  - [7.15 LQG und Wiederherstellung der Schleifenübertragung](#715-lqg-und-wiederherstellung-der-schleifenübertragung)
  - [7.16 Gain-Scheduling und LPV](#716-gain-scheduling-und-lpv)
  - [7.17 Reglerreduktion](#717-reglerreduktion)
  - [7.18 Abtastregelung](#718-abtastregelung)
  - [7.19 Vergleich der robusten Entwürfe](#719-vergleich-der-robusten-entwürfe)
- [8. Die Eingaben schreiben: Übersicht](#8-die-eingaben-schreiben-übersicht)
- [9. Übungen](#9-übungen)
  - [9.1 Selbsttest-Übungen](#91-selbsttest-übungen)
  - [9.2 Entwurfsaufgaben](#92-entwurfsaufgaben)
- [10. Speichern, teilen und exportieren](#10-speichern-teilen-und-exportieren)
- [11. Das Lehrbuch](#11-das-lehrbuch)
<!-- END:toc -->

## 1. Einführung

### 1.1 Was GammaDelta ist

GammaDelta (γΔ: die Schranke γ der H∞-Norm und die Unsicherheit Δ) ist ein Simulator für robuste Regelung, der im Browser läuft. Ein Regelkreis aus einer Strecke G und einem Regler K wird nicht gegen ein einzelnes Modell, sondern gegen eine ganze Menge von Strecken untersucht:

L = GK,　S = (I + L)⁻¹,　T = L(I + L)⁻¹

Sie wählen eine Strecke (ein Beispiel oder eigene Matrizen oder Übertragungsfunktionen), beschreiben ihre Unsicherheit (Bereiche ihrer Parameter und eine Totzeit, überdeckt von einem Gewicht W_I) und entwerfen einen Regler: PID, klassisches Loop-Shaping, H∞ gemischte Empfindlichkeit, H∞-Loop-Shaping oder eine Entkopplung für mehrere Kreise. Die Bereiche zeigen die Empfindlichkeitsfunktionen gegenüber ihren Gewichten, die robuste Stabilität nach dem Small-Gain-Theorem, die robuste Güte und ihre Grenzen, Normen und Singulärwerte, den Satz von Kharitonov für Intervallpolynome, den Vergleich der Entwürfe, die Modellreduktion und die digitale Regelung. Entwurfsaufgaben geben jedem Studierenden eine eigene Aufgabe und bewerten den Entwurf.

Er wurde für Vorlesungen über robuste Regelung und für das Lehrbuch *Hands-On Robust Control* gemacht. Er ist die dritte App einer Familie, nach SigmaOmega (klassische Regelungstechnik) und LambdaPhi (moderne Regelungstechnik), und funktioniert genauso.

### 1.2 Systemvoraussetzungen

Eine einzige HTML-Datei, in einem aktuellen Chrome, Edge, Firefox oder Safari; nichts zu installieren. Alle Berechnungen laufen im Browser, und die Einstellungen werden nirgendwohin gesendet. Die Formeln (die Zustandsgleichungen und Übertragungsfunktionen der Bereiche, die Formeln der Karte „Regler“) setzt MathJax, das aus dem Internet geladen wird; ohne Verbindung erscheinen sie als einfacher Text. Ein Link der Web-Ausgabe des Lehrbuchs öffnet GammaDelta mit den Einstellungen seines Beispiels oder seiner Aufgabe.

### 1.3 Schreibweise der Namen

Die Namen auf dem Bildschirm sind **fett** geschrieben. Ein Element eines Abschnitts der Einstellungen wird „Abschnitt › Element“ geschrieben (zum Beispiel **Unsicherheit der Strecke › Eine Menge von Strecken bilden**), ein Element eines Menüs „Menü › Element“ (zum Beispiel **Datei › Link kopieren**).

## 2. Schnellstart

1. Öffnen Sie GammaDelta. Die Strecke ist das **Zwei-Massen-System (Motordrehzahl)**: ein Motor und eine Last, verbunden durch eine elastische Welle, mit einer Resonanz. Der Regler ist **H∞ gemischte Empfindlichkeit** mit den Standardgewichten; die Bereiche zeigen das **Blockschaltbild**, die **Zeitantwort des Ausgangs**, das **Bode-Diagramm der Empfindlichkeit und der komplementären Empfindlichkeit**, das **Bode-Diagramm des offenen Kreises** und die **Gütebewertung**.
2. Wählen Sie in **Systemaufbau** die **Unsicherheit der Strecke**, aktivieren Sie **Eine Menge von Strecken bilden** und drücken Sie **Gewicht an die Menge anpassen**. Die Lastträgheit reicht nun von der Hälfte bis zum Doppelten ihres Werts, und das Gewicht W_I überdeckt die relativen Fehler der Menge.
3. Wählen Sie in **Analyse und Entwurf** die **Robuste Stabilität**: Sie zeigt ‖W_I T‖∞, das Urteil des Small-Gain-Theorems und ob jede Strecke der Menge einen stabilen Kreis ergibt.
4. Ändern Sie in **Systemaufbau › Regler** die Bandbreite ω_B von W_S und beobachten Sie, wie sich |S|, |T| und die Antworten ändern; oder wählen Sie eine andere Art von Regler und vergleichen Sie die Entwürfe (7.7).
5. **Datei › Link kopieren** liefert einen Link, der diese Einstellungen öffnet.

<!-- shot: overview -->
![Der erste Bildschirm](img/overview.de.png)

## 3. Der Bildschirm

### 3.1 Kopfzeile und Menüleiste

Die Kopfzeile enthält den Namen, die Sprache (日本語, English, 中文（简体）, 한국어, ไทย, Français, Deutsch, Español, Português, Русский; die Einstellungen bleiben, wie sie sind, und dieses Handbuch ist in jeder davon geschrieben) und die Version, die das Änderungsprotokoll öffnet. Die Menüleiste hat diese Menüs:

| Menü | Funktion |
|---|---|
| **Datei** | **Datei öffnen** (früher gespeicherte Einstellungen), **In Datei speichern** (die Einstellungen in einer JSON-Datei), **Link kopieren** (ein Link mit den Einstellungen in seiner Adresse), **Auf Standardwerte zurücksetzen** und **Ergebnisse exportieren** (10) |
| **Diagramme** | Die Bereiche der Diagramme und Modelle, in fünf Gruppen: **Regelkreis**, **Strecke**, **Regler**, **Empfindlichkeit und komplementäre Empfindlichkeit** und **Offener Kreis** (3.3). Die Liste bleibt offen, und beliebig viele können gewählt werden. In den Gruppen Strecke, Regler sowie Empfindlichkeit und komplementäre Empfindlichkeit lassen die Elemente die Wörter der Überschrift weg (**Zustandsraummodell**, **Übertragungsfunktion**, **Bode-Diagramm**, …); die Überschrift des Bereichs und der Tooltip des Elements nennen den vollen Namen |
| **Systemaufbau** | Der gezeigte Abschnitt der Einstellungen (3.2): **Strecke**, **Unsicherheit der Strecke**, **Streckenänderungen (Simulation)**, **Unsichere Parameter**, **Regler**, **Führungsgröße**, **Störung**, **Messrauschen**, **Stellgrößenbegrenzung**, **Entwurfsvorgaben**, **Intervallpolynom** |
| **Analyse und Entwurf** | Die Felder für Analyse und Entwurf, unter nummerierten Themen nebeneinander: 1. Robustheitsanalyse: **Normen und Singulärwerte**, **Robuste Stabilität**, **Robuste Güte und Grenzen**, **Intervallpolynom und Satz von Kharitonov**; 2. H∞-Regelung: **H∞-Entwurf**, **Entwurf mit gemischter Empfindlichkeit**, **H∞-Loop-Shaping**; 3. Strukturierte Unsicherheit und μ: **Struktur der Unsicherheit**, **Parameterebene**, **Strukturierter Singulärwert μ**, **D–K-Iteration**; 4. Lineare Matrixungleichungen: **Lineare Matrixungleichungen (LMI)**, **Analyse mit LMIs**, **Entwurf mit LMIs**; 5. H2-Regelung, LQG und LPV: **H2-Regelung und Kalman-Filter**, **LQG und Wiederherstellung der Schleifenübertragung**, **Gain-Scheduling und LPV**; 6. Modellreduktion und digitale Regelung: **Modellreduktion**, **Digitale Regelung**, **Reglerreduktion**, **Abtastregelung**; 7. Bewertung und Vergleich: **Urteile der Entwurfsvorgaben**, **Gütebewertung**, **Vergleich der Entwürfe**, **Vergleich der robusten Entwürfe** |
| **Übungen** | Die Selbsttest-Übungen und die Entwurfsaufgaben, nach Themen in der Reihenfolge der Kapitel des Lehrbuchs gruppiert (9) |
| **Ansicht** | Die Bereiche in **1 Spalte**, **2 Spalten** oder **Nebeneinander**; **Anordnung zurücksetzen** (3.4); **Eigene Fenster wieder öffnen** (wenn welche offen waren) |
| **Hilfe** | Dieses Handbuch (**⧉** öffnet es in einem eigenen Fenster) |

Auf einem Telefon zeigt die Seite entweder die Einstellungen oder die Bereiche, gewählt mit den zwei Schaltflächen einer Leiste am unteren Bildschirmrand.

### 3.2 Die Einstellungen

Der Einstellungsbereich links zeigt jeweils einen Abschnitt, gewählt in **Systemaufbau**; ein Klick auf einen Teil des Blockschaltbilds zeigt den Abschnitt seiner Einstellung. **≪** darüber klappt ihn zu einer schmalen Schaltfläche ein (**≫** zeigt ihn wieder), **⇔** verbreitert ihn auf die halbe Fensterbreite, und sein rechter Rand lässt sich ziehen. **⧉** oben rechts in einem Abschnitt öffnet ihn in einem eigenen Fenster.

Jede Änderung wird sofort neu berechnet und zeichnet alle Bereiche neu. Eine Zahl wird kurz nach dem letzten Tastendruck übernommen; ein Wert außerhalb seines Bereichs wird beim Verlassen des Feldes markiert und nicht verwendet. Eine Matrix oder ein Ausdruck, der nicht gelesen werden kann, wird mit seiner Meldung markiert, und der letzte fehlerfreie bleibt erhalten.

### 3.3 Die Bereiche

Die Bereiche rechts werden in **Diagramme** und **Analyse und Entwurf** gewählt:

| Gruppe | Bereiche |
|---|---|
| **Regelkreis** | **Blockschaltbild** (5.1), **Zeitantwort des Ausgangs**, **Zeitantwort des Eingangs** (5.2) |
| **Strecke** | **Zustandsraummodell der Strecke**, **Übertragungsfunktion der Strecke** (5.5), **Menge der Strecken und Gewicht** (4.5), **Zustandsraummodell der verallgemeinerten Strecke** (5.5) |
| **Regler** | **Zustandsraummodell des Reglers**, **Übertragungsfunktion des Reglers** (5.5) |
| **Empfindlichkeit und komplementäre Empfindlichkeit** | **Bode-Diagramm der Empfindlichkeit und der komplementären Empfindlichkeit** (5.3), **Übertragungsfunktionen von S und T**, **Übertragungsfunktionen der Gewichte** (5.5) |
| **Offener Kreis** | **Bode-Diagramm des offenen Kreises**, **Nyquist-Diagramm** (5.4) |
| Analyse und Entwurf | die Bereiche der Kapitel 5 bis 7 |

Ein Bereich, den die Einstellungen nicht nutzen (zum Beispiel **H∞-Loop-Shaping** mit einem PID-Regler), sagt dies. Die Bereiche **Selbsttest-Übung** und **Entwurfsaufgabe** kommen aus dem Menü **Übungen**.

### 3.4 Bereiche verschieben und ihre Größe ändern

Jeder Bereich hat oben Schaltflächen: **⠿** (oben links) verschiebt ihn (ziehen Sie ihn in eine andere Zeile, neben einen anderen Bereich oder zwischen zwei Zeilen; oder nutzen Sie die Pfeiltasten), **⧉** öffnet ihn in einem eigenen Fenster, **⇤** legt ihn unter den Einstellungsbereich (**⇥** bringt ihn zurück), und **×** blendet ihn aus (über sein Menü wieder einblenden). Der untere Rand eines Bereichs legt seine Höhe fest, und die Grenze zwischen zwei nebeneinanderliegenden Bereichen teilt ihre Breiten; ein Doppelklick stellt die erste Größe wieder her. Die Anordnung wird im Browser gespeichert; **Ansicht › Anordnung zurücksetzen** stellt die erste wieder her.

## 4. Das System einstellen

### 4.1 Die Beispielstrecken

**Strecke › Modell** wählt eine dieser Strecken. Unter der Auswahl zeigt eine Skizze die Strecke mit den Symbolen ihrer Parameter, ihrem Eingang $u$ (rot) und ihrem Ausgang $y$ (blau); es folgen ihre Parameter, bei einem physikalischen Modell mit Einheiten. Bei einem physikalischen Modell (die Zwei-Massen-Systeme, das Feder-Masse-Dämpfer-System, die Destillationskolonne und das Vier-Tank-System) listet die Karte dann ihre **Zustände** (Symbol, Bedeutung, Einheit, in der Reihenfolge ihres Zustandsraummodells) und ihren **Anfangszustand** $x(0)$, ein Feld je Zustand: Die Zeitantworten addieren die freie Antwort des Kreises aus $x(0)$ (der Regler beginnt bei 0) zu den Antworten auf die Signale; die Messgrößen der Entwurfsvorgaben bleiben die des Sprungs aus der Ruhe. Bei den übrigen Strecken (PT1-Glied, PT1-Glied mit instabiler Nullstelle, instabiles System erster Ordnung und eingegebene Strecken) hat die Karte einen **Anfangszustand** für jeden Zustand des Zustandsraummodells der Strecke: die Zustände der eingegebenen Matrizen oder der Realisierung der Übertragungsfunktion, die der Bereich **Zustandsraummodell der Strecke** zeigt.

| Strecke | Was sie zeigt |
|---|---|
| **Zwei-Massen-System (Motordrehzahl)** | Ein Motor und eine Last, verbunden durch eine elastische Welle (Trägheiten, Steifigkeit und Dämpfung der Welle, Reibung); die Drehzahl des Motors wird gemessen. Die Resonanz der Welle ist das durchgehende Beispiel des Lehrbuchs |
| **Zwei-Massen-System (Lastdrehzahl)** | Dasselbe System mit gemessener Lastdrehzahl: schwerer zu regeln, da die Welle zwischen Eingang und Ausgang liegt |
| **PT1-Glied** | K/(Ts + 1): die einfachste Strecke, mit einer Totzeit aus **Unsicherheit der Strecke** |
| **Feder-Masse-Dämpfer** | Eine schwach gedämpfte Resonanz (Masse, Dämpfung, Steifigkeit) |
| **PT1-Glied mit instabiler Nullstelle** | Eine Nullstelle in der rechten Halbebene, die die Bandbreite begrenzt (6.2) |
| **Instabiles System erster Ordnung** | Ein instabiler Pol mit einer Stellgliedverzögerung, der eine Bandbreite darüber verlangt (6.2) |
| **Destillationskolonne (2 × 2)** | Eine Strecke, deren Verstärkung stark von der Richtung des Eingangs abhängt (6.3) |
| **Vier-Tank-System (2 × 2)** | Das linearisierte Vier-Tank-System (Querschnitte, Pumpenkonstanten, Aufteilung der Ventile) |

### 4.2 Eine eigene Strecke eingeben

**Strecke › Modell** bietet auch **Zustandsraummodell (eingegeben)** und **Übertragungsfunktion (eingegeben)**:

- **Zustandsraummodell (eingegeben)**: die Matrizen A, B, C, D wie in MATLAB geschrieben, die Zeilen durch ; oder einen Zeilenumbruch getrennt: `[0 1; -10 -2]`. `D = 0` ist die Nullmatrix.
- **Übertragungsfunktion (eingegeben)**: jeder Eintrag ein Ausdruck in s, etwa `10/(s^2 + 2 s + 10)` oder `1/(s + 1)(0.5 s + 1)` (ein Produkt darf ohne * geschrieben werden und bindet stärker als /). Mehrere Einträge bilden eine Matrix, die Einträge durch Kommas und die Zeilen durch ; getrennt: `[12.8/(16.7 s + 1), -18.9/(21 s + 1); 6.6/(10.9 s + 1), -19.4/(14.4 s + 1)]`. Jeder Eintrag wird gekürzt.

Die Strecke hat so viele Eingänge wie Ausgänge (höchstens 4) und höchstens 20 Zustände, und jeder Eintrag ist proper. Ein Text wird beim Verlassen des Feldes gelesen. Eine eingegebene Strecke hat keine Parameter: Ihre Menge von Strecken besteht nur aus ihrer Totzeit, und kein Parameter kann variiert werden.

### 4.3 Der Regler

**Regler › Art** wählt den Regler K (u = K e, e = r − y):

| Art | Einstellungen |
|---|---|
| **PID-Regler** | **Proportionalverstärkung** K_P, **Integrierverstärkung** K_I, **Differenzierverstärkung** K_D und **Filter des D-Anteils** τ. Bei mehreren Kreisen ein PID je Kreis, sein Vorzeichen aus G(0) |
| **H∞ gemischte Empfindlichkeit** | Die Gewichte W_S (**Bandbreite von S** ω_B, **Steigungsfaktor von W_S** M, **Schranke von \|S\| bei tiefen Frequenzen** A), W_T (**Bandbreite von T** ω_T, die Schranken M_T und A_T von \|T\|) und W_u (**Gewicht auf u**) sowie **γ / γ_opt**: Der Regler wird für ein γ etwas über dem kleinsten γ_opt berechnet (7.2, 7.3) |
| **Entkopplung G(0)⁻¹ mit PID** | Für mehrere Kreise: G(0)⁻¹, gefolgt vom selben PID in jedem Kreis (6.3) |
| **Loop-Shaping (Verstärkung, PI, Lead, Kerbfilter, Filter)** | K(s) = k · (s + ω_I)/s · Lead oder Lag · Kerbfilter · Tiefpass; eine Frequenz 0 lässt das Glied weg (7.1) |
| **H∞-Loop-Shaping (Glover–McFarlane)** | Der Kompensator des Loop-Shapings ist das Formgewicht W₁, und der Regler K∞, der G W₁ robust stabilisiert, folgt darauf, K = W₁ K∞; **γ / γ_min**. Bei mehreren Kreisen richtet **Mehrere Kreise: W₁ enthält G(0)⁻¹** die Kreise bei tiefen Frequenzen aus (7.4) |

Jede Übertragungsfunktion der Karte, K(s) (oder das Formgewicht W₁(s) oder bei der Entkopplung der PID C(s) jedes Kreises), W_S(s), W_T(s), W_u und F(s), steht in einem eigenen Rahmen, ihre Formel unmittelbar vor ihren Parametern, und die Reiter unter **Art** (K(s), W₁(s) oder C(s), γ, W_S(s), W_T(s), W_u, F(s)) wählen den gezeigten Rahmen (die Pfeiltasten wechseln zwischen ihnen); eine neue Art von Regler zeigt ihren ersten Reiter, den Regler selbst. Der Rahmen **H∞-Entwurf** (Reiter γ) enthält γ / γ_opt oder γ / γ_min. Außer beim H∞-Entwurf dienen die Gewichte nur zur Bewertung der Güte (Bereiche von S und T, robuste Güte). Das **Vorfilter der Führungsgröße F(s)** = 1/(s/ω_F + 1)ⁿ (seine **Bandbreite des Vorfilters** und **Ordnung des Vorfilters**; ω_F = 0: keines) gibt jedem Regler einen zweiten Freiheitsgrad (7.5).

### 4.4 Führungsgröße, Störung, Rauschen, Begrenzung und Endzeit

- **Führungsgröße**: die Führungsgröße r₁ der Zeitantworten, ein **Sprung**, eine **Rampe** oder ein **Sinussignal**, mit ihrer **Amplitude** (und der **Kreisfrequenz ω (rad/s)** eines Sinus), oder **Keine (Antwort ohne Eingang)**: r = 0, sodass die Zeitantworten nur die Antwort aus dem **Anfangszustand** der Strecke (4.1) zeigen, gegebenenfalls mit Störung und Rauschen. r im Blockschaltbild öffnet diesen Abschnitt.
- **Störung**: keine, ein Sprung oder ein Sinus, addiert **Am Eingang der Strecke (u + d)** oder **Am Ausgang der Strecke (y + d)**, auf einem Kanal einer Mehrgrößenstrecke, ab der **Startzeit t₀ (s)**. Das Blockschaltbild zeichnet sie, wenn ihre Amplitude nicht 0 ist.
- **Messrauschen**: seine **Standardabweichung σ (0: keine)**, addiert zu jedem gemessenen Ausgang (e = r − (y + n)); normalverteilte Pseudozufallszahlen, jedes Mal gleich.
- **Stellgrößenbegrenzung**: **Jeden Eingang auf |u| ≤ u_max begrenzen** mit dem **Größter Eingang u_max**. Jeder vom Regler berechnete Eingang wird vor der Strecke begrenzt, und die Zeitantworten werden schrittweise simuliert. Es gibt kein Anti-Windup: Ein Integrator integriert weiter, solange der Eingang begrenzt ist. Das Blockschaltbild zeichnet ihren Block und der Bereich Zeitantwort des Eingangs die Grenzen ±u_max.

Die **Endzeit (s)** der Zeitantworten wird oben im Bereich **Zeitantwort des Ausgangs** eingestellt (und in **Zeitantwort des Eingangs**; ein Wert für beide). Die Entwurfsvorgaben und der Vergleich der Entwürfe werden unabhängig von diesen Signalen an der Sprungantwort ohne Begrenzung gemessen.

### 4.5 Unsicherheit der Strecke

**Unsicherheit der Strecke › Eine Menge von Strecken bilden** bildet eine Menge von Strecken um die nominale: bis zu zwei Parameter, variiert über Bereiche, die als Faktoren ihrer Nennwerte angegeben werden (zum Beispiel 0,5 bis 2), mit den **Punkte je Bereich**, und eine **Größte Totzeit (s)**. **Fehler** wählt den relativen (multiplikativen) oder additiven Fehler. Das Gewicht

W_I(s) = (τ s + r₀)/((τ/r∞) s + 1)

soll die relativen Fehler |G_k − G|/|G| jeder Strecke der Menge bei jeder Frequenz überdecken; seine r₀, r∞ und τ lassen sich eingeben, oder **Gewicht an die Menge anpassen** bestimmt sie (r₀ aus dem Fehler bei tiefen Frequenzen, r∞ aus seinem größten Wert und das kleinste überdeckende τ). Die Menge steht dann für G(I + W_I Δ) mit ‖Δ‖∞ ≤ 1.

Der Bereich **Menge der Strecken und Gewicht** zeichnet die Verstärkungen der Strecken der Menge über dem nominalen |G| und ihre relativen Fehler unter |W_I|, mit der Zahl der Strecken, ob das Gewicht die Menge überdeckt, dem größten Verhältnis von Fehler zu Gewicht und W_I(s).

<!-- shot: set -->
![Die Menge der Strecken (Lastträgheit 0,5- bis 2-fach) und das angepasste Gewicht](img/set.de.png)

### 4.6 Streckenänderungen (Simulation)

Dieser Abschnitt ändert die Strecke der Simulation, während der Regler der der nominalen Strecke bleibt:

- **Verstärkungsfehler der Strecke**: G(I + E) (am Eingang) oder (I + E)G (am Ausgang) mit E = diag(e₁, e₂, …), die **Relative Fehler** als Liste. Ihre Antworten werden gestrichelt gezeichnet, und der Bereich Gütebewertung sagt, ob dieser Kreis stabil ist. Bei einer Mehrgrößenstrecke können kleine Fehler am Eingang einen auf der Inversen beruhenden Regler aus dem Gleichgewicht bringen (6.3).
- **Einen Parameter der Strecke variieren**: ein **Parameter**, multipliziert mit jedem der **Faktoren**; die Antworten und |S| dieser Strecken werden über die nominalen gezeichnet, mit der Stabilität jedes Kreises.

### 4.7 Entwurfsvorgaben

**Entwurfsvorgaben** legt die Grenzen der Sprungantwort von r₁ nach y₁ fest (0: nicht gefordert): **Überschwingen ≤ (%)**, **Ausregelzeit ≤ (s)** und **Größtes |u| ≤**, und mit **Auch für jede Strecke der Menge** auch für die ungünstigste Strecke der Menge. Auch die Urteile über nominale Güte, robuste Stabilität und robuste Güte können gefordert werden. Der Bereich **Urteile der Entwurfsvorgaben** zeigt, ob der Regler sie erfüllt (7.6). Das Überschwingen wird vom Endwert aus gemessen.

### 4.8 Intervallpolynom

**Intervallpolynom** gibt p(s) = a₀ + a₁s + … + aₙsⁿ mit jedem aᵢ zwischen seinen **Untere Schranken** und **Obere Schranken** (ab a₀ aufwärts, durch Kommas oder Leerzeichen getrennt) und das **Größtes ω der Wertemengen** an. Der Bereich **Intervallpolynom und Satz von Kharitonov** prüft es (6.4).

### 4.9 Unsichere Parameter

**Unsichere Parameter** gibt den Bereich jedes Parameters der Strecke in Prozent seines Werts an: p = p₀(1 + (pct/100)δ) mit −1 ≤ δ ≤ 1 (0 %: sicher). Das gilt für die Zwei-Massen-Systeme, das Feder-Masse-Dämpfer-System und das PT1-Glied, deren Modelle so geschrieben sind, dass jeder Parameter nur einmal vorkommt (je ein reeller skalarer Block von Δ). Die Felder **Struktur der Unsicherheit**, **Parameterebene** und **Strukturierter Singulärwert μ** verwenden sie (6.5).

Mit **Nicht modellierte Dynamik am Eingang: W_I Δ_I (W_I der Karte Unsicherheit der Strecke)** wird die nicht modellierte Dynamik am Eingang der Strecke, G(I + W_I Δ_I) mit ‖Δ_I‖∞ ≤ 1 und dem Gewicht W_I aus 4.5, als voller komplexer Block nach den reellen Parametern hinzugefügt; die Reserve k_m und die Ebene sind dann die der reellen Parameter mit Δ_I = 0.

## 5. Die Bereiche lesen

### 5.1 Blockschaltbild

Das Blockschaltbild zeigt das System, das die Einstellungen beschreiben, gezeichnet aus den Teilen, die sie verwenden: das Vorfilter, der Regler mit seiner Struktur (die Anteile des PID, die Glieder des Loop-Shapings, K∞ und W₁, die Gewichte W_S, W_u, W_T der gemischten Empfindlichkeit mit z₁, z₂, z₃) und den Werten seiner Parameter, der digitale Regler mit Abtaster und Halteglied, die Strecke, die Verstärkungsfehler, die Unsicherheit W_I Δ der Menge, die Störung, das Rauschen und die Begrenzung. Ein Klick auf einen Teil öffnet seine Einstellung.

**Zeigen** wählt **Regelkreis** oder **Verallgemeinerte Strecke**. Die verallgemeinerte Strecke P (Eingänge w, u; Ausgänge z, y) wird mit dem Regler darunter gezeichnet: die Strecke der gemischten Empfindlichkeit (mit der Unsicherheit Δ der Menge der Strecken, w_Δ und z_Δ) oder beim H∞-Loop-Shaping die Strecke seines Problems der teilerfremden Faktoren. **Datei › Ergebnisse exportieren** speichert das Bild als PNG oder SVG.

<!-- shot: genplant -->
![Die verallgemeinerte Strecke der gemischten Empfindlichkeit mit der Unsicherheit der Menge](img/genplant.de.png)

### 5.2 Zeitantworten

**Zeitantwort des Ausgangs** zeichnet die Ausgänge y mit der Führungsgröße r; **Zeitantwort des Eingangs** zeichnet die Eingänge u (mit der Grenze von |u| aus den Entwurfsvorgaben und bei Begrenzung ±u_max). Die Strecken mit variiertem Parameter oder mit Verstärkungsfehlern werden über die nominale Antwort gezeichnet. Es sind die Antworten auf Führungsgröße, Störung und Rauschen aus 4.4; mit den Standardwerten die Sprungantwort.

### 5.3 Empfindlichkeit und komplementäre Empfindlichkeit

**Bode-Diagramm der Empfindlichkeit und der komplementären Empfindlichkeit** zeichnet |S| und |T| (bei mehreren Kreisen ihre Singulärwerte) unter den Schranken 1/|W_S| und 1/|W_T|: Wo eine Kurve unter ihrer Schranke bleibt, ist die gewichtete Funktion kleiner als 1. Ein kleines |S| bei tiefen Frequenzen bedeutet gutes Folgen und gute Störunterdrückung; ein kleines |T| bei hohen Frequenzen bedeutet Robustheit gegenüber Modellfehlern und Rauschen; S + T = I verhindert, dass beide bei derselben Frequenz klein sind.

### 5.4 Offener Kreis: Bode-Diagramm und Nyquist-Diagramm

**Bode-Diagramm des offenen Kreises** zeichnet die Verstärkungen von G, K und L = GK und die Phase von L, mit der Durchtrittsfrequenz; mit **Loop-Shaping** kommen die Schranken |W_S| + 1 (|L| darüber bei tiefen Frequenzen) und 1/(|W_T| + 1) (|L| darunter bei hohen Frequenzen) hinzu. **Nyquist-Diagramm** zeichnet L(jω) mit dem Punkt −1 und dem Kreis der Vektorreserve; mit einer Menge von Strecken die Kreise |W_I L| um L(jω), rot, wo ein Kreis −1 enthält. Phase, Reserven und Nyquist-Diagramm gelten nur für einen einschleifigen Kreis (ein Eingang, ein Ausgang).

### 5.5 Modelle: Zustandsraum und Übertragungsfunktionen

- **Zustandsraummodell der Strecke**: die Matrix [A B; C D] von G, ihre Zeilen und Spalten mit x, u und y beschriftet.
- **Übertragungsfunktion der Strecke**, **Übertragungsfunktion des Reglers**: jeder Eintrag als gekürzter Quotient von Polynomen (Pole und Nullstellen, die sich aufheben, entfernt, Nenner normiert), mit seinen Polen und Nullstellen. G_ij führt vom Eingang u_j zum Ausgang y_i; K_ij von der Regelabweichung e_j zum Eingang u_i.
- **Zustandsraummodell des Reglers**: [A_K B_K; C_K D_K] von K.
- **Zustandsraummodell der verallgemeinerten Strecke**: [A B₁ B₂; C₁ D₁₁ D₁₂; C₂ D₂₁ D₂₂] der verallgemeinerten Strecke des Blockschaltbilds, ihre Zeilen und Spalten mit den Zuständen von G und der Gewichte (x_S (W_S), …), den Eingängen w, u und den Ausgängen z, y beschriftet, mit den Größen der Blöcke.
- **Übertragungsfunktionen von S und T**: jeder Eintrag von S = (I + GK)⁻¹ und T = GK(I + GK)⁻¹ (S_ij und T_ij von r_j nach e_i und y_i).
- **Übertragungsfunktionen der Gewichte**: W_S, W_T und W_u, W_I bei aktiver Menge von Strecken und das Formgewicht W₁ des H∞-Loop-Shapings, jeweils mit seinem Zweck.

### 5.6 Gütebewertung

**Gütebewertung** listet die Ergebnisse der Einstellungen auf: ob der geschlossene Kreis stabil ist, γ_opt und das γ des Reglers (H∞-Regler), die H∞-Normen ‖S‖∞, ‖T‖∞, ‖W_S S‖∞, ‖W_T T‖∞, ‖W_u KS‖∞ und ‖[W_S S; W_u KS; W_T T]‖∞, die Amplituden-, Phasen- und Vektorreserve (1/‖S‖∞), die Ordnung des Reglers, die Spitze von |u| in der Sprungantwort, den größten Realteil der Pole des geschlossenen Kreises und die Pole selbst sowie die Stabilität der Kreise mit Verstärkungsfehlern oder variiertem Parameter.

### 5.7 Normen und Singulärwerte

**Normen und Singulärwerte** zeichnet die Singulärwerte des gewählten **System** über der Frequenz: G, L, S, T, KS oder bei mehreren Kreisen S_I und T_I am Eingang. Er gibt die H∞-Norm mit ihrer Frequenz und die H2-Norm an, die Singulärwertzerlegung bei **SVD bei ω₀ (rad/s)** mit den Hauptrichtungen von Eingang und Ausgang und der Konditionszahl σ₁/σ₂, das Relative-Gain-Array Λ(ω₀) und bei zwei Eingängen die Verstärkung in der **Eingangsrichtung θ (°)**.

## 6. Robustheit analysieren

### 6.1 Robuste Stabilität

**Robuste Stabilität** prüft den Kreis gegen das Gewicht W_I der Menge (4.5): Sie zeichnet |T| unter 1/|W_I| und |W_I T| und gibt ‖W_I T‖∞ mit seiner Frequenz, das Urteil des Small-Gain-Theorems (robust stabil, wenn ‖W_I T‖∞ < 1), die Stabilitätsreserve 1/‖W_I T‖∞ und die einzeln geprüften Strecken der Menge an (eine Totzeit über ihre Padé-Approximation 2. Ordnung).

Der Small-Gain-Test ist hinreichend, nicht notwendig: Im Bildschirmfoto ist das Gewicht erster Ordnung, das die Resonanz der Menge überdeckt, groß, sodass der Test nein sagt, obwohl jede Strecke der Menge einen stabilen Kreis ergibt. Ein Gewicht höherer Ordnung oder eine genauer beschriebene Menge wäre weniger konservativ.

<!-- shot: robust -->
![Robuste Stabilität des H∞-Loop-Shapings über der Menge](img/robust.de.png)

### 6.2 Robuste Güte und Grenzen

**Robuste Güte und Grenzen** zeichnet |W_S S|, |W T| und ihre Summe, wobei W das W_I der Menge oder sonst W_T ist, mit den drei Urteilen: nominale Güte (‖W_S S‖∞ < 1), robuste Stabilität (‖W T‖∞ < 1) und robuste Güte (‖|W_S S| + |W T|‖∞ < 1, für einen Eingang und einen Ausgang). Er zeichnet ln|S| über einer linearen Frequenzachse mit dem Bodeschen Empfindlichkeitsintegral (berechnet und nach seiner Formel aus den instabilen Polen) und gibt die instabilen Nullstellen und Pole von G mit den unteren Schranken |W_S(z)| und |W(p)| an, die sie setzen: Eine langsame instabile Nullstelle begrenzt die Bandbreite von oben, ein schneller instabiler Pol von unten. Probieren Sie **PT1-Glied mit instabiler Nullstelle** und **Instabiles System erster Ordnung**.

### 6.3 Mehrere Ein- und Ausgänge

Bei einer 2 × 2-Strecke zeigt **Normen und Singulärwerte**, wie stark die Verstärkung von der Richtung des Eingangs abhängt (Konditionszahl und Relative-Gain-Array). Die **Entkopplung G(0)⁻¹ mit PID** invertiert die Strecke bei tiefen Frequenzen; **Streckenänderungen (Simulation) › Verstärkungsfehler der Strecke** zeigt dann, wie kleine Fehler am Eingang sie verderben können, und **Vergleich der Entwürfe** vergleicht sie mit gemischter Empfindlichkeit und H∞-Loop-Shaping über jede Kombination der Vorzeichen der Fehler, mit der Kopplung (dem größten |y₂| nach einem Sprung von r₁).

### 6.4 Intervallpolynom und Satz von Kharitonov

**Intervallpolynom und Satz von Kharitonov** prüft das Intervallpolynom aus 4.8: die vier Kharitonov-Polynome, ihre Stabilität und Wurzeln und das Urteil (jedes Polynom der Familie ist stabil, wenn die vier es sind); und die Wertemengen p(jω) – Rechtecke – bei 31 Frequenzen bis zum größten ω, mit der Angabe, ob eine davon auf einem feinen Raster den Ursprung enthält (die Nullausschlussbedingung).

### 6.5 Strukturierte Unsicherheit und μ

Die unsicheren Parameter aus 4.9, aus der Strecke herausgezogen und mit dem Regler geschlossen, ergeben den Kreis M–Δ mit Δ = diag(δ₁, δ₂, …).

**Struktur der Unsicherheit** zeigt die Blöcke von Δ mit ihren Bereichen, die Größe von M(s) und den größten Fehler von F_u(P, Δ) gegenüber dem Modell an den Ecken des Quaders (die Prüfung der LFT).

**Parameterebene** zeigt die Stabilität des Kreises auf einem Gitter zweier Parameter (über dem Diagramm gewählt; die anderen nominal), mit dem Quader der Bereiche, dem größten Quader, in dem jeder Kreis stabil ist (die Reserve k_m der reellen Parameter), und dem Quader, den der Small-Gain-Satz mit einem vollen Block garantiert (1/‖M‖∞).

**Strukturierter Singulärwert μ** zeichnet die obere und untere Schranke von μ(M(jω)) mit σ̄(M) und gibt die Spitze von μ, das Urteil zur robusten Stabilität (μ < 1), die Reserve k_m = 1/μ mit der ungünstigsten Kombination der Parameter und der Frequenz ihres Pols auf der imaginären Achse sowie das Urteil des Small-Gain-Satzes an; darunter die Sprungantworten der Strecken an den Ecken des Quaders, die der ungünstigsten Richtung fett. μ braucht einige Sekunden: Es wird nur berechnet, während das Feld angezeigt wird. Die Frequenzen sind die eines Gitters, um die Spitzen von μ verfeinert (μ reeller Parameter hat zwischen den Gitterpunkten scharfe Spitzen); die hinzugefügten Frequenzen sind die kleinen Punkte auf den Kurven. Die Tabelle gibt auch das größte Überschwingen und die längste Ausregelzeit im Quader an, auch im Inneren gesucht (Mustersuche von den Ecken und der schlechtesten Richtung aus), und sagt, ob jedes an einer Ecke oder im Inneren liegt; die Antwort des größten Überschwingens ist gestrichelt.

Mit **Robuste Güte (W_S S und W_u KS der Karte Regler)** berechnet das Feld auch μ der robusten Güte nach dem Hauptschleifensatz: Ein voller Block der Güte von [W_S e; W_u u] (die Gewichte der Karte Regler) zur Führungsgröße wird zu Δ hinzugefügt, und μ < 1 bedeutet, dass jede Strecke des Quaders die Güte erfüllt.

Berechnungen, die eine Sekunde oder länger dauern (hier μ; in Kapitel 7 die LMIs, die Reserven von LQG, LPV, die D–K-Iteration, die Reduktion, die Abtastsystem-Entwürfe und der Vergleich der Entwürfe), laufen im Hintergrund in Web Workern: Die Seite reagiert währenddessen, und ihr Panel zeigt die Schaltfläche **Anhalten**. Eine angehaltene Berechnung wird mit **Erneut berechnen** wieder aufgenommen, eine schrittweise mit **Fortsetzen**.

## 7. Robuste Regelung entwerfen

### 7.1 Klassisches Loop-Shaping

Mit **Loop-Shaping (Verstärkung, PI, Lead, Kerbfilter, Filter)** wird der Kompensator aus einer Verstärkung, einem I-Anteil (Eckfrequenz ω_I), einem Lead- oder Lag-Glied (Mitte ω_m und Verhältnis α), einem Kerbfilter (Frequenz ω_n und Dämpfung seiner Nullstellen und Pole) und einem Tiefpass (Eckfrequenz ω_f) aufgebaut. Das Bode-Diagramm des offenen Kreises zeigt |L| zwischen den Schranken |W_S| + 1 und 1/(|W_T| + 1); ein Kerbfilter bei der Resonanz des Zwei-Massen-Systems nimmt die Spitze weg.

### 7.2 H∞-Entwurf

**H∞-Entwurf** zeigt, wie der H∞-Regler der verallgemeinerten Strecke gefunden wird: die Stufen der Bisektion über γ mit dem Grund, aus dem jede scheitert (eine Riccati-Gleichung ohne stabilisierende Lösung oder ρ(X∞Y∞) ≥ γ²), die Lösungen X∞ und Y∞ mit ρ(X∞Y∞) und γ² beim gewählten γ sowie Ordnung und Pole des Reglers. Ein **γ / γ_opt** unter 1 zeigt, warum auf dieser Stufe kein Regler existiert.

### 7.3 Gemischte Empfindlichkeit

**Entwurf mit gemischter Empfindlichkeit** zeigt die gewichteten Funktionen |W_S S|, |W_u KS| und |W_T T| gegenüber γ und |S|, |T| und |KS| gegenüber γ/|W|, mit der Spitze jedes Terms und dem größten (dem Term, der γ bestimmt), den Bandbreiten von S und T, ‖S‖∞, ‖T‖∞, dem größten |u|, der Steigung von |K| bei hohen Frequenzen, den Ordnungen von G und der Gewichte und mit der Menge von Strecken ‖W_I T‖∞ und den stabilen Kreisen der Menge. Erhöhen Sie ω_B für einen schnelleren Kreis, senken Sie ω_T für Robustheit bei hohen Frequenzen, erhöhen Sie w_u für einen kleineren Eingang.

<!-- shot: mix -->
![Entwurf mit gemischter Empfindlichkeit](img/mix.de.png)

### 7.4 H∞-Loop-Shaping

Mit **H∞-Loop-Shaping (Glover–McFarlane)** wird der Kreis zuerst durch W₁ (den Kompensator des Loop-Shapings) geformt, und K∞ stabilisiert dann G W₁ robust gegenüber Unsicherheit der teilerfremden Faktoren. Der Bereich **H∞-Loop-Shaping** zeichnet den geformten Kreis |G W₁| und den erreichten Kreis |G K|, mit γ_min, der größten Stabilitätsreserve ε_max = 1/γ_min, γ und ε des Reglers, seiner Ordnung und seinen Polen sowie Amplituden- und Phasenreserve. Ein ε_max über etwa 0,25 bedeutet, dass die Form robust erhalten bleibt; ein kleines ε_max verlangt eine neue Form.

<!-- shot: hls -->
![H∞-Loop-Shaping des Zwei-Massen-Systems](img/hls.de.png)

### 7.5 Zwei Freiheitsgrade

Das **Vorfilter der Führungsgröße F(s)** = 1/(s/ω_F + 1)ⁿ (4.3) formt die Antwort auf die Führungsgröße, ohne den Kreis zu ändern: Die Robustheit bestimmt K, das Folgen F. Es wird im Blockschaltbild gezeichnet und von jedem Regler verwendet.

### 7.6 Urteile der Entwurfsvorgaben

**Urteile der Entwurfsvorgaben** misst die Sprungantwort der nominalen Strecke und mit **Auch für jede Strecke der Menge** die der ungünstigsten Strecke der Menge: Überschwingen, Ausregelzeit und größtes |u| gegenüber ihren Grenzen (4.7) sowie die Urteile über nominale Güte, robuste Stabilität und robuste Güte, wenn sie gefordert sind.

### 7.7 Vergleich der Entwürfe

**Vergleich der Entwürfe** behält bis zu vier Entwürfe (**Diesen Entwurf behalten**: Regler und Vorfilter der aktuellen Einstellungen) und lässt sie auf der Strecke und der Menge der Einstellungen laufen: die Sprungantworten von y und u (die nominale Strecke dick, die Strecken der Menge dünn) und eine Tabelle mit nominalem und ungünstigstem Überschwingen, Ausregelzeit und größtem |u|, den stabilen Kreisen der Menge, ‖S‖∞ und ε. **Grenze von |u| (0: keine)** simuliert die Entwürfe mit begrenztem Eingang. **Behaltene Entwürfe löschen** verwirft sie.

<!-- shot: compare -->
![PI, gemischte Empfindlichkeit und H∞-Loop-Shaping auf derselben Menge](img/compare.de.png)

### 7.8 Modellreduktion

**Modellreduktion** senkt die Ordnung des Reglers (K oder K∞ des H∞-Loop-Shapings) durch balanciertes Abschneiden: **Ordnung des Reglers (0: voll)**. Sie zeichnet die Hankel-Singulärwerte (blau: behalten, rot: entfernt) und gibt die Schranke 2 Σ σᵢ der entfernten, den tatsächlichen Fehler ‖K − K_r‖∞ und den Fehler an, bei dem der Kreis sicher stabil bleibt. Der reduzierte Regler wird von jedem Bereich verwendet.

### 7.9 Digitale Regelung

**Digitale Regelung** tastet den Regler (den reduzierten, wenn eine Ordnung gesetzt ist) mit der **Abtastzeit Ts (0: keine)** und der **Diskretisierung** (**Tustin (bilineare Transformation)** oder **Halteglied nullter Ordnung**) ab. Sie zeichnet die Sprungantwort zu den Abtastzeitpunkten gegenüber der kontinuierlichen und gibt den Spektralradius des Abtastkreises, seine Amplituden-, Phasen- und Vektorreserve, die Strecken der Menge mit stabilem Abtastkreis und die Aktualisierungsgleichungen des diskreten Reglers, x[k+1] = A x[k] + B e[k] und u[k] = C x[k] + D e[k], mit den Zahlen von A, B, C, D an.

### 7.10 D–K-Iteration

**D–K-Iteration** entwirft einen Regler für robuste Güte mit den unsicheren Parametern aus 4.9 und den Gewichten W_S und W_u der Karte Regler (μ-Synthese). Jede Iteration entwirft den H∞-Regler der mit D(s) skalierten Strecke (der K-Schritt; der erste mit D = I), berechnet μ seines Kreises und passt die Skalierungen d_i(ω) der oberen Schranke von μ durch stabile minimalphasige D_i(s) der **Ordnung der Anpassung von D** an (der D-Schritt). Die reellen Parameter werden im D-Schritt als komplex behandelt; für sie ist der Entwurf daher konservativ.

**Nächste Iteration** führt eine Iteration aus, **D–K-Iteration ausführen** die restlichen bis zu **Höchstens Iterationen**; jede Iteration dauert einige Sekunden, und die Iteration hält auch an, wenn die Spitze von μ um weniger als 1 % sinkt oder ein Regler den Kreis nicht stabilisiert. Das Feld zeigt die obere Schranke von μ jeder Iteration, die Skalierungen des letzten D-Schritts mit ihren Anpassungen, das Protokoll der Iterationen (erreichtes γ, Spitze von μ mit reellen Parametern reell und alle komplex, Ordnung des Reglers, Verfahren) sowie die Sprungantworten des besten Reglers an den Ecken des Quaders mit der nominalen Antwort des Reglers der Einstellungen.

### 7.11 Lineare Matrixungleichungen (LMI)

**Lineare Matrixungleichungen (LMI)** zeichnet die zulässige Menge einer LMI F(x) ⪰ 0 in zwei Variablen x = (x₁, x₂) und löst das semidefinite Programm, das cᵀx darüber minimiert, mit einem primal-dualen Innere-Punkte-Verfahren. Die **LMI** ist eine von dreien: **Schur-Komplement [[x₁, 1], [1, x₂]] ⪰ 0**; **Lyapunov-Ungleichung von A (X₂₂ = 1)**, also X ⪰ 0 und −(AᵀX + XA) ⪰ 0 mit X = [[x₁, x₂], [x₂, 1]] für eine 2 × 2-Matrix **A**, die genau dann innere Punkte hat, wenn A stabil ist; und **F₀ + x₁F₁ + x₂F₂ ⪰ 0 (eingegeben)** mit symmetrischen Matrizen **F₀**, **F₁**, **F₂** gleicher Größe. Darunter werden die **Kosten c** und die Bereiche von x₁ und x₂ eingestellt.

Die Ebene zeigt die Gitterpunkte, an denen jeder Block positiv definit ist, die Iterierten des Innere-Punkte-Verfahrens ab x = 0 (der Start muss nicht zulässig sein), die Lösung und die Gerade cᵀx = optimale Kosten; darunter die Lücke und das größte Residuum jeder Iterierten in log₁₀. Die Tabelle gibt den Status, die Lösung, die primalen Kosten cᵀx und die dualen Kosten −Σ tr(F₀Z), die Dualitätslücke, die Zahl der Iterationen, den kleinsten Eigenwert jedes Blocks in der Lösung (null für einen Block auf dem Rand) und für die Lyapunov-Ungleichung die Eigenwerte von A.

### 7.12 Analyse mit LMIs

**Analyse mit LMIs** löst LMIs über den Regelkreis der Einstellungen. Für das gewählte **System der Normen** (**komplementäre Sensitivität T**, **Sensitivität S** oder **KS (von r nach u)**) gibt es die H∞-Norm nach dem Bounded-Real-Lemma und die H2-Norm nach ihrer LMI, jeweils neben dem Wert der Hamilton-Bisektion bzw. der Gramschen Matrix. Für die unsicheren Parameter der Karte **Unsichere Parameter** prüft es den Regelkreis an den Ecken ihres Quaders: quadratische Stabilität (eine Lyapunov-Matrix X für alle Ecken) über dem Quader der Einstellungen und die größte Skalierung k_Q des Quaders, die sie behält, neben dem exakten Stabilitätsabstand k_m der reellen Parameter. Der Knopf **Parameterabhängiges X** tut dasselbe mit einer Lyapunov-Matrix je Ecke (ein parameterabhängiges X mit gemeinsamen Hilfsmatrizen), eine LMI nach der anderen: er gibt das Urteil über dem Quader und die größte Skalierung k_P. Ein Diagramm vergleicht k_Q, k_P und k_m mit dem Quader der Einstellungen (Skalierung 1).

Die Matrix des Regelkreises ist multiaffin in den Parametern (in den Kehrwerten der Trägheiten, Massen und Zeitkonstanten), daher gilt eine LMI, die an den Ecken gilt, über dem ganzen Quader. Die sehr schnellen Moden, die H∞-Regler haben können (schneller als das 1000-Fache des schnellsten Pols der Strecke), werden für die LMIs durch ihre statischen Verstärkungen ersetzt, wie die Tabelle angibt; ein Wert, den der Löser nicht bis zu seiner Toleranz erreicht hat, wird als beste Iterierte gekennzeichnet.

### 7.13 Entwurf mit LMIs

**Entwurf mit LMIs** entwirft mit LMIs eine Zustandsrückführung u = Kx für die Strecke der Einstellungen, mit der Eingangsstörung w, die zusammen mit u eingreift, und dem Ausgang z = [y; ρu]. Das **Ziel** ist die H2-Norm oder die H∞-Norm von w nach z, mit dem **Gewicht von u ρ**; die **Abklingrate α** verlangt Realteile der Pole des Regelkreises unter −α, die **Dämpfung ζ** eine Dämpfung von mindestens ζ (0 schaltet sie jeweils ab). Mit **Alle Ecken des Quaders** muss dasselbe K die LMIs an allen Ecken des Quaders der Karte **Unsichere Parameter** erfüllen (ein quadratisch stabilisierendes K). Die LMIs sind in X ≻ 0 und Y = KX geschrieben, so dass K = YX⁻¹; zuerst wird die kleinste Schranke bestimmt, dann K beim 1,05-Fachen deutlich im Inneren der LMIs gewählt.

Das Diagramm zeigt die Pole des Regelkreises (nominell und an den Ecken des Quaders) mit dem Rand des Gebiets, darunter die Antwort von y auf einen Einheitssprung von w. Die Tabelle gibt K, die Schranke der LMIs (γ oder √tr W), die Norm mit K bei der nominellen Strecke und die größte an den Ecken, den größten Realteil und die kleinste Dämpfung der Pole, den schnellsten Pol und ob die Pole im Gebiet liegen. Mit Gebiet und Ziel in einem X liegt die Schranke über der tatsächlich erreichten Norm: der Preis einer gemeinsamen Lyapunov-Matrix. Mit dem H∞-Ziel und kleinem ρ liegt die Schranke nahe bei ρ: eine konstante Störung muss durch u ausgeglichen werden. Darunter gibt die Tabelle zum Vergleich γ_opt der H∞-Ausgangsrückführung der Mixed-Sensitivity-Gewichte der Karte Regler nach den Riccati-Gleichungen und nach LMIs sowie ‖F_l(P, K)‖∞ und die Ordnung des für 1,1 γ_opt erstellten LMI-Reglers.

### 7.14 H2-Regelung und Kalman-Filter

**H2-Regelung und Kalman-Filter** fügt der Strecke der Einstellungen weißes Prozessrauschen w, das mit u eintritt, und weißes Messrauschen v, das zu y addiert wird, mit den Intensitäten **Prozessrauschen W** und **Messrauschen V** hinzu. Das Kalman-Filter x̂' = Ax̂ + Bu + L(y + v − Cx̂) hat die Verstärkung L = PCᵀ/V; P, die Kovarianz des Schätzfehlers im stationären Zustand, löst die Riccati-Gleichung des Filters AP + PAᵀ − PCᵀCP/V + W BBᵀ = 0. Der LQR u = −Kx minimiert E[yᵀy + ρ²uᵀu] mit dem **Gewicht von u ρ**, und der H2-(LQG-)Regler ist u = −Kx̂.

Mit **Kreis** auf **Schätzung (u ein Einheitssprung)** zeigt das erste Diagramm das wahre y, das gemessene y + v und die Schätzung Cx̂ für einen Einheitssprung von u; mit **LQG-(H2-)Regelung** zeigt es y mit dem H2-Regler und y ohne Regelung unter demselben w. Das zweite Diagramm zeigt den **Angezeigten Zustand** und seine Schätzung mit dem Band x̂ ± 2σ aus P. Das Rauschen wird über jeden der 2000 Schritte konstant gehalten (Varianzen W/h und V/h); der **Startwert der Rauschsignale** ändert es. Die Tabelle gibt L, die Standardabweichungen √P_ii und die Effektivwerte der Fehler in der zweiten Hälfte der Simulation, die Pole des Filters, K und die Pole des Reglers, die H2-Norm des LQG-Kreises von den normierten Rauschsignalen nach [y; ρu] mit ihrem Quadrat zerlegt als tr(CᵀC P) + tr(X L V Lᵀ), und ob die Pole des geschlossenen Kreises die des Reglers und des Filters sind (die Separation). Der H2-Regler braucht D = 0.

### 7.15 LQG und Wiederherstellung der Schleifenübertragung

**LQG und Wiederherstellung der Schleifenübertragung** vergleicht für eine Strecke mit einem Eingang und einem Ausgang die Schleife des LQR, K(sI − A)⁻¹B, mit den am Eingang der Strecke aufgetrennten Schleifen K(s)G(s) von LQG-Reglern. Der LQR ist der des **Gewicht von u ρ**, wie in 7.14; das Filter jedes LQG-Reglers wird mit dem Messrauschen **Messrauschen V** und dem Prozessrauschen W + q², das mit u eintritt, für jeden Wert von **Wiederherstellung q (Liste)** (ein bis fünf Zahlen) entworfen: q = 0 ergibt den LQG-Regler des **Prozessrauschen W**, und ein großes q stellt die Schleife des LQR wieder her, wenn die Strecke minimalphasig ist (Loop Transfer Recovery, Doyle und Stein), um den Preis eines schnellen Filters.

Die Nyquist-Ortskurve zeigt die Schleifen nahe −1 mit dem Kreis |1 + L| = 1, den die Schleife des LQR nie betritt (Amplitudenreserven [1/2, ∞) und Phasenreserve von mindestens 60°); darunter stehen ihre Verstärkungen. Die Tabelle gibt für den LQR, jeden LQG-Regler und den Regler der Einstellungen das Intervall der Verstärkungen, die die Schleife stabil halten, die Phasenreserve, das kleinste |1 + L| und die Reserve k_m der unsicheren Parameter (6.5), die nach dem Zeichnen der Seite berechnet wird.

### 7.16 Gain-Scheduling und LPV

**Gain-Scheduling und LPV** lässt einen Parameter eines Beispielsystems, den **Parameter θ** (vorgegeben die Lastträgheit des Zweimassensystems), um **Bereich ± (%)** um seinen Wert in den Einstellungen variieren. Die Strecken an beiden Enden sind die Ecken eines Polytops, das alle Strecken dazwischen enthält, wenn die Systemmatrix affin in θ oder in 1/θ ist (die Tabelle gibt den Abstand); Eingangs- und Ausgangsmatrix dürfen sich mit θ nicht ändern. Die Güte ist die H∞-Norm von der Störung w (die eintritt wie in **Eingang der Störung w** gewählt: mit u oder als Ableitung eines Zustands) nach z = [y; ρu] mit dem **Gewicht von u ρ**. Zwei Zustandsrückführungen werden mit LMIs entworfen: die feste robuste Verstärkung mit einer Ljapunow-Matrix für beide Enden, die gilt, wie schnell θ sich auch ändert; und die LPV-Verstärkung K(θ) einer von θ abhängigen Ljapunow-Matrix für die größte Rate einer sinusförmigen Änderung von θ mit der **Periode der Änderung T (s)** (Wu; Apkarian und Adams).

Das erste Diagramm zeigt die H∞-Normen der beiden geschlossenen Kreise bei festgehaltenem θ über den Bereich mit den Schranken der LMIs und der Schranke bei festem θ (Rate 0). Das zweite zeigt ihre Antworten auf einen Einheitssprung von w, während θ sich wie im dritten ändert (zwei Perioden). Die Tabelle gibt die Rate, die drei Schranken, die größten Normen bei festem θ, die Verstärkungen, die Spitzen der Antworten und den Abstand der Strecken vom Polytop.

### 7.17 Reglerreduktion

**Reglerreduktion** reduziert den Regler eines Kreises mit einem Eingang und einem Ausgang auf jede Ordnung unter seiner eigenen, mit dem gewählten **Verfahren**: **Balancierte Abschneidung** (die Schranke 2 Σ σᵢ von ‖K − K_r‖∞); **Hankel-Norm-Approximation** (die optimale Hankel-Norm-Approximation nach Glover: ‖K − K_r‖_H = σᵣ₊₁, und ‖K − K_r‖∞ ist höchstens Σ σᵢ, die Hälfte der Schranke der balancierten Abschneidung); **Teilerfremde Faktoren** (balancierte Abschneidung der normierten teilerfremden Faktoren von K, das instabil sein darf; der Kreis bleibt stabil, solange der Fehler der Faktoren unter der Stabilitätsreserve b(G, K) liegt); und **Gewichtet mit dem geschlossenen Kreis** (die frequenzgewichtete balancierte Abschneidung nach Enns mit dem Eingangsgewicht S und dem Ausgangsgewicht S G, da T − T_r ≈ S G (K − K_r) S; weder Stabilität noch eine Schranke ist gesichert). Die drei anderen Verfahren behalten den instabilen Teil von K (einen Integrator) unverändert. **Regler** wählt den Regler: **Der Einstellungen** oder **Bester der D–K-Iteration**, den besten Regler des Laufs der **D–K-Iteration** (zuerst in ihrem Bereich ausführen). **Ordnung r** legt die in den Diagrammen gezeigte Ordnung fest.

Das erste Diagramm zeigt die Verstärkungen von K, von K_r und ihrer Differenz; das zweite die Sprungantworten der Kreise mit K und mit K_r; das dritte, mit unsicheren Parametern, die Spitze von μ der robusten Güte (wie bei der **D–K-Iteration**) über der Ordnung, mit der von K, eine Ordnung nach der anderen berechnet, nachdem die Seite gezeichnet ist (ohne unsichere Parameter ‖T − T_r‖∞). Die Tabelle gibt für jede Ordnung den abgeschnittenen Wert, die Schranke, ‖K − K_r‖∞ (bei den teilerfremden Faktoren den Fehler der Faktoren, grün unter b(G, K)), ‖S G (K − K_r)‖∞ (grün unter 1: der Kreis bleibt nach dem Small-Gain-Theorem sicher stabil), ‖T − T_r‖∞ und die Spitze von μ; darunter folgen die Ordnung von K, die Zustände seines instabilen Teils, μ von K und die Hankel-Norm des Fehlers der gezeigten Ordnung.

### 7.18 Abtastregelung

**Abtastregelung** setzt einen digitalen Regler an die Strecke der Einstellungen (ein einzelner Kreis): Ihr Eingang wird über jede **Abtastperiode h (s)** gehalten und ihr Ausgang zu deren Beginn abgetastet. Das Problem ist die gemischte Empfindlichkeit mit den Gewichten der Karte Regler, wobei die Führungsgröße über den Tiefpass (ω_r/(s + ω_r))² mit **Bandbreite der Führungsgröße ω_r** kommt, sodass der äußere Eingang den Abtaster nur über streng proper Systeme erreicht (ein Signal, das ihn direkt erreicht, wird gefaltet). Drei Regler werden verglichen: **Kontinuierlicher Entwurf, Tustin** (der Regler der Einstellungen, mit Tustin diskretisiert), **Diskreter Entwurf an den Abtastzeitpunkten** (der diskrete H∞-Entwurf, der die Signale nur an den Abtastzeitpunkten sieht) und **Abtastsystem-Entwurf (N = 4)** (der H∞-Entwurf der mit **Schnelle Abtastungen N** Zeitpunkten je Periode gelifteten Strecke, der die Signale zwischen den Abtastungen sieht). Die Entwürfe, mit LMIs über die bilineare Abbildung, dauern je einige Sekunden und werden berechnet, nachdem **Entwürfe berechnen** gedrückt wurde (danach bei jeder Änderung der Einstellungen).

Das erste Diagramm zeigt die Sprungantworten der Kreise zwischen den Abtastungen (die Abtastwerte als Punkte) mit dem kontinuierlichen Kreis des Reglers der Einstellungen. Mit **Periode durchlaufen** zeigt das zweite Diagramm die Normen der drei Regler im Abtastsystem für Perioden von h/2 bis 3h, eine nach der anderen berechnet. Die Tabelle gibt für jeden Regler die Norm an den Abtastzeitpunkten, die Norm des Abtastsystems (Lifting mit 32 Zeitpunkten), den Spektralradius des Kreises an den Abtastungen und die Spitzen von y zwischen den Abtastungen und an ihnen; die letzte Zeile gibt die Norm des kontinuierlichen Kreises.

### 7.19 Vergleich der robusten Entwürfe

**Vergleich der robusten Entwürfe** berechnet die Entwürfe der beiden Lehrbücher für den Kreis der unsicheren Parameter der Einstellungen (ein einzelner Kreis eines Beispielsystems) und misst sie gleich, nacheinander, nachdem **Entwürfe berechnen** gedrückt wurde: **H∞ gemischte Empfindlichkeit** und **H∞-Loop-Shaping** (mit den Gewichten und der Formung der Einstellungen), **LQG** (W, V und ρ von **H2-Regelung und Kalman-Filter**; ohne integrierenden Anteil), **μ-Synthese (D–K)** (zwei Iterationen, Anpassungen der Ordnung 1, wie **D–K-Iteration**; einige zehn Sekunden) und den mit den Gewichten des geschlossenen Kreises auf Ordnung 4 reduzierten μ-Regler.

Das erste Diagramm zeigt die nominalen Sprungantworten, das zweite die oberen Schranken von μ der robusten Güte (log₁₀). Die Tabelle gibt für jeden Entwurf die Ordnung, die Spitze von μ (grün unter 1), die Reserve k_m der unsicheren Parameter (der Quader kann k_m-mal wachsen; grün über 1), Überschwingen und Ausregelzeit der nominalen Antwort und der schlechtesten Antwort im Quader (auch im Inneren gesucht, nicht nur an den Ecken), die größte Periode, bis zu der der Kreis des mit Tustin diskretisierten Reglers an den Abtastzeitpunkten stabil ist, und die Dauer des Entwurfs.

## 8. Die Eingaben schreiben: Übersicht

| Feld | Schreibweise | Beispiel |
|---|---|---|
| Matrizen A, B, C, D | Elemente durch Leerzeichen oder Kommas, Zeilen durch ; oder Zeilenumbruch getrennt | `[0 1; -10 -2]` |
| Übertragungsfunktion | ein Ausdruck in s; ein Produkt ohne * bindet stärker als / | `10/(s^2 + 2 s + 10)`, `1/(s + 1)(0.5 s + 1)` |
| Matrix von Übertragungsfunktionen | Einträge durch Kommas, Zeilen durch ; getrennt | `[1/(s + 1), 0; 0, 2/(s + 3)]` |
| Relative Fehler, Faktoren | eine durch Kommas oder Leerzeichen getrennte Liste | `0.2, -0.2`, `0.5, 2` |
| Schranken eines Intervallpolynoms | ab a₀ aufwärts | `1, 3, 2, 1` |

## 9. Übungen

Das Menü **Übungen** listet unter den Themen der Kapitel des Lehrbuchs (nummeriert) die Arten von Selbsttest-Übungen und zuletzt die Entwurfsaufgaben. Es wird jeweils eine Übung gewählt; **Keine (keine Übung)** beendet sie.

### 9.1 Selbsttest-Übungen

Eine Selbsttest-Übung ist eine kleine Aufgabe, die von Hand gelöst wird. Die Wahl einer Art zeigt nur den Bereich **Selbsttest-Übung** (die übrigen Bereiche werden geschlossen); die Einstellungen ändern sich nicht. Jede **Nummer** (1 bis 9999) liefert eine eigene Aufgabe, jedes Mal dieselbe; **Neue Aufgabe** wählt eine Nummer zufällig. Geben Sie jede Antwort ein (eine Zahl; eine durch Kommas getrennte Liste, wo die Beschriftung es verlangt) und drücken Sie **Prüfen**: Jede Eingabe wird innerhalb von etwa 1 % als richtig oder falsch markiert. **Lösung anzeigen** gibt die wahren Werte an, und **Lösungsschritte zeigen** zeigt die Lösung Schritt für Schritt (**Nächster Schritt**). **Im Simulator ausprobieren** übernimmt die Aufgabe in die Einstellungen (Strecke, Regler, Menge der Strecken, Gewicht oder Abtastzeit der Aufgabe; die übrigen Einstellungen auf den Standardwerten) und zeigt nur die Bereiche, in denen die Antwort abzulesen ist, mit der Übung.

| Thema | Arten |
|---|---|
| Empfindlichkeit, Normen und Unsicherheit | **Empfindlichkeit eines Kreises erster Ordnung**, **Durchtrittsfrequenz und Phasenreserve**, **H∞- und H2-Norm eines Systems erster Ordnung**, **Resonanzüberhöhung eines Systems zweiter Ordnung**, **Singulärwerte einer Matrix**, **Relativer Fehler einer Totzeit**, **Nennverstärkung einer unsicheren Verstärkung** |
| Robuste Stabilität und Güte | **Small-Gain-Theorem**, **Satz von Kharitonov**, **Bodesches Empfindlichkeitsintegral**, **Grenze durch eine instabile Nullstelle**, **Relative-Gain-Array** |
| Entwurf und Umsetzung | **Gewicht der Empfindlichkeit**, **Hankel-Singulärwert eines Reglers erster Ordnung**, **Diskretisierung mit dem Tustin-Verfahren** |
| μ und LMIs | **Stabilitätsreserve einer unsicheren Verstärkung**, **Eine LMI mit zwei Variablen** |
| H2-Regelung, LQG und Abtastregelung | **Kalman-Filter einer Strecke erster Ordnung**, **LQR einer Strecke erster Ordnung**, **Diskretisierung mit Halteglied nullter Ordnung**, **Verstärkungsgrenze einer abgetasteten Schleife** |

<!-- shot: quiz -->
![Eine Selbsttest-Übung zum Small-Gain-Theorem mit ihren ersten Schritten](img/quiz.de.png)

### 9.2 Entwurfsaufgaben

**Übungen** listet die Arten von Entwurfsaufgaben unter **Entwurfsaufgaben**: **Robuste Regelung eines PT1-Glieds mit Totzeit** (seine Verstärkung in einem Bereich und eine Totzeit), **Robuste Stabilisierung eines instabilen Systems erster Ordnung** (seine Verstärkung in einem Bereich, eine Stellgliedverzögerung), **Robuste Lageregelung eines Feder-Masse-Dämpfer-Systems** (Masse und Dämpfung in Bereichen) und **Robuste Drehzahlregelung eines Zwei-Massen-Systems** (die Lastträgheit in einem Bereich). Die Wahl einer Art zeigt den Bereich **Entwurfsaufgabe** oben, mit nur den Bereichen, die die Aufgabe braucht (**Zeitantwort des Ausgangs**, **Zeitantwort des Eingangs**, **Urteile der Entwurfsvorgaben** und **Robuste Stabilität**; die übrigen werden geschlossen); wählen Sie eine **Nummer** (jede Nummer liefert andere Werte) und drücken Sie **Aufgabe starten**. Strecke, Menge der Strecken, Vorgaben und Endzeit der Aufgabe werden gesetzt, und der Regler wird null. Entwerfen Sie einen beliebigen Regler; jede Änderung wird an der ungünstigsten Strecke der Menge bewertet (Überschwingen, Ausregelzeit, größtes |u| und die stabilen Kreise der Menge), und der Bereich sagt, ob Strecke, Menge, Vorgaben und Endzeit noch die der Aufgabe sind. **Referenzentwurf** zeigt einen Entwurf, der die Aufgabe erfüllt (einen PI-Regler; einen PID-Regler für das Feder-Masse-Dämpfer-System). In einer Lehrveranstaltung kann jeder Studierende eine Nummer bekommen und den Link seines Entwurfs zeigen (**Datei › Link kopieren**). **Robuste digitale Regelung eines Zwei-Massen-Systems** (Lastträgheitsmoment und Steifigkeit in Bereichen) verlangt zusätzlich einen Regler höchstens gegebener Ordnung (reduzieren Sie ihn in **Modellreduktion**), dessen mit Tustin und der Periode der Aufgabe diskretisierter Kreis für jede Strecke der Menge stabil ist; sie öffnet auch **Modellreduktion** und **Digitale Regelung**.

<!-- shot: task -->
![Eine Entwurfsaufgabe, die der Referenzentwurf erfüllt](img/task.de.png)

## 10. Speichern, teilen und exportieren

- **Datei › Link kopieren**: ein Link mit der Sprache und den Einstellungen in seiner Adresse, in der Form `#lang=…&s=…`; beim Öffnen startet er mit denselben Einstellungen. Die Links der Web-Ausgabe des Lehrbuchs haben dieselbe Form.
- **Datei › In Datei speichern**, **Datei › Datei öffnen**: die Einstellungen in einer JSON-Datei. Die Einstellungen werden auch im Browser gespeichert.
- **Datei › Auf Standardwerte zurücksetzen**: alle Einstellungen auf ihren ersten Wert.
- **Datei › Ergebnisse exportieren**:
  - **Zeitantwort (CSV)**: die Zeit t, die Führungsgröße r, jeder Ausgang y und jeder Eingang u.
  - **Frequenzgänge (CSV)**: die Kreisfrequenz ω und die Verstärkungen (dB) von G, K, L, S und T (bei mehreren Kreisen der größte Singulärwert) sowie bei einem einschleifigen Kreis die Phase von L.
  - **Blockschaltbild (PNG)**, **Blockschaltbild (SVG)**: das Blockschaltbild der Einstellungen als Bild.
  - **Strecke, Regler und verallgemeinerte Strecke (MATLAB/Octave)**, **Strecke, Regler und verallgemeinerte Strecke (Python)**: ihre Matrizen als Skript.
- Im Artefakt fragt der Betrachter nach, bevor eine Datei gespeichert wird.

## 11. Das Lehrbuch

Jedes Kapitel von *Hands-On Robust Control* hat Kästen „In GammaDelta ausprobieren“; in der Web-Ausgabe haben sie Links, die GammaDelta mit ihren Einstellungen öffnen.

| Lehrbuch | Funktionen von GammaDelta |
|---|---|
| Kapitel 1 | das Zwei-Massen-System, einen Parameter variieren |
| Kapitel 2 | S und T, die Reserven, das Nyquist-Diagramm |
| Kapitel 3 | Normen und Singulärwerte |
| Kapitel 4 | die Menge der Strecken und das Gewicht W_I |
| Kapitel 5 | robuste Stabilität, Satz von Kharitonov |
| Kapitel 6 | robuste Güte, die Grenzen der Güte |
| Kapitel 7 | mehrere Ein- und Ausgänge, Verstärkungsfehler |
| Kapitel 8 | Entwurfsvorgaben, Entwurfsaufgaben |
| Kapitel 9 | klassisches Loop-Shaping |
| Kapitel 10 | H∞-Entwurf, die verallgemeinerte Strecke |
| Kapitel 11 | gemischte Empfindlichkeit |
| Kapitel 12 | H∞-Loop-Shaping, zwei Freiheitsgrade, Vergleich der Entwürfe |
| Kapitel 13 | robuste Regelung mehrerer Kreise |
| Kapitel 14 | Modellreduktion, digitale Regelung |
