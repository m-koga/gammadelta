<!-- SPDX-License-Identifier: Apache-2.0 -->
<!-- Copyright 2026 Masanobu Koga -->
# Manual de usuario de GammaDelta

Simulador de control robusto

<!-- BEGIN:version -->
**Versión 0.79.0** (2027-01-02)
<!-- END:version -->

Masanobu Koga, Kyushu Institute of Technology

<!-- BEGIN:langs -->
[日本語](manual.ja.md) | [English](manual.en.md) | [中文（简体）](manual.zh.md) | [한국어](manual.ko.md) | [ไทย](manual.th.md) | [Français](manual.fr.md) | [Deutsch](manual.de.md) | Español | [Português](manual.pt.md) | [Русский](manual.ru.md)
<!-- END:langs -->

> Este manual es el que abre el botón **Ayuda** del simulador. Los nombres de la pantalla son los que muestra la página en español. Las capturas de pantalla solo están en la versión que se ve en GitHub.

## Índice

<!-- BEGIN:toc -->
- [1. Introducción](#1-introducción)
  - [1.1 Qué es GammaDelta](#11-qué-es-gammadelta)
  - [1.2 Requisitos](#12-requisitos)
  - [1.3 Cómo se escriben los nombres](#13-cómo-se-escriben-los-nombres)
- [2. Inicio rápido](#2-inicio-rápido)
- [3. La pantalla](#3-la-pantalla)
  - [3.1 La cabecera y la barra de menús](#31-la-cabecera-y-la-barra-de-menús)
  - [3.2 Los ajustes](#32-los-ajustes)
  - [3.3 Los paneles](#33-los-paneles)
  - [3.4 Mover los paneles y cambiar su tamaño](#34-mover-los-paneles-y-cambiar-su-tamaño)
- [4. Configurar el sistema](#4-configurar-el-sistema)
  - [4.1 Las plantas de ejemplo](#41-las-plantas-de-ejemplo)
  - [4.2 Introducir una planta propia](#42-introducir-una-planta-propia)
  - [4.3 El controlador](#43-el-controlador)
  - [4.4 Referencia, perturbación, ruido, saturación y tiempo final](#44-referencia-perturbación-ruido-saturación-y-tiempo-final)
  - [4.5 Incertidumbre de la planta](#45-incertidumbre-de-la-planta)
  - [4.6 Variaciones de la planta (simulación)](#46-variaciones-de-la-planta-simulación)
  - [4.7 Especificaciones de diseño](#47-especificaciones-de-diseño)
  - [4.8 Polinomio de intervalo](#48-polinomio-de-intervalo)
  - [4.9 Parámetros inciertos](#49-parámetros-inciertos)
- [5. Leer los paneles](#5-leer-los-paneles)
  - [5.1 Diagrama de bloques](#51-diagrama-de-bloques)
  - [5.2 Respuestas temporales](#52-respuestas-temporales)
  - [5.3 Sensibilidad y sensibilidad complementaria](#53-sensibilidad-y-sensibilidad-complementaria)
  - [5.4 Lazo abierto: diagrama de Bode y diagrama de Nyquist](#54-lazo-abierto-diagrama-de-bode-y-diagrama-de-nyquist)
  - [5.5 Modelos: espacio de estados y funciones de transferencia](#55-modelos-espacio-de-estados-y-funciones-de-transferencia)
  - [5.6 Evaluación del desempeño](#56-evaluación-del-desempeño)
  - [5.7 Normas y valores singulares](#57-normas-y-valores-singulares)
- [6. Analizar la robustez](#6-analizar-la-robustez)
  - [6.1 Estabilidad robusta](#61-estabilidad-robusta)
  - [6.2 Desempeño robusto y límites](#62-desempeño-robusto-y-límites)
  - [6.3 Varias entradas y salidas](#63-varias-entradas-y-salidas)
  - [6.4 Polinomio de intervalo y teorema de Kharitonov](#64-polinomio-de-intervalo-y-teorema-de-kharitonov)
  - [6.5 Incertidumbre estructurada y μ](#65-incertidumbre-estructurada-y-μ)
- [7. Diseñar control robusto](#7-diseñar-control-robusto)
  - [7.1 Conformación de lazo clásica](#71-conformación-de-lazo-clásica)
  - [7.2 Diseño H∞](#72-diseño-h)
  - [7.3 Sensibilidad mixta](#73-sensibilidad-mixta)
  - [7.4 Conformación de lazo H∞](#74-conformación-de-lazo-h)
  - [7.5 Dos grados de libertad](#75-dos-grados-de-libertad)
  - [7.6 Veredictos de las especificaciones de diseño](#76-veredictos-de-las-especificaciones-de-diseño)
  - [7.7 Comparación de diseños](#77-comparación-de-diseños)
  - [7.8 Reducción de modelos](#78-reducción-de-modelos)
  - [7.9 Control digital](#79-control-digital)
  - [7.10 Iteración D–K](#710-iteración-dk)
  - [7.11 Desigualdades matriciales lineales (LMI)](#711-desigualdades-matriciales-lineales-lmi)
  - [7.12 Análisis con LMI](#712-análisis-con-lmi)
  - [7.13 Diseño con LMI](#713-diseño-con-lmi)
  - [7.14 Control H2 y filtro de Kalman](#714-control-h2-y-filtro-de-kalman)
  - [7.15 LQG y recuperación de la transferencia del lazo](#715-lqg-y-recuperación-de-la-transferencia-del-lazo)
  - [7.16 Programación de ganancia y LPV](#716-programación-de-ganancia-y-lpv)
  - [7.17 Reducción del controlador](#717-reducción-del-controlador)
  - [7.18 Control de datos muestreados](#718-control-de-datos-muestreados)
  - [7.19 Comparación de los diseños robustos](#719-comparación-de-los-diseños-robustos)
- [8. Cómo escribir las entradas: resumen](#8-cómo-escribir-las-entradas-resumen)
- [9. Ejercicios](#9-ejercicios)
  - [9.1 Ejercicios de autoevaluación](#91-ejercicios-de-autoevaluación)
  - [9.2 Tareas de diseño](#92-tareas-de-diseño)
- [10. Guardar, compartir y exportar](#10-guardar-compartir-y-exportar)
- [11. El libro de texto](#11-el-libro-de-texto)
<!-- END:toc -->

## 1. Introducción

### 1.1 Qué es GammaDelta

GammaDelta (γΔ: la cota γ de la norma H∞ y la incertidumbre Δ) es un simulador de control robusto que funciona en un navegador. Un lazo de realimentación formado por una planta G y un controlador K se analiza frente a todo un conjunto de plantas en lugar de un solo modelo:

L = GK,　S = (I + L)⁻¹,　T = L(I + L)⁻¹

Usted elige una planta (un ejemplo, o sus propias matrices o funciones de transferencia), describe su incertidumbre (intervalos de sus parámetros y un tiempo muerto, cubiertos por una ponderación W_I) y diseña un controlador: PID, conformación de lazo clásica, sensibilidad mixta H∞, conformación de lazo H∞ o un desacoplador para varios lazos. Los paneles muestran las funciones de sensibilidad frente a sus ponderaciones, la estabilidad robusta por el teorema de la ganancia pequeña, el desempeño robusto y sus límites, normas y valores singulares, el teorema de Kharitonov para polinomios de intervalo, la comparación de diseños, la reducción de modelos y el control digital. Las tareas de diseño dan a cada estudiante su propia tarea y califican el diseño.

Se hizo para clases de control robusto y para el libro de texto *Hands-On Robust Control*. Es la tercera aplicación de una misma familia, después de SigmaOmega (control clásico) y LambdaPhi (control moderno), y funciona del mismo modo.

### 1.2 Requisitos

Un solo archivo HTML, en un Chrome, Edge, Firefox o Safari reciente; no hay nada que instalar. Todo el cálculo se hace en el navegador y los ajustes no se envían a ninguna parte. Las fórmulas (las ecuaciones de estado y funciones de transferencia de los paneles, las fórmulas de la tarjeta «Controlador») las compone MathJax, cargado desde Internet; sin conexión se muestran como texto simple. Un enlace de la edición web del libro abre GammaDelta con los ajustes de su ejemplo o problema.

### 1.3 Cómo se escriben los nombres

Los nombres que muestra la pantalla se escriben en **negrita**. Un elemento de una sección de los ajustes se escribe «sección › elemento» (por ejemplo **Incertidumbre de la planta › Crear un conjunto de plantas**), y un elemento de un menú «menú › elemento» (por ejemplo **Archivo › Copiar enlace**).

## 2. Inicio rápido

1. Abra GammaDelta. La planta es el **Sistema de dos inercias (velocidad del motor)**: un motor y una carga unidos por un eje elástico, con una resonancia. El controlador es la **Sensibilidad mixta H∞** con las ponderaciones predeterminadas; los paneles muestran el **Diagrama de bloques**, la **Respuesta temporal de la salida**, el **Diagrama de Bode de la sensibilidad y la sensibilidad complementaria**, el **Diagrama de Bode del lazo abierto** y la **Evaluación del desempeño**.
2. En **Sistema**, elija **Incertidumbre de la planta**, marque **Crear un conjunto de plantas** y pulse **Ajustar la ponderación al conjunto**. La inercia de la carga varía ahora entre la mitad y el doble de su valor, y la ponderación W_I cubre los errores relativos del conjunto.
3. En **Análisis y diseño**, elija **Estabilidad robusta**: muestra ‖W_I T‖∞, el veredicto del teorema de la ganancia pequeña y si cada planta del conjunto da un lazo estable.
4. En **Sistema › Controlador**, cambie el ancho de banda ω_B de W_S y observe cómo cambian |S|, |T| y las respuestas; o elija otro tipo de controlador y compare los diseños (7.7).
5. **Archivo › Copiar enlace** da un enlace que abre estos ajustes.

<!-- shot: overview -->
![La primera pantalla](img/overview.es.png)

## 3. La pantalla

### 3.1 La cabecera y la barra de menús

La cabecera tiene el nombre, el idioma (日本語, English, 中文（简体）, 한국어, ไทย, Français, Deutsch, Español, Português, Русский; los ajustes se mantienen, y este manual está escrito en cada uno de ellos) y la versión, que abre el historial de cambios. La barra de menús tiene estos menús:

| Menú | Qué hace |
|---|---|
| **Archivo** | **Abrir archivo** (ajustes guardados antes), **Guardar en archivo** (los ajustes en un archivo JSON), **Copiar enlace** (un enlace con los ajustes en su dirección), **Restablecer valores predeterminados** y **Exportar resultados** (10) |
| **Gráficas** | Los paneles de gráficas y modelos, en cinco grupos: **Sistema de control**, **Planta**, **Controlador**, **Sensibilidad y sensibilidad complementaria** y **Lazo abierto** (3.3). La lista queda abierta y se pueden elegir cuantos se quiera. En los grupos Planta, Controlador y Sensibilidad y sensibilidad complementaria, los elementos omiten las palabras del encabezado (**Modelo en espacio de estados**, **Función de transferencia**, **Diagrama de Bode**, …); el encabezado del panel y la información emergente del elemento dan su nombre completo |
| **Sistema** | La sección de los ajustes mostrada (3.2): **Planta**, **Incertidumbre de la planta**, **Variaciones de la planta (simulación)**, **Parámetros inciertos**, **Controlador**, **Referencia**, **Perturbación**, **Ruido de medición**, **Saturación del actuador**, **Especificaciones de diseño**, **Polinomio de intervalo** |
| **Análisis y diseño** | Los paneles de análisis y diseño, bajo temas numerados uno al lado de otro: 1. Análisis de la robustez: **Normas y valores singulares**, **Estabilidad robusta**, **Desempeño robusto y límites**, **Polinomio de intervalo y teorema de Kharitonov**; 2. Control H∞: **Diseño H∞**, **Diseño de sensibilidad mixta**, **Conformación de lazo H∞**; 3. Incertidumbre estructurada y μ: **Estructura de la incertidumbre**, **Plano de parámetros**, **Valor singular estructurado μ**, **Iteración D–K**; 4. Desigualdades matriciales lineales: **Desigualdades matriciales lineales (LMI)**, **Análisis con LMI**, **Diseño con LMI**; 5. Control H2, LQG y LPV: **Control H2 y filtro de Kalman**, **LQG y recuperación de la transferencia del lazo**, **Programación de ganancia y LPV**; 6. Reducción de modelos y control digital: **Reducción de modelos**, **Control digital**, **Reducción del controlador**, **Control de datos muestreados**; 7. Evaluación y comparación: **Veredictos de las especificaciones de diseño**, **Evaluación del desempeño**, **Comparación de diseños**, **Comparación de los diseños robustos** |
| **Ejercicios** | Los ejercicios de autoevaluación y las tareas de diseño, agrupados por tema en el orden de los capítulos del libro (9) |
| **Visualización** | Los paneles en **1 columna**, **2 columnas** o **Lado a lado**; **Restablecer la disposición** (3.4); **Volver a abrir las ventanas aparte** (si había alguna abierta) |
| **Ayuda** | Este manual (**⧉** lo abre en una ventana aparte) |

En un teléfono, la página muestra los ajustes o los paneles, elegidos con los dos botones de una barra en la parte inferior de la pantalla.

### 3.2 Los ajustes

El panel de ajustes, a la izquierda, muestra una sección cada vez, elegida en **Sistema**; un clic en una parte del diagrama de bloques muestra la sección de su ajuste. **≪** encima lo pliega en un botón estrecho (**≫** lo vuelve a mostrar), **⇔** lo ensancha hasta la mitad de la ventana, y su borde derecho se puede arrastrar. **⧉** arriba a la derecha de una sección la abre en una ventana aparte.

Cada cambio se calcula de nuevo al instante y redibuja todos los paneles. Un número se usa un momento después de la última tecla; un valor fuera de su intervalo se marca al salir del campo y no se usa. Una matriz o una expresión que no se puede leer se marca con su mensaje, y se conserva la última sin error.

### 3.3 Los paneles

Los paneles de la derecha se eligen en **Gráficas** y **Análisis y diseño**:

| Grupo | Paneles |
|---|---|
| **Sistema de control** | **Diagrama de bloques** (5.1), **Respuesta temporal de la salida**, **Respuesta temporal de la entrada** (5.2) |
| **Planta** | **Modelo en espacio de estados de la planta**, **Función de transferencia de la planta** (5.5), **Conjunto de plantas y ponderación** (4.5), **Modelo en espacio de estados de la planta generalizada** (5.5) |
| **Controlador** | **Modelo en espacio de estados del controlador**, **Función de transferencia del controlador** (5.5) |
| **Sensibilidad y sensibilidad complementaria** | **Diagrama de Bode de la sensibilidad y la sensibilidad complementaria** (5.3), **Funciones de transferencia de S y T**, **Funciones de transferencia de las ponderaciones** (5.5) |
| **Lazo abierto** | **Diagrama de Bode del lazo abierto**, **Diagrama de Nyquist** (5.4) |
| Análisis y diseño | los paneles de los capítulos 5 a 7 |

Un panel que los ajustes no usan (por ejemplo **Conformación de lazo H∞** con un controlador PID) lo indica. Los paneles **Ejercicio de autoevaluación** y **Tarea de diseño** vienen del menú **Ejercicios**.

### 3.4 Mover los paneles y cambiar su tamaño

Cada panel tiene botones arriba: **⠿** (arriba a la izquierda) lo mueve (arrástrelo a otra fila, junto a otro panel o entre dos filas; o use las flechas), **⧉** lo abre en una ventana aparte, **⇤** lo coloca bajo el panel de ajustes (**⇥** lo devuelve) y **×** lo oculta (vuelva a mostrarlo desde su menú). El borde inferior de un panel fija su altura, y el límite entre dos paneles lado a lado reparte sus anchos; un doble clic vuelve al primer tamaño. La disposición se guarda en el navegador; **Visualización › Restablecer la disposición** recupera la primera.

## 4. Configurar el sistema

### 4.1 Las plantas de ejemplo

**Planta › Modelo** elige una de estas plantas. Bajo la elección, un esquema muestra la planta con los símbolos de sus parámetros, su entrada $u$ (en rojo) y su salida $y$ (en azul); siguen sus parámetros, con sus unidades en un modelo físico. En un modelo físico (los sistemas de dos inercias, el sistema masa-resorte-amortiguador, la columna de destilación y el sistema de cuatro tanques), la tarjeta enumera después sus **Estados** (símbolo, significado, unidad, en el orden de su modelo en espacio de estados) y su **Estado inicial** $x(0)$, una entrada por estado: las respuestas temporales suman la respuesta libre del lazo desde $x(0)$ (el controlador empezando en 0) a las respuestas a las señales; las medidas de las especificaciones de diseño siguen siendo las del escalón desde el reposo. En las demás plantas (el primer orden, el primer orden con un cero inestable, el sistema de primer orden inestable y las plantas introducidas), la tarjeta tiene un **Estado inicial** para cada estado del modelo en espacio de estados de la planta: los estados de las matrices introducidas, o de la realización de la función de transferencia que muestra el panel **Modelo en espacio de estados de la planta**.

| Planta | Qué muestra |
|---|---|
| **Sistema de dos inercias (velocidad del motor)** | Un motor y una carga unidos por un eje elástico (inercias, rigidez y amortiguamiento del eje, fricción); se mide la velocidad del motor. La resonancia del eje es el ejemplo que recorre todo el libro |
| **Sistema de dos inercias (velocidad de la carga)** | El mismo sistema midiendo la velocidad de la carga: más difícil de controlar, porque el eje está entre la entrada y la salida |
| **Primer orden** | K/(Ts + 1): la planta más sencilla, con un tiempo muerto dado en **Incertidumbre de la planta** |
| **Masa-resorte-amortiguador** | Una resonancia poco amortiguada (masa, amortiguamiento, rigidez) |
| **Primer orden con un cero inestable** | Un cero en el semiplano derecho, que limita el ancho de banda (6.2) |
| **Sistema de primer orden inestable** | Un polo inestable con un retardo del actuador, que exige un ancho de banda superior (6.2) |
| **Columna de destilación (2 × 2)** | Una planta cuya ganancia cambia mucho con la dirección de la entrada (6.3) |
| **Sistema de cuatro tanques (2 × 2)** | El sistema de cuatro tanques linealizado (secciones, constantes de las bombas, repartos de las válvulas) |

### 4.2 Introducir una planta propia

**Planta › Modelo** también ofrece **Modelo en espacio de estados (introducido)** y **Función de transferencia (introducida)**:

- **Modelo en espacio de estados (introducido)**: las matrices A, B, C, D escritas como en MATLAB, con las filas separadas por ; o un salto de línea: `[0 1; -10 -2]`. `D = 0` es la matriz nula.
- **Función de transferencia (introducida)**: cada elemento es una expresión en s, como `10/(s^2 + 2 s + 10)` o `1/(s + 1)(0.5 s + 1)` (un producto puede escribirse sin * y tiene prioridad sobre /). Varios elementos forman una matriz, con los elementos separados por comas y las filas por ;: `[12.8/(16.7 s + 1), -18.9/(21 s + 1); 6.6/(10.9 s + 1), -19.4/(14.4 s + 1)]`. Cada elemento se lleva a su forma irreducible.

La planta tiene tantas entradas como salidas (como máximo 4) y como máximo 20 estados, y cada elemento es propio. Un texto se lee al salir del campo. Una planta introducida no tiene parámetros: su conjunto de plantas consta solo de su tiempo muerto, y no se puede variar ningún parámetro.

### 4.3 El controlador

**Controlador › Tipo** elige el controlador K (u = K e, e = r − y):

| Tipo | Ajustes |
|---|---|
| **Controlador PID** | **Ganancia proporcional** K_P, **Ganancia integral** K_I, **Ganancia derivativa** K_D y **Filtro de la derivada** τ. Con varios lazos, un PID en cada lazo, con su signo tomado de G(0) |
| **Sensibilidad mixta H∞** | Las ponderaciones W_S (**Ancho de banda de S** ω_B, **Factor de pendiente de W_S** M, **Cota de \|S\| en bajas frecuencias** A), W_T (**Ancho de banda de T** ω_T, las cotas M_T y A_T de \|T\|) y W_u (**Ponderación de u**), y **γ / γ_opt**: el controlador se construye para un γ un poco por encima del menor γ_opt (7.2, 7.3) |
| **Desacoplador G(0)⁻¹ con PID** | Para varios lazos: G(0)⁻¹ seguido del mismo PID en cada lazo (6.3) |
| **Conformación de lazo (ganancia, PI, adelanto, muesca, filtro)** | K(s) = k · (s + ω_I)/s · adelanto o atraso · muesca · filtro pasa bajos; una frecuencia de 0 omite su elemento (7.1) |
| **Conformación de lazo H∞ (Glover–McFarlane)** | El compensador de la conformación de lazo es la ponderación de conformación W₁, y el controlador K∞ que estabiliza G W₁ de forma robusta se coloca después, K = W₁ K∞; **γ / γ_min**. Con varios lazos, **Varios lazos: W₁ incluye G(0)⁻¹** alinea los lazos en bajas frecuencias (7.4) |

Cada función de transferencia de la tarjeta, K(s) (o la ponderación de conformación W₁(s), o el PID C(s) de cada lazo con el desacoplador), W_S(s), W_T(s), W_u y F(s), está en su propio marco, con su fórmula justo antes de sus parámetros, y las pestañas bajo **Tipo** (K(s), W₁(s) o C(s), γ, W_S(s), W_T(s), W_u, F(s)) eligen el marco mostrado (las flechas pasan de una a otra); un tipo nuevo de controlador muestra su primera pestaña, el propio controlador. El marco **Diseño H∞** (pestaña γ) contiene γ / γ_opt o γ / γ_min. Salvo en el diseño H∞, las ponderaciones solo se usan para evaluar el desempeño (los paneles de S y T, el desempeño robusto). El **Prefiltro de la referencia F(s)** = 1/(s/ω_F + 1)ⁿ (su **Ancho de banda del prefiltro** y su **Orden del prefiltro**; ω_F = 0: ninguno) da a todo controlador un segundo grado de libertad (7.5).

### 4.4 Referencia, perturbación, ruido, saturación y tiempo final

- **Referencia**: la referencia r₁ de las respuestas temporales, un **Escalón**, una **Rampa** o una **Onda senoidal**, con su **Amplitud** (y la **Frecuencia angular ω (rad/s)** de una senoidal), o **Ninguna (respuesta libre)**: r = 0, de modo que las respuestas temporales muestran solo la respuesta desde el **Estado inicial** de la planta (4.1), con la perturbación y el ruido si los hay. r en el diagrama de bloques abre esta sección.
- **Perturbación**: ninguna, un escalón o una senoidal, sumada **En la entrada de la planta (u + d)** o **En la salida de la planta (y + d)**, en un canal de una planta multivariable, desde el **Tiempo de inicio t₀ (s)**. El diagrama de bloques la dibuja cuando su amplitud no es 0.
- **Ruido de medición**: su **Desviación típica σ (0: ninguna)**, sumada a cada salida medida (e = r − (y + n)); números pseudoaleatorios normales, iguales cada vez.
- **Saturación del actuador**: **Limitar cada entrada a |u| ≤ u_max** con la **Mayor entrada u_max**. Cada entrada que calcula el controlador se limita antes de entrar en la planta, y las respuestas temporales se simulan paso a paso. No hay antiwindup: un integrador sigue integrando mientras la entrada está limitada. El diagrama de bloques dibuja su bloque, y el panel Respuesta temporal de la entrada los límites ±u_max.

El **Tiempo final (s)** de las respuestas temporales se fija en la parte superior del panel **Respuesta temporal de la salida** (y de **Respuesta temporal de la entrada**; un valor para ambos). Las especificaciones de diseño y la comparación de diseños se miden con la respuesta al escalón sin saturación, sean cuales sean estas señales.

### 4.5 Incertidumbre de la planta

**Incertidumbre de la planta › Crear un conjunto de plantas** crea un conjunto de plantas alrededor de la nominal: hasta dos parámetros variados en intervalos dados como factores de sus valores nominales (por ejemplo 0,5 a 2), con los **Puntos de cada intervalo**, y un **Mayor tiempo muerto (s)**. **Error** elige el error relativo (multiplicativo) o aditivo. La ponderación

W_I(s) = (τ s + r₀)/((τ/r∞) s + 1)

debe cubrir los errores relativos |G_k − G|/|G| de cada planta del conjunto en cada frecuencia; sus r₀, r∞ y τ pueden escribirse, o **Ajustar la ponderación al conjunto** los encuentra (r₀ a partir del error en bajas frecuencias, r∞ a partir de su mayor valor, y el menor τ que cubre). El conjunto representa entonces G(I + W_I Δ) con ‖Δ‖∞ ≤ 1.

El panel **Conjunto de plantas y ponderación** dibuja las ganancias de las plantas del conjunto sobre el |G| nominal, y sus errores relativos bajo |W_I|, con el número de plantas, si la ponderación cubre el conjunto, la mayor razón entre el error y la ponderación, y W_I(s).

<!-- shot: set -->
![El conjunto de plantas (inercia de la carga de 0,5 a 2 veces) y la ponderación ajustada](img/set.es.png)

### 4.6 Variaciones de la planta (simulación)

Esta sección cambia la planta de la simulación mientras el controlador sigue siendo el de la planta nominal:

- **Errores de ganancia de la planta**: G(I + E) (en la entrada) o (I + E)G (en la salida) con E = diag(e₁, e₂, …), con los **Errores relativos** escritos como lista. Sus respuestas se dibujan a trazos, y el panel Evaluación del desempeño indica si ese lazo es estable. En una planta multivariable, errores pequeños en la entrada pueden desbaratar un controlador basado en la inversa (6.3).
- **Variar un parámetro de la planta**: un **Parámetro** multiplicado por cada uno de los **Factores**; las respuestas y |S| de esas plantas se dibujan sobre las nominales, con la estabilidad de cada lazo.

### 4.7 Especificaciones de diseño

**Especificaciones de diseño** fija los límites de la respuesta al escalón de r₁ a y₁ (0: no se exige): **Sobreimpulso ≤ (%)**, **Tiempo de establecimiento ≤ (s)** y **Mayor |u| ≤**, y con **También para cada planta del conjunto** también para la peor planta del conjunto. También pueden exigirse los veredictos de desempeño nominal, estabilidad robusta y desempeño robusto. El panel **Veredictos de las especificaciones de diseño** muestra si el controlador los cumple (7.6). El sobreimpulso se mide desde el valor final.

### 4.8 Polinomio de intervalo

**Polinomio de intervalo** da p(s) = a₀ + a₁s + … + aₙsⁿ con cada aᵢ entre sus **Cotas inferiores** y **Cotas superiores** (desde a₀, separados por comas o espacios), y la **Mayor ω de los conjuntos de valores**. El panel **Polinomio de intervalo y teorema de Kharitonov** lo comprueba (6.4).

### 4.9 Parámetros inciertos

**Parámetros inciertos** da el intervalo de cada parámetro de la planta como porcentaje de su valor: p = p₀(1 + (pct/100)δ) con −1 ≤ δ ≤ 1 (0 %: cierto). Sirve para los sistemas de dos inercias, el sistema masa-resorte-amortiguador y el retardo de primer orden, cuyos modelos están escritos de modo que cada parámetro aparezca una sola vez (un bloque escalar real de Δ cada uno). Los paneles **Estructura de la incertidumbre**, **Plano de parámetros** y **Valor singular estructurado μ** lo usan (6.5).

Con **Dinámica no modelada en la entrada: W_I Δ_I (W_I de la tarjeta Incertidumbre de la planta)**, la dinámica no modelada en la entrada de la planta, G(I + W_I Δ_I) con ‖Δ_I‖∞ ≤ 1 y la ponderación W_I de 4.5, se añade como bloque completo complejo después de los parámetros reales; el margen k_m y el plano son entonces los de los parámetros reales con Δ_I = 0.

## 5. Leer los paneles

### 5.1 Diagrama de bloques

El diagrama de bloques muestra el sistema que describen los ajustes, dibujado con las partes que usan: el prefiltro, el controlador con su estructura (los términos del PID, los elementos de la conformación de lazo, K∞ y W₁, las ponderaciones W_S, W_u, W_T de la sensibilidad mixta con z₁, z₂, z₃) y los valores de sus parámetros, el controlador digital con su muestreador y retenedor, la planta, los errores de ganancia, la incertidumbre W_I Δ del conjunto, la perturbación, el ruido y la saturación. Un clic en una parte abre su ajuste.

**Mostrar** elige **Sistema de control** o **Planta generalizada**. La planta generalizada P (entradas w, u; salidas z, y) se dibuja con el controlador debajo: la planta de la sensibilidad mixta (con la incertidumbre Δ del conjunto de plantas, w_Δ y z_Δ), o, en la conformación de lazo H∞, la planta de su problema de factores coprimos. **Archivo › Exportar resultados** guarda el diagrama como PNG o SVG.

<!-- shot: genplant -->
![La planta generalizada de la sensibilidad mixta con la incertidumbre del conjunto](img/genplant.es.png)

### 5.2 Respuestas temporales

**Respuesta temporal de la salida** dibuja las salidas y con la referencia r; **Respuesta temporal de la entrada** dibuja las entradas u (con el límite de |u| de las especificaciones de diseño, y ±u_max con saturación). Las plantas con un parámetro variado o con errores de ganancia se dibujan sobre la respuesta nominal. Son las respuestas a la referencia, la perturbación y el ruido de 4.4; con los valores predeterminados, la respuesta al escalón.

### 5.3 Sensibilidad y sensibilidad complementaria

**Diagrama de Bode de la sensibilidad y la sensibilidad complementaria** dibuja |S| y |T| (sus valores singulares con varios lazos) bajo las cotas 1/|W_S| y 1/|W_T|: donde una curva queda bajo su cota, la función ponderada es menor que 1. |S| pequeño en bajas frecuencias significa buen seguimiento y rechazo de perturbaciones; |T| pequeño en altas frecuencias significa robustez frente a los errores del modelo y al ruido; S + T = I impide que ambos sean pequeños a la misma frecuencia.

### 5.4 Lazo abierto: diagrama de Bode y diagrama de Nyquist

**Diagrama de Bode del lazo abierto** dibuja las ganancias de G, K y L = GK y la fase de L, con el cruce de ganancia; con la **Conformación de lazo** añade las cotas |W_S| + 1 (|L| por encima en bajas frecuencias) y 1/(|W_T| + 1) (|L| por debajo en altas frecuencias). **Diagrama de Nyquist** dibuja L(jω) con el punto −1 y el círculo del margen vectorial; con un conjunto de plantas, los discos |W_I L| alrededor de L(jω), en rojo donde un disco contiene −1. La fase, los márgenes y el diagrama de Nyquist son para un solo lazo (una entrada y una salida).

### 5.5 Modelos: espacio de estados y funciones de transferencia

- **Modelo en espacio de estados de la planta**: la matriz [A B; C D] de G, con sus filas y columnas etiquetadas por x, u e y.
- **Función de transferencia de la planta**, **Función de transferencia del controlador**: cada elemento como cociente de polinomios en su forma irreducible (sin los polos y ceros que se cancelan, con denominador mónico), con sus polos y ceros. G_ij va de la entrada u_j a la salida y_i; K_ij del error e_j a la entrada u_i.
- **Modelo en espacio de estados del controlador**: [A_K B_K; C_K D_K] de K.
- **Modelo en espacio de estados de la planta generalizada**: [A B₁ B₂; C₁ D₁₁ D₁₂; C₂ D₂₁ D₂₂] de la planta generalizada del diagrama de bloques, con sus filas y columnas etiquetadas por los estados de G y de las ponderaciones (x_S (W_S), …), las entradas w, u y las salidas z, y, con los tamaños de los bloques.
- **Funciones de transferencia de S y T**: cada elemento de S = (I + GK)⁻¹ y T = GK(I + GK)⁻¹ (S_ij y T_ij de r_j a e_i y a y_i).
- **Funciones de transferencia de las ponderaciones**: W_S, W_T y W_u, W_I cuando el conjunto de plantas está activado, y la ponderación de conformación W₁ de la conformación de lazo H∞, con el uso de cada una.

### 5.6 Evaluación del desempeño

**Evaluación del desempeño** enumera los resultados de los ajustes: si el lazo cerrado es estable, γ_opt y el γ del controlador (controladores H∞), las normas H∞ ‖S‖∞, ‖T‖∞, ‖W_S S‖∞, ‖W_T T‖∞, ‖W_u KS‖∞ y ‖[W_S S; W_u KS; W_T T]‖∞, los márgenes de ganancia, de fase y vectorial (1/‖S‖∞), el orden del controlador, el pico de |u| en la respuesta al escalón, la mayor parte real de los polos en lazo cerrado y los propios polos, y la estabilidad de los lazos con errores de ganancia o un parámetro variado.

### 5.7 Normas y valores singulares

**Normas y valores singulares** dibuja los valores singulares en frecuencia del **Sistema** elegido: G, L, S, T, KS, o con varios lazos S_I y T_I en la entrada. Da la norma H∞ con su frecuencia y la norma H2, la descomposición en valores singulares en **SVD en ω₀ (rad/s)** con las direcciones principales de entrada y salida y el número de condición σ₁/σ₂, la matriz de ganancias relativas Λ(ω₀) y, con dos entradas, la ganancia en la **Dirección de la entrada θ (°)**.

## 6. Analizar la robustez

### 6.1 Estabilidad robusta

**Estabilidad robusta** comprueba el lazo frente a la ponderación W_I del conjunto (4.5): dibuja |T| bajo 1/|W_I| y |W_I T|, y da ‖W_I T‖∞ con su frecuencia, el veredicto del teorema de la ganancia pequeña (robustamente estable cuando ‖W_I T‖∞ < 1), el margen de estabilidad 1/‖W_I T‖∞ y las plantas del conjunto comprobadas una por una (un tiempo muerto por su aproximación de Padé de orden 2).

La prueba de la ganancia pequeña es suficiente, no necesaria: en la captura, la ponderación de primer orden que cubre la resonancia del conjunto es grande, así que la prueba dice que no, mientras que cada planta del conjunto da un lazo estable. Una ponderación de orden mayor, o un conjunto descrito con más detalle, sería menos conservador.

<!-- shot: robust -->
![Estabilidad robusta de la conformación de lazo H∞ sobre el conjunto](img/robust.es.png)

### 6.2 Desempeño robusto y límites

**Desempeño robusto y límites** dibuja |W_S S|, |W T| y su suma, siendo W el W_I del conjunto o, si no, W_T, con los tres veredictos: desempeño nominal (‖W_S S‖∞ < 1), estabilidad robusta (‖W T‖∞ < 1) y desempeño robusto (‖|W_S S| + |W T|‖∞ < 1, para una entrada y una salida). Dibuja ln|S| sobre un eje de frecuencia lineal con la integral de sensibilidad de Bode (calculada, y por su fórmula a partir de los polos inestables), y da los ceros y polos inestables de G con las cotas inferiores |W_S(z)| y |W(p)| que imponen: un cero inestable lento limita el ancho de banda por arriba, un polo inestable rápido por abajo. Pruebe **Primer orden con un cero inestable** y **Sistema de primer orden inestable**.

### 6.3 Varias entradas y salidas

Con una planta 2 × 2, **Normas y valores singulares** muestra cuánto depende la ganancia de la dirección de la entrada (el número de condición y la matriz de ganancias relativas). El **Desacoplador G(0)⁻¹ con PID** invierte la planta en bajas frecuencias; **Variaciones de la planta (simulación) › Errores de ganancia de la planta** muestra entonces cómo errores pequeños en la entrada pueden estropearlo, y **Comparación de diseños** lo compara con la sensibilidad mixta y la conformación de lazo H∞ en todas las combinaciones de los signos de los errores, con la interacción (el mayor |y₂| tras un escalón de r₁).

### 6.4 Polinomio de intervalo y teorema de Kharitonov

**Polinomio de intervalo y teorema de Kharitonov** comprueba el polinomio de intervalo de 4.8: los cuatro polinomios de Kharitonov, su estabilidad y sus raíces, y el veredicto (todos los polinomios de la familia son estables cuando lo son los cuatro); y los conjuntos de valores p(jω) —rectángulos— en 31 frecuencias hasta la mayor ω, indicando si alguno, en una malla fina, contiene el origen (la condición de exclusión del cero).

### 6.5 Incertidumbre estructurada y μ

Los parámetros inciertos de 4.9, extraídos de la planta y cerrados por el controlador, dan el lazo M–Δ con Δ = diag(δ₁, δ₂, …).

**Estructura de la incertidumbre** muestra los bloques de Δ con sus intervalos, el tamaño de M(s) y el mayor error de F_u(P, Δ) frente al modelo en los vértices de la caja (la comprobación de la LFT).

**Plano de parámetros** muestra la estabilidad del lazo en una rejilla de dos parámetros (elegidos encima de la gráfica; los demás nominales), con la caja de los intervalos, la mayor caja en la que todo lazo es estable (el margen k_m de los parámetros reales) y la caja que garantiza el teorema de pequeña ganancia con un bloque completo (1/‖M‖∞).

**Valor singular estructurado μ** dibuja las cotas superior e inferior de μ(M(jω)) con σ̄(M), y da el pico de μ, el veredicto de estabilidad robusta (μ < 1), el margen k_m = 1/μ con la peor combinación de los parámetros y la frecuencia de su polo en el eje imaginario, y el veredicto del teorema de pequeña ganancia; debajo, las respuestas al escalón de las plantas en los vértices de la caja, la de la peor dirección en negrita. μ tarda unos segundos: solo se calcula mientras el panel está visible. Las frecuencias son las de una rejilla, refinada alrededor de los picos de μ (el μ de parámetros reales tiene picos agudos entre los puntos de una rejilla); las frecuencias añadidas son los puntos pequeños sobre las curvas. La tabla da también el mayor sobreimpulso y el mayor tiempo de establecimiento en la caja, buscados también en su interior (búsqueda por patrones desde los vértices y la peor dirección), e indica si cada uno está en un vértice o en el interior; la respuesta del mayor sobreimpulso va a trazos.

Con **Desempeño robusto (W_S S y W_u KS de la tarjeta Controlador)** marcado, el panel calcula también μ de desempeño robusto por el teorema del lazo principal: se añade a Δ un bloque completo de desempeño de [W_S e; W_u u] (las ponderaciones de la tarjeta Controlador) a la referencia, y μ < 1 significa que toda planta de la caja cumple el desempeño.

Los cálculos que tardan un segundo o más (aquí μ; en el capítulo 7 las LMI, los márgenes de LQG, LPV, la iteración D–K, la reducción, los diseños de datos muestreados y la comparación de los diseños) se ejecutan en segundo plano, en Web Workers: la página responde mientras se ejecutan y su panel muestra el botón **Detener**. Un cálculo detenido se reanuda con **Calcular de nuevo**, o con **Continuar** si se hace paso a paso.

## 7. Diseñar control robusto

### 7.1 Conformación de lazo clásica

Con **Conformación de lazo (ganancia, PI, adelanto, muesca, filtro)**, el compensador se construye con una ganancia, una acción integral (frecuencia de corte ω_I), un adelanto o atraso (centro ω_m y razón α), una muesca (frecuencia ω_n y el amortiguamiento de sus ceros y polos) y un filtro pasa bajos (frecuencia de corte ω_f). El diagrama de Bode del lazo abierto muestra |L| entre las cotas |W_S| + 1 y 1/(|W_T| + 1); una muesca en la resonancia del sistema de dos inercias elimina el pico.

### 7.2 Diseño H∞

**Diseño H∞** muestra cómo se encuentra el controlador H∞ de la planta generalizada: los niveles de la bisección en γ con la razón por la que falla cada uno (una ecuación de Riccati sin solución estabilizante, o ρ(X∞Y∞) ≥ γ²), las soluciones X∞ e Y∞ con ρ(X∞Y∞) y γ² en el γ elegido, y el orden y los polos del controlador. Un **γ / γ_opt** menor que 1 muestra por qué no existe controlador a ese nivel.

### 7.3 Sensibilidad mixta

**Diseño de sensibilidad mixta** muestra las funciones ponderadas |W_S S|, |W_u KS| y |W_T T| frente a γ, y |S|, |T| y |KS| frente a γ/|W|, con el pico de cada término y el mayor (el término que fija γ), los anchos de banda de S y T, ‖S‖∞, ‖T‖∞, el mayor |u|, la pendiente de |K| en altas frecuencias, los órdenes de G y de las ponderaciones y, con el conjunto de plantas, ‖W_I T‖∞ y los lazos estables del conjunto. Suba ω_B para un lazo más rápido, baje ω_T para la robustez en altas frecuencias, suba w_u para una entrada menor.

<!-- shot: mix -->
![Diseño de sensibilidad mixta](img/mix.es.png)

### 7.4 Conformación de lazo H∞

Con **Conformación de lazo H∞ (Glover–McFarlane)**, el lazo se conforma primero con W₁ (el compensador de la conformación de lazo), y K∞ estabiliza después G W₁ de forma robusta frente a la incertidumbre de los factores coprimos. El panel **Conformación de lazo H∞** dibuja el lazo conformado |G W₁| y el lazo obtenido |G K|, con γ_min, el mayor margen de estabilidad ε_max = 1/γ_min, el γ y el ε del controlador, su orden y sus polos, y los márgenes de ganancia y de fase. Un ε_max superior a aproximadamente 0,25 indica que la forma se mantiene de forma robusta; un ε_max pequeño pide una nueva forma.

<!-- shot: hls -->
![Conformación de lazo H∞ del sistema de dos inercias](img/hls.es.png)

### 7.5 Dos grados de libertad

El **Prefiltro de la referencia F(s)** = 1/(s/ω_F + 1)ⁿ (4.3) conforma la respuesta a la referencia sin cambiar el lazo: la robustez la fija K, el seguimiento F. Se dibuja en el diagrama de bloques y lo usa todo controlador.

### 7.6 Veredictos de las especificaciones de diseño

**Veredictos de las especificaciones de diseño** mide la respuesta al escalón de la planta nominal y, con **También para cada planta del conjunto**, la de la peor planta del conjunto: sobreimpulso, tiempo de establecimiento y mayor |u| frente a sus límites (4.7), y los veredictos de desempeño nominal, estabilidad robusta y desempeño robusto cuando se exigen.

### 7.7 Comparación de diseños

**Comparación de diseños** guarda hasta cuatro diseños (**Guardar este diseño**: el controlador y el prefiltro de los ajustes actuales) y los ejecuta sobre la planta y el conjunto de los ajustes: las respuestas al escalón de y y u (la planta nominal en trazo grueso, las plantas del conjunto en trazo fino), y una tabla con el sobreimpulso, el tiempo de establecimiento y el mayor |u| nominales y peores, los lazos estables del conjunto, ‖S‖∞ y ε. **Límite de |u| (0: ninguno)** simula los diseños con la entrada limitada. **Borrar los diseños guardados** los olvida.

<!-- shot: compare -->
![PI, sensibilidad mixta y conformación de lazo H∞ sobre el mismo conjunto](img/compare.es.png)

### 7.8 Reducción de modelos

**Reducción de modelos** baja el orden del controlador (K, o K∞ de la conformación de lazo H∞) por truncamiento balanceado: **Orden del controlador (0: completo)**. Dibuja los valores singulares de Hankel (azul: conservados, rojo: eliminados) y da la cota 2 Σ σᵢ de los eliminados, el error real ‖K − K_r‖∞ y el error que garantiza la estabilidad del lazo. El controlador reducido lo usan todos los paneles.

### 7.9 Control digital

**Control digital** muestrea el controlador (el reducido cuando se fija un orden) con el **Periodo de muestreo Ts (0: ninguno)** y la **Discretización** (**Tustin (transformación bilineal)** o **Retenedor de orden cero**). Dibuja la respuesta al escalón en los instantes de muestreo frente a la continua, y da el radio espectral del lazo muestreado, sus márgenes de ganancia, de fase y vectorial, las plantas del conjunto con un lazo muestreado estable y las ecuaciones de actualización del controlador discreto, x[k+1] = A x[k] + B e[k] y u[k] = C x[k] + D e[k], con los valores de A, B, C, D.

### 7.10 Iteración D–K

**Iteración D–K** diseña un controlador de desempeño robusto con los parámetros inciertos de 4.9 y las ponderaciones W_S y W_u de la tarjeta Controlador (síntesis μ). Cada iteración diseña el controlador H∞ de la planta escalada por D(s) (el paso K; el primero con D = I), calcula μ de su lazo y ajusta los escalados d_i(ω) de la cota superior de μ con D_i(s) estables de fase mínima del **Orden de los ajustes de D** (el paso D). Los parámetros reales se toman como complejos en el paso D, así que el diseño es conservador para ellos.

**Siguiente iteración** ejecuta una iteración y **Ejecutar la iteración D–K** las restantes hasta el **Máximo de iteraciones**; cada iteración tarda unos segundos, y la iteración se detiene también cuando el pico de μ baja menos del 1 % o un controlador no estabiliza el lazo. El panel muestra la cota superior de μ de cada iteración, los escalados del último paso D con sus ajustes, el registro de las iteraciones (γ alcanzado, pico de μ con los parámetros reales reales y todo complejo, orden del controlador, método) y las respuestas al escalón del mejor controlador en los vértices de la caja con la respuesta nominal del controlador de la configuración.

### 7.11 Desigualdades matriciales lineales (LMI)

**Desigualdades matriciales lineales (LMI)** dibuja el conjunto factible de una LMI F(x) ⪰ 0 en dos variables x = (x₁, x₂) y resuelve el programa semidefinido que minimiza cᵀx sobre él con un método primal–dual de punto interior. La **LMI** es una de tres: **Complemento de Schur [[x₁, 1], [1, x₂]] ⪰ 0**; **Desigualdad de Lyapunov de A (X₂₂ = 1)**, es decir X ⪰ 0 y −(AᵀX + XA) ⪰ 0 con X = [[x₁, x₂], [x₂, 1]] para una matriz **A** de 2 × 2, que tiene puntos interiores exactamente cuando A es estable; y **F₀ + x₁F₁ + x₂F₂ ⪰ 0 (introducida)**, con matrices simétricas **F₀**, **F₁**, **F₂** del mismo tamaño. Debajo se fijan el **Costo c** y los intervalos de x₁ y x₂.

El plano muestra los puntos de una malla donde cada bloque es definido positivo, los iterados del método de punto interior desde x = 0 (el inicio no tiene que ser factible), la solución y la recta cᵀx = costo óptimo; debajo, la brecha y el residuo mayor de cada iterado en log₁₀. La tabla da el estado, la solución, el costo primal cᵀx y el costo dual −Σ tr(F₀Z), la brecha de dualidad, el número de iteraciones, el menor valor propio de cada bloque en la solución (cero para un bloque en la frontera) y, para la desigualdad de Lyapunov, los valores propios de A.

### 7.12 Análisis con LMI

**Análisis con LMI** resuelve LMI sobre el lazo cerrado de los ajustes. Para el **Sistema de las normas** elegido (**sensibilidad complementaria T**, **sensibilidad S** o **KS (de r a u)**) da la norma H∞ por el lema real acotado y la norma H2 por su LMI, cada una junto al valor de la bisección hamiltoniana o del gramiano. Para los parámetros inciertos de la tarjeta **Parámetros inciertos**, examina el lazo cerrado en los vértices de su caja: estabilidad cuadrática (una sola matriz de Lyapunov X para todos los vértices) en la caja de los ajustes y el mayor factor k_Q de la caja que la conserva, junto al margen de estabilidad exacto k_m de los parámetros reales. El botón **X dependiente de los parámetros** hace lo mismo con una matriz de Lyapunov por vértice (un X dependiente de los parámetros, con matrices auxiliares comunes), una LMI cada vez: da el veredicto en la caja y el mayor factor k_P. Un gráfico compara k_Q, k_P y k_m con la caja de los ajustes (factor 1).

La matriz del lazo cerrado es multiafín en los parámetros (en los inversos de las inercias, masas y constantes de tiempo), por lo que una LMI que se cumple en los vértices se cumple en toda la caja. Los modos muy rápidos que pueden tener los controladores H∞ (más de 1000 veces el polo más rápido de la planta) se sustituyen por sus ganancias estáticas para las LMI, como indica la tabla; un valor que el solver no alcanzó con su tolerancia se marca como el mejor iterado.

### 7.13 Diseño con LMI

**Diseño con LMI** diseña con LMI una realimentación de estado u = Kx para la planta de los ajustes, con la perturbación de entrada w que entra junto con u y la salida z = [y; ρu]. El **Objetivo** es la norma H2 o la norma H∞ de w a z, con el **Peso de u ρ**; la **Tasa de decaimiento α** pide a los polos en lazo cerrado partes reales menores que −α, y el **Amortiguamiento ζ** un amortiguamiento de al menos ζ (0 desactiva cada uno). Con **Todos los vértices de la caja**, el mismo K debe cumplir las LMI en todos los vértices de la caja de la tarjeta **Parámetros inciertos** (un K que estabiliza cuadráticamente). Las LMI se escriben en X ≻ 0 e Y = KX, de modo que K = YX⁻¹; primero se halla la menor cota y luego K se toma bien dentro de las LMI a 1,05 veces esta.

El gráfico muestra los polos en lazo cerrado (nominal y en los vértices de la caja) con la frontera de la región, y debajo la respuesta de y a un escalón unitario de w. La tabla da K, la cota de las LMI (γ o √tr W), la norma con K para la planta nominal y la mayor en los vértices, la mayor parte real y el menor amortiguamiento de los polos, el polo más rápido, y si los polos están en la región. Con la región y el objetivo en un solo X, la cota supera la norma alcanzada: es el precio de una matriz de Lyapunov común. Con el objetivo H∞ y un ρ pequeño, la cota es cercana a ρ: una perturbación constante debe ser compensada por u. Debajo, para comparar, la tabla da γ_opt de la realimentación de salida H∞ de los pesos de sensibilidad mixta de la tarjeta Controlador por las ecuaciones de Riccati y por LMI, y ‖F_l(P, K)‖∞ y el orden del controlador LMI construido para 1,1 γ_opt.

### 7.14 Control H2 y filtro de Kalman

**Control H2 y filtro de Kalman** añade a la planta de los ajustes un ruido de proceso blanco w, que entra con u, y un ruido de medición blanco v, sumado a y, con las intensidades **Ruido de proceso W** y **Ruido de medición V**. El filtro de Kalman x̂' = Ax̂ + Bu + L(y + v − Cx̂) tiene la ganancia L = PCᵀ/V, donde P, la covarianza del error de estimación en régimen permanente, resuelve la ecuación de Riccati del filtro AP + PAᵀ − PCᵀCP/V + W BBᵀ = 0. El LQR u = −Kx minimiza E[yᵀy + ρ²uᵀu] con el **Peso de u ρ**, y el controlador H2 (LQG) es u = −Kx̂.

Con **Lazo** en **Estimación (u un escalón unitario)**, la primera gráfica muestra el y verdadero, el y + v medido y la estimación Cx̂ para un escalón unitario de u; con **Control LQG (H2)**, muestra y con el controlador H2 e y sin control bajo el mismo w. La segunda gráfica muestra el **Estado mostrado** y su estimación, con la banda x̂ ± 2σ de P. Los ruidos se mantienen constantes en cada uno de los 2000 pasos (varianzas W/h y V/h); la **Semilla de los ruidos** los cambia. La tabla da L, las desviaciones típicas √P_ii y el RMS de los errores en la segunda mitad de la simulación, los polos del filtro, K y los polos del regulador, la norma H2 del lazo LQG de los ruidos normalizados a [y; ρu] con su cuadrado descompuesto en tr(CᵀC P) + tr(X L V Lᵀ), y si los polos en lazo cerrado son los del regulador y del filtro (la separación). El controlador H2 requiere D = 0.

### 7.15 LQG y recuperación de la transferencia del lazo

**LQG y recuperación de la transferencia del lazo** compara, para una planta de una entrada y una salida, el lazo del LQR, K(sI − A)⁻¹B, con los lazos K(s)G(s) de controladores LQG, abiertos en la entrada de la planta. El LQR es el del **Peso de u ρ**, como en 7.14; el filtro de cada controlador LQG se diseña con el ruido de medición **Ruido de medición V** y el ruido de proceso W + q², que entra con u, para cada valor de **Recuperación q (lista)** (de uno a cinco números): q = 0 es el controlador LQG del **Ruido de proceso W**, y un q grande recupera el lazo del LQR cuando la planta es de fase mínima (recuperación de la transferencia del lazo, Doyle y Stein), a costa de un filtro rápido.

El diagrama de Nyquist muestra los lazos cerca de −1 con el círculo |1 + L| = 1, en el que el lazo del LQR nunca entra (márgenes de ganancia [1/2, ∞) y margen de fase de al menos 60°); debajo están sus ganancias. La tabla da, para el LQR, cada controlador LQG y el controlador de los ajustes, el intervalo de ganancias que mantienen estable el lazo, el margen de fase, el mínimo de |1 + L| y el margen k_m de los parámetros inciertos (6.5), calculado después de dibujar la página.

### 7.16 Programación de ganancia y LPV

**Programación de ganancia y LPV** hace variar un parámetro de un sistema de ejemplo, el **Parámetro θ** (por defecto la inercia de la carga del sistema de dos inercias), en **Rango ± (%)** alrededor de su valor en los ajustes. Las plantas de los dos extremos son los vértices de un politopo que contiene todas las plantas intermedias cuando la matriz del sistema es afín en θ o en 1/θ (la tabla da la distancia); las matrices de entrada y de salida no deben cambiar con θ. El desempeño es la norma H∞ de la perturbación w (que entra según **Entrada de la perturbación w**: con u, o como derivada de un estado) a z = [y; ρu], con el **Peso de u ρ**. Se diseñan dos realimentaciones de estado con LMI: la ganancia robusta fija, con una sola matriz de Lyapunov para ambos extremos, válida por rápido que varíe θ; y la ganancia LPV K(θ) de una matriz de Lyapunov que depende de θ, para la mayor velocidad de una variación sinusoidal de θ con el **Periodo de la variación T (s)** (Wu; Apkarian y Adams).

La primera gráfica muestra las normas H∞ de los dos lazos cerrados con θ congelado en el rango, con las cotas de las LMI y la cota con θ congelado (velocidad 0). La segunda muestra sus respuestas a un escalón unitario de w mientras θ varía como en la tercera (dos periodos). La tabla da la velocidad, las tres cotas, las mayores normas con θ congelado, las ganancias, los picos de las respuestas y la distancia de las plantas al politopo.

### 7.17 Reducción del controlador

**Reducción del controlador** reduce el controlador de un lazo de una entrada y una salida a cada orden por debajo del suyo, con el **Método** elegido: **Truncamiento balanceado** (la cota 2 Σ σᵢ de ‖K − K_r‖∞); **Aproximación en norma de Hankel** (la aproximación óptima en norma de Hankel de Glover: ‖K − K_r‖_H = σᵣ₊₁, y ‖K − K_r‖∞ es a lo sumo Σ σᵢ, la mitad de la cota del truncamiento balanceado); **Factores coprimos** (truncamiento balanceado de los factores coprimos normalizados de K, que puede ser inestable; el lazo sigue estable mientras el error de los factores sea menor que el margen de estabilidad b(G, K)); y **Ponderado por el lazo cerrado** (el truncamiento balanceado ponderado en frecuencia de Enns con el peso de entrada S y el peso de salida S G, ya que T − T_r ≈ S G (K − K_r) S; no se asegura ni la estabilidad ni una cota). Los otros tres métodos conservan tal cual la parte inestable de K (un integrador). **Controlador** elige el controlador: **El de la configuración**, o **El mejor de la iteración D–K**, el mejor controlador de la ejecución de la **Iteración D–K** (ejecútela antes en su panel). **Orden r** fija el orden que se muestra en las gráficas.

La primera gráfica muestra las ganancias de K, de K_r y de su diferencia; la segunda, las respuestas al escalón de los lazos con K y con K_r; la tercera, con parámetros inciertos, el pico de μ del desempeño robusto (como en la **Iteración D–K**) frente al orden, con el de K, calculado un orden cada vez después de dibujar la página (sin parámetros inciertos, ‖T − T_r‖∞). La tabla da para cada orden el valor truncado, la cota, ‖K − K_r‖∞ (para los factores coprimos, el error de los factores, en verde por debajo de b(G, K)), ‖S G (K − K_r)‖∞ (en verde por debajo de 1: el lazo sigue estable con seguridad por el teorema de la pequeña ganancia), ‖T − T_r‖∞ y el pico de μ; debajo vienen el orden de K, los estados de su parte inestable, μ de K y la norma de Hankel del error del orden mostrado.

### 7.18 Control de datos muestreados

**Control de datos muestreados** pone un controlador digital en la planta de la configuración (un solo lazo): su entrada se mantiene durante cada **Periodo de muestreo h (s)** y su salida se muestrea al comienzo. El problema es la sensibilidad mixta de los pesos de la tarjeta Controlador, con la referencia que llega a través del pasa bajos (ω_r/(s + ω_r))² de **Ancho de banda de la referencia ω_r**, de modo que la entrada exógena llega al muestreador solo a través de sistemas estrictamente propios (una señal que llega directamente sufre aliasing). Se comparan tres controladores: **Diseño continuo, Tustin** (el controlador de la configuración discretizado con Tustin), **Diseño discreto en las muestras** (el diseño H∞ discreto que solo ve las señales en las muestras) y **Diseño de datos muestreados (N = 4)** (el diseño H∞ de la planta elevada con **Muestras rápidas N** instantes por periodo, que ve las señales entre las muestras). Los diseños, por LMI a través de la transformación bilineal, tardan unos segundos cada uno y se calculan después de pulsar **Ejecutar los diseños** (luego con cada cambio de la configuración).

La primera gráfica muestra las respuestas al escalón de los lazos entre las muestras (las muestras como puntos) con el lazo continuo del controlador de la configuración. Con **Barrer el periodo**, la segunda gráfica muestra las normas de datos muestreados de los tres controladores para periodos de h/2 a 3h, calculadas una a una. La tabla da para cada controlador la norma en las muestras, la norma de datos muestreados (elevación con 32 instantes), el radio espectral del lazo en las muestras y los picos de y entre las muestras y en ellas; la última fila da la norma del lazo continuo.

### 7.19 Comparación de los diseños robustos

**Comparación de los diseños robustos** hace los diseños de los dos libros para el lazo de los parámetros inciertos de la configuración (un solo lazo de un sistema de ejemplo) y los mide del mismo modo, uno a uno después de pulsar **Ejecutar los diseños**: **Sensibilidad mixta H∞** y **Conformación de lazo H∞** (con los pesos y la conformación de la configuración), **LQG** (W, V y ρ de **Control H2 y filtro de Kalman**; sin acción integral), **Síntesis μ (D–K)** (dos iteraciones, ajustes de orden 1, como **Iteración D–K**; unas decenas de segundos) y el controlador μ reducido al orden 4 por los pesos del lazo cerrado.

La primera gráfica muestra las respuestas al escalón nominales, la segunda las cotas superiores de μ del desempeño robusto (log₁₀). La tabla da para cada diseño el orden, el pico de μ (en verde por debajo de 1), el margen k_m de los parámetros inciertos (la caja puede crecer k_m veces; en verde por encima de 1), el sobrepaso y el tiempo de establecimiento de la respuesta nominal y de la peor respuesta en la caja (buscada también en su interior, no solo en los vértices), el mayor periodo hasta el que el lazo del controlador discretizado por Tustin es estable en las muestras, y el tiempo del diseño.

## 8. Cómo escribir las entradas: resumen

| Campo | Cómo se escribe | Ejemplo |
|---|---|---|
| Matrices A, B, C, D | elementos separados por espacios o comas, filas por ; o un salto de línea | `[0 1; -10 -2]` |
| Función de transferencia | una expresión en s; un producto sin * tiene prioridad sobre / | `10/(s^2 + 2 s + 10)`, `1/(s + 1)(0.5 s + 1)` |
| Matriz de funciones de transferencia | elementos separados por comas, filas por ; | `[1/(s + 1), 0; 0, 2/(s + 3)]` |
| Errores relativos, factores | una lista separada por comas o espacios | `0.2, -0.2`, `0.5, 2` |
| Cotas de un polinomio de intervalo | desde a₀ | `1, 3, 2, 1` |

## 9. Ejercicios

El menú **Ejercicios** enumera, bajo los temas de los capítulos del libro (numerados), los tipos de ejercicio de autoevaluación y, al final, las tareas de diseño. Se elige un ejercicio cada vez; **Ninguno (sin ejercicio)** lo termina.

### 9.1 Ejercicios de autoevaluación

Un ejercicio de autoevaluación es un problema pequeño que se resuelve a mano. Elegir un tipo muestra solo el panel **Ejercicio de autoevaluación** (los demás paneles se cierran); no cambia los ajustes. Cada **Número** (1 a 9999) da su propio problema, siempre el mismo; **Nuevo problema** elige un número al azar. Escriba cada respuesta (un número; una lista separada por comas donde la etiqueta lo pida) y pulse **Comprobar**: cada entrada se marca como correcta o incorrecta, con una tolerancia de aproximadamente el 1 %. **Mostrar la solución** da los valores verdaderos, y **Mostrar los pasos** muestra la solución paso a paso (**Paso siguiente**). **Probar en el simulador** pone el problema en los ajustes (la planta, el controlador, el conjunto de plantas, la ponderación o el periodo de muestreo del problema; los demás ajustes en sus valores predeterminados) y muestra solo los paneles donde se puede leer la respuesta, con el ejercicio.

| Tema | Tipos |
|---|---|
| Sensibilidad, normas e incertidumbre | **Sensibilidad de un lazo de primer orden**, **Frecuencia de cruce de ganancia y margen de fase**, **Normas H∞ y H2 de un sistema de primer orden**, **Pico de resonancia de un sistema de segundo orden**, **Valores singulares de una matriz**, **Error relativo de un tiempo muerto**, **Ganancia nominal de una ganancia incierta** |
| Estabilidad y desempeño robustos | **Teorema de la ganancia pequeña**, **Teorema de Kharitonov**, **Integral de sensibilidad de Bode**, **Límite por un cero inestable**, **Matriz de ganancias relativas** |
| Diseño e implementación | **Ponderación de la sensibilidad**, **Valor singular de Hankel de un controlador de primer orden**, **Discretización por el método de Tustin** |
| μ y LMI | **Margen de estabilidad de una ganancia incierta**, **Una LMI de dos variables** |
| Control H2, LQG y datos muestreados | **Filtro de Kalman de una planta de primer orden**, **LQR de una planta de primer orden**, **Discretización por retenedor de orden cero**, **Límite de ganancia de un lazo muestreado** |

<!-- shot: quiz -->
![Un ejercicio de autoevaluación sobre el teorema de la ganancia pequeña, con sus primeros pasos](img/quiz.es.png)

### 9.2 Tareas de diseño

**Ejercicios** enumera los tipos de tarea de diseño bajo **Tareas de diseño**: **Control robusto de un sistema de primer orden con tiempo muerto** (su ganancia en un intervalo y un tiempo muerto), **Estabilización robusta de un sistema de primer orden inestable** (su ganancia en un intervalo, un retardo del actuador), **Control robusto de posición de un sistema masa-resorte-amortiguador** (su masa y su amortiguamiento en intervalos) y **Control robusto de velocidad de un sistema de dos inercias** (la inercia de la carga en un intervalo). Elegir uno muestra el panel **Tarea de diseño** arriba, con solo los paneles que la tarea necesita (**Respuesta temporal de la salida**, **Respuesta temporal de la entrada**, **Veredictos de las especificaciones de diseño** y **Estabilidad robusta**; los demás se cierran); elija un **Número** (cada número da otros valores) y pulse **Empezar la tarea**. La planta, el conjunto de plantas, las especificaciones y el tiempo final de la tarea quedan fijados, y el controlador pasa a ser cero. Diseñe cualquier controlador; cada cambio se califica con la peor planta del conjunto (sobreimpulso, tiempo de establecimiento, mayor |u| y lazos estables del conjunto), y el panel indica si la planta, el conjunto, las especificaciones y el tiempo final siguen siendo los de la tarea. **Diseño de referencia** muestra un diseño que cumple la tarea (un controlador PI; un controlador PID para el sistema masa-resorte-amortiguador). En una clase, cada estudiante puede recibir un número y mostrar el enlace de su diseño (**Archivo › Copiar enlace**). **Control digital robusto de un sistema de dos inercias** (la inercia de carga y la rigidez en rangos) pide además un controlador de orden a lo sumo dado (redúzcalo en **Reducción de modelos**) cuyo lazo, discretizado por Tustin con el periodo de la tarea, sea estable para todas las plantas del conjunto; abre también **Reducción de modelos** y **Control digital**.

<!-- shot: task -->
![Una tarea de diseño cumplida por el diseño de referencia](img/task.es.png)

## 10. Guardar, compartir y exportar

- **Archivo › Copiar enlace**: un enlace con el idioma y los ajustes en su dirección, de la forma `#lang=…&s=…`; al abrirlo se empieza con los mismos ajustes. Los enlaces de la edición web del libro tienen la misma forma.
- **Archivo › Guardar en archivo**, **Archivo › Abrir archivo**: los ajustes en un archivo JSON. Los ajustes también se guardan en el navegador.
- **Archivo › Restablecer valores predeterminados**: todos los ajustes vuelven a su primer valor.
- **Archivo › Exportar resultados**:
  - **Respuesta temporal (CSV)**: el tiempo t, la referencia r, cada salida y y cada entrada u.
  - **Respuestas en frecuencia (CSV)**: la frecuencia angular ω y las ganancias (dB) de G, K, L, S y T (el mayor valor singular con varios lazos), y la fase de L para un solo lazo.
  - **Diagrama de bloques (PNG)**, **Diagrama de bloques (SVG)**: el diagrama de bloques de los ajustes como imagen.
  - **Planta, controlador y planta generalizada (MATLAB/Octave)**, **Planta, controlador y planta generalizada (Python)**: sus matrices como script.
- En el artefacto, el visor pregunta antes de guardar un archivo.

## 11. El libro de texto

Cada capítulo de *Hands-On Robust Control* tiene recuadros «Probar en GammaDelta»; en la edición web tienen enlaces que abren GammaDelta con sus ajustes.

| Libro | Funciones de GammaDelta |
|---|---|
| Capítulo 1 | el sistema de dos inercias, variar un parámetro |
| Capítulo 2 | S y T, los márgenes, el diagrama de Nyquist |
| Capítulo 3 | normas y valores singulares |
| Capítulo 4 | el conjunto de plantas y la ponderación W_I |
| Capítulo 5 | estabilidad robusta, teorema de Kharitonov |
| Capítulo 6 | desempeño robusto, los límites del desempeño |
| Capítulo 7 | varias entradas y salidas, errores de ganancia |
| Capítulo 8 | especificaciones de diseño, tareas de diseño |
| Capítulo 9 | conformación de lazo clásica |
| Capítulo 10 | diseño H∞, la planta generalizada |
| Capítulo 11 | sensibilidad mixta |
| Capítulo 12 | conformación de lazo H∞, dos grados de libertad, comparación de diseños |
| Capítulo 13 | control robusto de varios lazos |
| Capítulo 14 | reducción de modelos, control digital |
