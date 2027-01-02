<!-- SPDX-License-Identifier: Apache-2.0 -->
<!-- Copyright 2026 Masanobu Koga -->
# Manual do usuário do GammaDelta

Simulador de controle robusto

<!-- BEGIN:version -->
**Versão 0.79.0** (2027-01-02)
<!-- END:version -->

Masanobu Koga, Kyushu Institute of Technology

<!-- BEGIN:langs -->
[日本語](manual.ja.md) | [English](manual.en.md) | [中文（简体）](manual.zh.md) | [한국어](manual.ko.md) | [ไทย](manual.th.md) | [Français](manual.fr.md) | [Deutsch](manual.de.md) | [Español](manual.es.md) | Português | [Русский](manual.ru.md)
<!-- END:langs -->

> Este manual é o que o botão **Ajuda** do simulador abre. Os nomes da tela são os que a página em português mostra. As capturas de tela estão apenas na versão exibida no GitHub.

## Índice

<!-- BEGIN:toc -->
- [1. Introdução](#1-introdução)
  - [1.1 O que é o GammaDelta](#11-o-que-é-o-gammadelta)
  - [1.2 Requisitos](#12-requisitos)
  - [1.3 Como os nomes são escritos](#13-como-os-nomes-são-escritos)
- [2. Início rápido](#2-início-rápido)
- [3. A tela](#3-a-tela)
  - [3.1 O cabeçalho e a barra de menus](#31-o-cabeçalho-e-a-barra-de-menus)
  - [3.2 As configurações](#32-as-configurações)
  - [3.3 Os painéis](#33-os-painéis)
  - [3.4 Mover os painéis e mudar seu tamanho](#34-mover-os-painéis-e-mudar-seu-tamanho)
- [4. Configurar o sistema](#4-configurar-o-sistema)
  - [4.1 As plantas de exemplo](#41-as-plantas-de-exemplo)
  - [4.2 Inserir uma planta própria](#42-inserir-uma-planta-própria)
  - [4.3 O controlador](#43-o-controlador)
  - [4.4 Referência, perturbação, ruído, saturação e tempo final](#44-referência-perturbação-ruído-saturação-e-tempo-final)
  - [4.5 Incerteza da planta](#45-incerteza-da-planta)
  - [4.6 Variações da planta (simulação)](#46-variações-da-planta-simulação)
  - [4.7 Especificações de projeto](#47-especificações-de-projeto)
  - [4.8 Polinômio intervalar](#48-polinômio-intervalar)
  - [4.9 Parâmetros incertos](#49-parâmetros-incertos)
- [5. Ler os painéis](#5-ler-os-painéis)
  - [5.1 Diagrama de blocos](#51-diagrama-de-blocos)
  - [5.2 Respostas temporais](#52-respostas-temporais)
  - [5.3 Sensibilidade e sensibilidade complementar](#53-sensibilidade-e-sensibilidade-complementar)
  - [5.4 Malha aberta: diagrama de Bode e diagrama de Nyquist](#54-malha-aberta-diagrama-de-bode-e-diagrama-de-nyquist)
  - [5.5 Modelos: espaço de estados e funções de transferência](#55-modelos-espaço-de-estados-e-funções-de-transferência)
  - [5.6 Avaliação de desempenho](#56-avaliação-de-desempenho)
  - [5.7 Normas e valores singulares](#57-normas-e-valores-singulares)
- [6. Analisar a robustez](#6-analisar-a-robustez)
  - [6.1 Estabilidade robusta](#61-estabilidade-robusta)
  - [6.2 Desempenho robusto e limites](#62-desempenho-robusto-e-limites)
  - [6.3 Várias entradas e saídas](#63-várias-entradas-e-saídas)
  - [6.4 Polinômio intervalar e teorema de Kharitonov](#64-polinômio-intervalar-e-teorema-de-kharitonov)
  - [6.5 Incerteza estruturada e μ](#65-incerteza-estruturada-e-μ)
- [7. Projetar controle robusto](#7-projetar-controle-robusto)
  - [7.1 Conformação de malha clássica](#71-conformação-de-malha-clássica)
  - [7.2 Projeto H∞](#72-projeto-h)
  - [7.3 Sensibilidade mista](#73-sensibilidade-mista)
  - [7.4 Conformação de malha H∞](#74-conformação-de-malha-h)
  - [7.5 Dois graus de liberdade](#75-dois-graus-de-liberdade)
  - [7.6 Vereditos das especificações de projeto](#76-vereditos-das-especificações-de-projeto)
  - [7.7 Comparação de projetos](#77-comparação-de-projetos)
  - [7.8 Redução de modelos](#78-redução-de-modelos)
  - [7.9 Controle digital](#79-controle-digital)
  - [7.10 Iteração D–K](#710-iteração-dk)
  - [7.11 Desigualdades matriciais lineares (LMI)](#711-desigualdades-matriciais-lineares-lmi)
  - [7.12 Análise com LMI](#712-análise-com-lmi)
  - [7.13 Projeto com LMI](#713-projeto-com-lmi)
  - [7.14 Controle H2 e filtro de Kalman](#714-controle-h2-e-filtro-de-kalman)
  - [7.15 LQG e recuperação da transferência da malha](#715-lqg-e-recuperação-da-transferência-da-malha)
  - [7.16 Escalonamento de ganho e LPV](#716-escalonamento-de-ganho-e-lpv)
  - [7.17 Redução do controlador](#717-redução-do-controlador)
  - [7.18 Controle amostrado](#718-controle-amostrado)
  - [7.19 Comparação dos projetos robustos](#719-comparação-dos-projetos-robustos)
- [8. Como escrever as entradas: resumo](#8-como-escrever-as-entradas-resumo)
- [9. Exercícios](#9-exercícios)
  - [9.1 Exercícios de autoavaliação](#91-exercícios-de-autoavaliação)
  - [9.2 Tarefas de projeto](#92-tarefas-de-projeto)
- [10. Salvar, compartilhar e exportar](#10-salvar-compartilhar-e-exportar)
- [11. O livro-texto](#11-o-livro-texto)
<!-- END:toc -->

## 1. Introdução

### 1.1 O que é o GammaDelta

O GammaDelta (γΔ: o limitante γ da norma H∞ e a incerteza Δ) é um simulador de controle robusto que funciona no navegador. Uma malha de realimentação formada por uma planta G e um controlador K é analisada frente a todo um conjunto de plantas, e não a um único modelo:

L = GK,　S = (I + L)⁻¹,　T = L(I + L)⁻¹

Você escolhe uma planta (um exemplo, ou suas próprias matrizes ou funções de transferência), descreve a sua incerteza (faixas dos parâmetros e um tempo morto, cobertas por uma ponderação W_I) e projeta um controlador: PID, conformação de malha clássica, sensibilidade mista H∞, conformação de malha H∞ ou um desacoplador para várias malhas. Os painéis mostram as funções de sensibilidade frente às suas ponderações, a estabilidade robusta pelo teorema do pequeno ganho, o desempenho robusto e seus limites, normas e valores singulares, o teorema de Kharitonov para polinômios intervalares, a comparação de projetos, a redução de modelos e o controle digital. As tarefas de projeto dão a cada estudante uma tarefa própria e avaliam o projeto.

Foi feito para aulas de controle robusto e para o livro-texto *Hands-On Robust Control*. É o terceiro aplicativo de uma mesma família, depois do SigmaOmega (controle clássico) e do LambdaPhi (controle moderno), e funciona da mesma forma.

### 1.2 Requisitos

Um único arquivo HTML, num Chrome, Edge, Firefox ou Safari recente; nada a instalar. Todo o cálculo é feito no navegador, e as configurações não são enviadas a lugar nenhum. As fórmulas (as equações de estado e funções de transferência dos painéis, as fórmulas do cartão “Controlador”) são compostas pelo MathJax, carregado da internet; sem conexão, aparecem como texto simples. Um link da edição web do livro abre o GammaDelta com as configurações do seu exemplo ou problema.

### 1.3 Como os nomes são escritos

Os nomes que a tela mostra são escritos em **negrito**. Um item de uma seção das configurações é escrito “seção › item” (por exemplo **Incerteza da planta › Criar um conjunto de plantas**), e um item de um menu “menu › item” (por exemplo **Arquivo › Copiar link**).

## 2. Início rápido

1. Abra o GammaDelta. A planta é o **Sistema de duas inércias (velocidade do motor)**: um motor e uma carga unidos por um eixo elástico, com uma ressonância. O controlador é a **Sensibilidade mista H∞** com as ponderações padrão; os painéis mostram o **Diagrama de blocos**, a **Resposta temporal da saída**, o **Diagrama de Bode da sensibilidade e da sensibilidade complementar**, o **Diagrama de Bode da malha aberta** e a **Avaliação de desempenho**.
2. Em **Sistema**, escolha **Incerteza da planta**, marque **Criar um conjunto de plantas** e pressione **Ajustar a ponderação ao conjunto**. A inércia da carga agora varia da metade ao dobro do seu valor, e a ponderação W_I cobre os erros relativos do conjunto.
3. Em **Análise e projeto**, escolha **Estabilidade robusta**: mostra ‖W_I T‖∞, o veredito do teorema do pequeno ganho e se cada planta do conjunto dá uma malha estável.
4. Em **Sistema › Controlador**, altere a largura de banda ω_B de W_S e veja |S|, |T| e as respostas mudarem; ou escolha outro tipo de controlador e compare os projetos (7.7).
5. **Arquivo › Copiar link** dá um link que abre essas configurações.

<!-- shot: overview -->
![A primeira tela](img/overview.pt.png)

## 3. A tela

### 3.1 O cabeçalho e a barra de menus

O cabeçalho tem o nome, o idioma (日本語, English, 中文（简体）, 한국어, ไทย, Français, Deutsch, Español, Português, Русский; as configurações permanecem como estão, e este manual está escrito em cada um deles) e a versão, que abre o histórico de alterações. A barra de menus tem estes menus:

| Menu | O que faz |
|---|---|
| **Arquivo** | **Abrir arquivo** (configurações salvas antes), **Salvar em arquivo** (as configurações num arquivo JSON), **Copiar link** (um link com as configurações no endereço), **Restaurar padrões** e **Exportar resultados** (10) |
| **Gráficos** | Os painéis de gráficos e modelos, em cinco grupos: **Sistema de controle**, **Planta**, **Controlador**, **Sensibilidade e sensibilidade complementar** e **Malha aberta** (3.3). A lista fica aberta, e pode-se escolher quantos se quiser. Nos grupos Planta, Controlador e Sensibilidade e sensibilidade complementar, os itens omitem as palavras do título (**Modelo em espaço de estados**, **Função de transferência**, **Diagrama de Bode**, …); o título do painel e a dica do item dão o nome completo |
| **Sistema** | A seção das configurações mostrada (3.2): **Planta**, **Incerteza da planta**, **Variações da planta (simulação)**, **Parâmetros incertos**, **Controlador**, **Referência**, **Perturbação**, **Ruído de medição**, **Saturação do atuador**, **Especificações de projeto**, **Polinômio intervalar** |
| **Análise e projeto** | Os painéis de análise e projeto, sob temas numerados lado a lado: 1. Análise da robustez: **Normas e valores singulares**, **Estabilidade robusta**, **Desempenho robusto e limites**, **Polinômio intervalar e teorema de Kharitonov**; 2. Controle H∞: **Projeto H∞**, **Projeto de sensibilidade mista**, **Conformação de malha H∞**; 3. Incerteza estruturada e μ: **Estrutura da incerteza**, **Plano dos parâmetros**, **Valor singular estruturado μ**, **Iteração D–K**; 4. Desigualdades matriciais lineares: **Desigualdades matriciais lineares (LMI)**, **Análise com LMI**, **Projeto com LMI**; 5. Controle H2, LQG e LPV: **Controle H2 e filtro de Kalman**, **LQG e recuperação da transferência da malha**, **Escalonamento de ganho e LPV**; 6. Redução de modelos e controle digital: **Redução de modelos**, **Controle digital**, **Redução do controlador**, **Controle amostrado**; 7. Avaliação e comparação: **Vereditos das especificações de projeto**, **Avaliação de desempenho**, **Comparação de projetos**, **Comparação dos projetos robustos** |
| **Exercícios** | Os exercícios de autoavaliação e as tarefas de projeto, agrupados por tema na ordem dos capítulos do livro (9) |
| **Exibição** | Os painéis em **1 coluna**, **2 colunas** ou **Lado a lado**; **Redefinir o layout** (3.4); **Reabrir as janelas separadas** (quando havia alguma aberta) |
| **Ajuda** | Este manual (**⧉** o abre numa janela separada) |

Num celular, a página mostra as configurações ou os painéis, escolhidos pelos dois botões de uma barra na parte inferior da tela.

### 3.2 As configurações

O painel de configurações, à esquerda, mostra uma seção por vez, escolhida em **Sistema**; um clique numa parte do diagrama de blocos mostra a seção da sua configuração. **≪** acima dele o recolhe num botão estreito (**≫** o mostra de novo), **⇔** o alarga até metade da janela, e sua borda direita pode ser arrastada. **⧉** no canto superior direito de uma seção a abre numa janela separada.

Cada alteração é recalculada na hora e redesenha todos os painéis. Um número é usado um instante após a última tecla; um valor fora da sua faixa é marcado ao sair do campo e não é usado. Uma matriz ou expressão que não pode ser lida é marcada com sua mensagem, e a última sem erro é mantida.

### 3.3 Os painéis

Os painéis à direita são escolhidos em **Gráficos** e **Análise e projeto**:

| Grupo | Painéis |
|---|---|
| **Sistema de controle** | **Diagrama de blocos** (5.1), **Resposta temporal da saída**, **Resposta temporal da entrada** (5.2) |
| **Planta** | **Modelo em espaço de estados da planta**, **Função de transferência da planta** (5.5), **Conjunto de plantas e ponderação** (4.5), **Modelo em espaço de estados da planta generalizada** (5.5) |
| **Controlador** | **Modelo em espaço de estados do controlador**, **Função de transferência do controlador** (5.5) |
| **Sensibilidade e sensibilidade complementar** | **Diagrama de Bode da sensibilidade e da sensibilidade complementar** (5.3), **Funções de transferência de S e T**, **Funções de transferência das ponderações** (5.5) |
| **Malha aberta** | **Diagrama de Bode da malha aberta**, **Diagrama de Nyquist** (5.4) |
| Análise e projeto | os painéis dos capítulos 5 a 7 |

Um painel que as configurações não usam (por exemplo **Conformação de malha H∞** com um controlador PID) informa isso. Os painéis **Exercício de autoavaliação** e **Tarefa de projeto** vêm do menu **Exercícios**.

### 3.4 Mover os painéis e mudar seu tamanho

Cada painel tem botões no topo: **⠿** (canto superior esquerdo) o move (arraste-o para outra linha, ao lado de outro painel ou entre duas linhas; ou use as setas), **⧉** o abre numa janela separada, **⇤** o coloca sob o painel de configurações (**⇥** o traz de volta), e **×** o oculta (mostre-o de novo pelo seu menu). A borda inferior de um painel define sua altura, e a divisa entre dois painéis lado a lado reparte suas larguras; um clique duplo volta ao primeiro tamanho. O layout é mantido no navegador; **Exibição › Redefinir o layout** traz de volta o primeiro.

## 4. Configurar o sistema

### 4.1 As plantas de exemplo

**Planta › Modelo** escolhe uma destas plantas. Sob a escolha, um esboço mostra a planta com os símbolos dos seus parâmetros, sua entrada $u$ (em vermelho) e sua saída $y$ (em azul); seguem seus parâmetros, com as unidades num modelo físico. Num modelo físico (os sistemas de duas inércias, o sistema massa-mola-amortecedor, a coluna de destilação e o sistema de quatro tanques), o cartão lista em seguida seus **Estados** (símbolo, significado, unidade, na ordem do seu modelo em espaço de estados) e seu **Estado inicial** $x(0)$, uma entrada por estado: as respostas temporais somam a resposta livre da malha a partir de $x(0)$ (o controlador começando em 0) às respostas aos sinais; as medidas das especificações de projeto continuam sendo as do degrau a partir do repouso. Nas demais plantas (a primeira ordem, a primeira ordem com um zero instável, o sistema de primeira ordem instável e as plantas inseridas), o cartão tem um **Estado inicial** para cada estado do modelo em espaço de estados da planta: os estados das matrizes inseridas, ou da realização da função de transferência que o painel **Modelo em espaço de estados da planta** mostra.

| Planta | O que mostra |
|---|---|
| **Sistema de duas inércias (velocidade do motor)** | Um motor e uma carga unidos por um eixo elástico (inércias, rigidez e amortecimento do eixo, atrito); mede-se a velocidade do motor. A ressonância do eixo é o exemplo que percorre todo o livro |
| **Sistema de duas inércias (velocidade da carga)** | O mesmo sistema medindo a velocidade da carga: mais difícil de controlar, pois o eixo fica entre a entrada e a saída |
| **Primeira ordem** | K/(Ts + 1): a planta mais simples, com um tempo morto dado em **Incerteza da planta** |
| **Massa-mola-amortecedor** | Uma ressonância pouco amortecida (massa, amortecimento, rigidez) |
| **Primeira ordem com um zero instável** | Um zero no semiplano direito, que limita a largura de banda (6.2) |
| **Sistema de primeira ordem instável** | Um polo instável com um atraso do atuador, que exige uma largura de banda acima dele (6.2) |
| **Coluna de destilação (2 × 2)** | Uma planta cujo ganho muda muito com a direção da entrada (6.3) |
| **Sistema de quatro tanques (2 × 2)** | O sistema de quatro tanques linearizado (seções, constantes das bombas, repartições das válvulas) |

### 4.2 Inserir uma planta própria

**Planta › Modelo** também oferece **Modelo em espaço de estados (inserido)** e **Função de transferência (inserida)**:

- **Modelo em espaço de estados (inserido)**: as matrizes A, B, C, D escritas como no MATLAB, com as linhas separadas por ; ou uma quebra de linha: `[0 1; -10 -2]`. `D = 0` é a matriz nula.
- **Função de transferência (inserida)**: cada elemento é uma expressão em s, como `10/(s^2 + 2 s + 10)` ou `1/(s + 1)(0.5 s + 1)` (um produto pode ser escrito sem * e tem prioridade sobre /). Vários elementos formam uma matriz, com os elementos separados por vírgulas e as linhas por ;: `[12.8/(16.7 s + 1), -18.9/(21 s + 1); 6.6/(10.9 s + 1), -19.4/(14.4 s + 1)]`. Cada elemento é levado à forma irredutível.

A planta tem tantas entradas quanto saídas (no máximo 4) e no máximo 20 estados, e cada elemento é próprio. Um texto é lido ao sair do campo. Uma planta inserida não tem parâmetros: seu conjunto de plantas consiste apenas do seu tempo morto, e nenhum parâmetro pode ser variado.

### 4.3 O controlador

**Controlador › Tipo** escolhe o controlador K (u = K e, e = r − y):

| Tipo | Configurações |
|---|---|
| **Controlador PID** | **Ganho proporcional** K_P, **Ganho integral** K_I, **Ganho derivativo** K_D e **Filtro da derivada** τ. Com várias malhas, um PID em cada malha, com o sinal tirado de G(0) |
| **Sensibilidade mista H∞** | As ponderações W_S (**Largura de banda de S** ω_B, **Fator de inclinação de W_S** M, **Limitante de \|S\| em baixas frequências** A), W_T (**Largura de banda de T** ω_T, os limitantes M_T e A_T de \|T\|) e W_u (**Ponderação de u**), e **γ / γ_opt**: o controlador é construído para um γ um pouco acima do menor γ_opt (7.2, 7.3) |
| **Desacoplador G(0)⁻¹ com PID** | Para várias malhas: G(0)⁻¹ seguido do mesmo PID em cada malha (6.3) |
| **Conformação de malha (ganho, PI, avanço, notch, filtro)** | K(s) = k · (s + ω_I)/s · avanço ou atraso · notch · filtro passa-baixas; uma frequência 0 omite o elemento (7.1) |
| **Conformação de malha H∞ (Glover–McFarlane)** | O compensador da conformação de malha é a ponderação de conformação W₁, e o controlador K∞ que estabiliza G W₁ de forma robusta é colocado depois dele, K = W₁ K∞; **γ / γ_min**. Com várias malhas, **Várias malhas: W₁ inclui G(0)⁻¹** alinha as malhas em baixas frequências (7.4) |

Cada função de transferência do cartão, K(s) (ou a ponderação de conformação W₁(s), ou o PID C(s) de cada malha com o desacoplador), W_S(s), W_T(s), W_u e F(s), fica no seu próprio quadro, com a fórmula logo antes dos parâmetros, e as abas sob **Tipo** (K(s), W₁(s) ou C(s), γ, W_S(s), W_T(s), W_u, F(s)) escolhem o quadro mostrado (as setas passam de uma a outra); um novo tipo de controlador mostra sua primeira aba, o próprio controlador. O quadro **Projeto H∞** (aba γ) contém γ / γ_opt ou γ / γ_min. Exceto no projeto H∞, as ponderações são usadas apenas para avaliar o desempenho (os painéis de S e T, o desempenho robusto). O **Pré-filtro da referência F(s)** = 1/(s/ω_F + 1)ⁿ (sua **Largura de banda do pré-filtro** e sua **Ordem do pré-filtro**; ω_F = 0: nenhum) dá a todo controlador um segundo grau de liberdade (7.5).

### 4.4 Referência, perturbação, ruído, saturação e tempo final

- **Referência**: a referência r₁ das respostas temporais, um **Degrau**, uma **Rampa** ou uma **Onda senoidal**, com sua **Amplitude** (e a **Frequência angular ω (rad/s)** de uma senoide), ou **Nenhuma (resposta livre)**: r = 0, de modo que as respostas temporais mostram apenas a resposta a partir do **Estado inicial** da planta (4.1), com a perturbação e o ruído, se houver. r no diagrama de blocos abre esta seção.
- **Perturbação**: nenhuma, um degrau ou uma senoide, somada **Na entrada da planta (u + d)** ou **Na saída da planta (y + d)**, num canal de uma planta multivariável, a partir do **Tempo de início t₀ (s)**. O diagrama de blocos a desenha quando sua amplitude não é 0.
- **Ruído de medição**: seu **Desvio padrão σ (0: nenhum)**, somado a cada saída medida (e = r − (y + n)); números pseudoaleatórios normais, iguais a cada vez.
- **Saturação do atuador**: **Limitar cada entrada a |u| ≤ u_max** com a **Maior entrada u_max**. Cada entrada calculada pelo controlador é limitada antes de entrar na planta, e as respostas temporais são simuladas passo a passo. Não há anti-windup: um integrador continua integrando enquanto a entrada está limitada. O diagrama de blocos desenha seu bloco, e o painel Resposta temporal da entrada os limites ±u_max.

O **Tempo final (s)** das respostas temporais é definido no topo do painel **Resposta temporal da saída** (e de **Resposta temporal da entrada**; um valor para ambos). As especificações de projeto e a comparação de projetos são medidas na resposta ao degrau sem saturação, quaisquer que sejam esses sinais.

### 4.5 Incerteza da planta

**Incerteza da planta › Criar um conjunto de plantas** cria um conjunto de plantas em torno da nominal: até dois parâmetros variados em faixas dadas como fatores dos seus valores nominais (por exemplo 0,5 a 2), com os **Pontos de cada faixa**, e um **Maior tempo morto (s)**. **Erro** escolhe o erro relativo (multiplicativo) ou aditivo. A ponderação

W_I(s) = (τ s + r₀)/((τ/r∞) s + 1)

deve cobrir os erros relativos |G_k − G|/|G| de cada planta do conjunto em cada frequência; seus r₀, r∞ e τ podem ser digitados, ou **Ajustar a ponderação ao conjunto** os encontra (r₀ a partir do erro em baixas frequências, r∞ a partir do seu maior valor, e o menor τ que cobre). O conjunto passa então a representar G(I + W_I Δ) com ‖Δ‖∞ ≤ 1.

O painel **Conjunto de plantas e ponderação** desenha os ganhos das plantas do conjunto sobre o |G| nominal, e seus erros relativos sob |W_I|, com o número de plantas, se a ponderação cobre o conjunto, a maior razão entre o erro e a ponderação, e W_I(s).

<!-- shot: set -->
![O conjunto de plantas (inércia da carga de 0,5 a 2 vezes) e a ponderação ajustada](img/set.pt.png)

### 4.6 Variações da planta (simulação)

Esta seção altera a planta da simulação enquanto o controlador continua sendo o da planta nominal:

- **Erros de ganho da planta**: G(I + E) (na entrada) ou (I + E)G (na saída) com E = diag(e₁, e₂, …), com os **Erros relativos** escritos como lista. Suas respostas são desenhadas tracejadas, e o painel Avaliação de desempenho diz se essa malha é estável. Numa planta multivariável, pequenos erros na entrada podem desarranjar um controlador baseado na inversa (6.3).
- **Variar um parâmetro da planta**: um **Parâmetro** multiplicado por cada um dos **Fatores**; as respostas e |S| dessas plantas são desenhadas sobre as nominais, com a estabilidade de cada malha.

### 4.7 Especificações de projeto

**Especificações de projeto** define os limites da resposta ao degrau de r₁ para y₁ (0: não exigido): **Sobressinal ≤ (%)**, **Tempo de acomodação ≤ (s)** e **Maior |u| ≤**, e com **Também para cada planta do conjunto** também para a pior planta do conjunto. Os vereditos de desempenho nominal, estabilidade robusta e desempenho robusto também podem ser exigidos. O painel **Vereditos das especificações de projeto** mostra se o controlador os atende (7.6). O sobressinal é medido a partir do valor final.

### 4.8 Polinômio intervalar

**Polinômio intervalar** dá p(s) = a₀ + a₁s + … + aₙsⁿ com cada aᵢ entre seus **Limitantes inferiores** e **Limitantes superiores** (a partir de a₀, separados por vírgulas ou espaços), e a **Maior ω dos conjuntos de valores**. O painel **Polinômio intervalar e teorema de Kharitonov** o testa (6.4).

### 4.9 Parâmetros incertos

**Parâmetros incertos** dá o intervalo de cada parâmetro da planta como porcentagem do seu valor: p = p₀(1 + (pct/100)δ) com −1 ≤ δ ≤ 1 (0 %: certo). Serve para os sistemas de duas inércias, o sistema massa-mola-amortecedor e o atraso de primeira ordem, cujos modelos são escritos de modo que cada parâmetro apareça uma só vez (um bloco escalar real de Δ cada). Os painéis **Estrutura da incerteza**, **Plano dos parâmetros** e **Valor singular estruturado μ** o usam (6.5).

Com **Dinâmica não modelada na entrada: W_I Δ_I (W_I do cartão Incerteza da planta)**, a dinâmica não modelada na entrada da planta, G(I + W_I Δ_I) com ‖Δ_I‖∞ ≤ 1 e a ponderação W_I de 4.5, é acrescentada como bloco cheio complexo depois dos parâmetros reais; a margem k_m e o plano são então os dos parâmetros reais com Δ_I = 0.

## 5. Ler os painéis

### 5.1 Diagrama de blocos

O diagrama de blocos mostra o sistema que as configurações descrevem, desenhado a partir das partes que elas usam: o pré-filtro, o controlador com sua estrutura (os termos do PID, os elementos da conformação de malha, K∞ e W₁, as ponderações W_S, W_u, W_T da sensibilidade mista com z₁, z₂, z₃) e os valores dos seus parâmetros, o controlador digital com seu amostrador e segurador, a planta, os erros de ganho, a incerteza W_I Δ do conjunto, a perturbação, o ruído e a saturação. Um clique numa parte abre sua configuração.

**Mostrar** escolhe **Sistema de controle** ou **Planta generalizada**. A planta generalizada P (entradas w, u; saídas z, y) é desenhada com o controlador embaixo: a planta da sensibilidade mista (com a incerteza Δ do conjunto de plantas, w_Δ e z_Δ), ou, na conformação de malha H∞, a planta do seu problema de fatores coprimos. **Arquivo › Exportar resultados** salva o diagrama como PNG ou SVG.

<!-- shot: genplant -->
![A planta generalizada da sensibilidade mista com a incerteza do conjunto](img/genplant.pt.png)

### 5.2 Respostas temporais

**Resposta temporal da saída** desenha as saídas y com a referência r; **Resposta temporal da entrada** desenha as entradas u (com o limite de |u| das especificações de projeto, e ±u_max com saturação). As plantas com um parâmetro variado ou com erros de ganho são desenhadas sobre a resposta nominal. São as respostas à referência, à perturbação e ao ruído de 4.4; com os padrões, a resposta ao degrau.

### 5.3 Sensibilidade e sensibilidade complementar

**Diagrama de Bode da sensibilidade e da sensibilidade complementar** desenha |S| e |T| (seus valores singulares com várias malhas) sob os limitantes 1/|W_S| e 1/|W_T|: onde uma curva fica abaixo do seu limitante, a função ponderada é menor que 1. |S| pequeno em baixas frequências significa bom seguimento e boa rejeição de perturbações; |T| pequeno em altas frequências significa robustez aos erros do modelo e ao ruído; S + T = I impede que ambos sejam pequenos na mesma frequência.

### 5.4 Malha aberta: diagrama de Bode e diagrama de Nyquist

**Diagrama de Bode da malha aberta** desenha os ganhos de G, K e L = GK e a fase de L, com o cruzamento de ganho; com a **Conformação de malha** acrescenta os limitantes |W_S| + 1 (|L| acima em baixas frequências) e 1/(|W_T| + 1) (|L| abaixo em altas frequências). **Diagrama de Nyquist** desenha L(jω) com o ponto −1 e o círculo da margem vetorial; com um conjunto de plantas, os discos |W_I L| em torno de L(jω), em vermelho onde um disco contém −1. A fase, as margens e o diagrama de Nyquist são para uma única malha (uma entrada e uma saída).

### 5.5 Modelos: espaço de estados e funções de transferência

- **Modelo em espaço de estados da planta**: a matriz [A B; C D] de G, com linhas e colunas rotuladas por x, u e y.
- **Função de transferência da planta**, **Função de transferência do controlador**: cada elemento como razão de polinômios na forma irredutível (sem os polos e zeros que se cancelam, com denominador mônico), com seus polos e zeros. G_ij vai da entrada u_j para a saída y_i; K_ij do erro e_j para a entrada u_i.
- **Modelo em espaço de estados do controlador**: [A_K B_K; C_K D_K] de K.
- **Modelo em espaço de estados da planta generalizada**: [A B₁ B₂; C₁ D₁₁ D₁₂; C₂ D₂₁ D₂₂] da planta generalizada do diagrama de blocos, com linhas e colunas rotuladas pelos estados de G e das ponderações (x_S (W_S), …), pelas entradas w, u e pelas saídas z, y, com os tamanhos dos blocos.
- **Funções de transferência de S e T**: cada elemento de S = (I + GK)⁻¹ e T = GK(I + GK)⁻¹ (S_ij e T_ij de r_j para e_i e y_i).
- **Funções de transferência das ponderações**: W_S, W_T e W_u, W_I quando o conjunto de plantas está ativado, e a ponderação de conformação W₁ da conformação de malha H∞, com o uso de cada uma.

### 5.6 Avaliação de desempenho

**Avaliação de desempenho** lista os resultados das configurações: se a malha fechada é estável, γ_opt e o γ do controlador (controladores H∞), as normas H∞ ‖S‖∞, ‖T‖∞, ‖W_S S‖∞, ‖W_T T‖∞, ‖W_u KS‖∞ e ‖[W_S S; W_u KS; W_T T]‖∞, as margens de ganho, de fase e vetorial (1/‖S‖∞), a ordem do controlador, o pico de |u| na resposta ao degrau, a maior parte real dos polos de malha fechada e os próprios polos, e a estabilidade das malhas com erros de ganho ou com um parâmetro variado.

### 5.7 Normas e valores singulares

**Normas e valores singulares** desenha os valores singulares em frequência do **Sistema** escolhido: G, L, S, T, KS, ou, com várias malhas, S_I e T_I na entrada. Dá a norma H∞ com sua frequência e a norma H2, a decomposição em valores singulares em **SVD em ω₀ (rad/s)** com as direções principais de entrada e saída e o número de condição σ₁/σ₂, a matriz de ganhos relativos Λ(ω₀) e, com duas entradas, o ganho na **Direção da entrada θ (°)**.

## 6. Analisar a robustez

### 6.1 Estabilidade robusta

**Estabilidade robusta** verifica a malha frente à ponderação W_I do conjunto (4.5): desenha |T| sob 1/|W_I| e |W_I T|, e dá ‖W_I T‖∞ com sua frequência, o veredito do teorema do pequeno ganho (robustamente estável quando ‖W_I T‖∞ < 1), a margem de estabilidade 1/‖W_I T‖∞ e as plantas do conjunto verificadas uma a uma (um tempo morto pela sua aproximação de Padé de ordem 2).

O teste do pequeno ganho é suficiente, não necessário: na captura, a ponderação de primeira ordem que cobre a ressonância do conjunto é grande, então o teste diz não, embora cada planta do conjunto dê uma malha estável. Uma ponderação de ordem mais alta, ou um conjunto descrito com mais precisão, seria menos conservador.

<!-- shot: robust -->
![Estabilidade robusta da conformação de malha H∞ sobre o conjunto](img/robust.pt.png)

### 6.2 Desempenho robusto e limites

**Desempenho robusto e limites** desenha |W_S S|, |W T| e sua soma, sendo W o W_I do conjunto ou, caso contrário, W_T, com os três vereditos: desempenho nominal (‖W_S S‖∞ < 1), estabilidade robusta (‖W T‖∞ < 1) e desempenho robusto (‖|W_S S| + |W T|‖∞ < 1, para uma entrada e uma saída). Desenha ln|S| num eixo de frequência linear com a integral de sensibilidade de Bode (calculada, e pela sua fórmula a partir dos polos instáveis), e dá os zeros e polos instáveis de G com os limitantes inferiores |W_S(z)| e |W(p)| que eles impõem: um zero instável lento limita a largura de banda por cima, um polo instável rápido por baixo. Experimente **Primeira ordem com um zero instável** e **Sistema de primeira ordem instável**.

### 6.3 Várias entradas e saídas

Com uma planta 2 × 2, **Normas e valores singulares** mostra o quanto o ganho depende da direção da entrada (o número de condição e a matriz de ganhos relativos). O **Desacoplador G(0)⁻¹ com PID** inverte a planta em baixas frequências; **Variações da planta (simulação) › Erros de ganho da planta** mostra então como pequenos erros na entrada podem estragá-lo, e **Comparação de projetos** o compara com a sensibilidade mista e a conformação de malha H∞ em todas as combinações dos sinais dos erros, com a interação (o maior |y₂| após um degrau de r₁).

### 6.4 Polinômio intervalar e teorema de Kharitonov

**Polinômio intervalar e teorema de Kharitonov** testa o polinômio intervalar de 4.8: os quatro polinômios de Kharitonov, sua estabilidade e suas raízes, e o veredito (todos os polinômios da família são estáveis quando os quatro o são); e os conjuntos de valores p(jω) — retângulos — em 31 frequências até a maior ω, indicando se algum, numa grade fina, contém a origem (a condição de exclusão do zero).

### 6.5 Incerteza estruturada e μ

Os parâmetros incertos de 4.9, extraídos da planta e fechados pelo controlador, dão a malha M–Δ com Δ = diag(δ₁, δ₂, …).

**Estrutura da incerteza** mostra os blocos de Δ com seus intervalos, o tamanho de M(s) e o maior erro de F_u(P, Δ) em relação ao modelo nos vértices da caixa (a verificação da LFT).

**Plano dos parâmetros** mostra a estabilidade da malha numa grade de dois parâmetros (escolhidos acima do gráfico; os demais nominais), com a caixa dos intervalos, a maior caixa em que toda malha é estável (a margem k_m dos parâmetros reais) e a caixa que o teorema do pequeno ganho com um bloco cheio garante (1/‖M‖∞).

**Valor singular estruturado μ** traça as limitantes superior e inferior de μ(M(jω)) com σ̄(M), e dá o pico de μ, o veredito de estabilidade robusta (μ < 1), a margem k_m = 1/μ com a pior combinação dos parâmetros e a frequência do seu polo no eixo imaginário, e o veredito do teorema do pequeno ganho; abaixo, as respostas ao degrau das plantas nos vértices da caixa, a da pior direção em negrito. μ leva alguns segundos: só é calculado enquanto o painel está visível. As frequências são as de uma grade, refinada em torno dos picos de μ (o μ de parâmetros reais tem picos agudos entre os pontos de uma grade); as frequências adicionadas são os pequenos pontos sobre as curvas. A tabela dá também o maior sobressinal e o maior tempo de acomodação na caixa, procurados também no interior (busca por padrões a partir dos vértices e da pior direção), e indica se cada um está num vértice ou no interior; a resposta do maior sobressinal é tracejada.

Com **Desempenho robusto (W_S S e W_u KS do cartão Controlador)** marcado, o painel calcula também μ de desempenho robusto pelo teorema da malha principal: um bloco cheio de desempenho de [W_S e; W_u u] (as ponderações do cartão Controlador) para a referência é acrescentado a Δ, e μ < 1 significa que toda planta da caixa atende o desempenho.

Os cálculos que levam um segundo ou mais (aqui μ; no capítulo 7 as LMIs, as margens do LQG, o LPV, a iteração D–K, a redução, os projetos de dados amostrados e a comparação dos projetos) são executados em segundo plano, em Web Workers: a página responde enquanto eles rodam e o seu painel mostra o botão **Parar**. Um cálculo parado é retomado com **Calcular de novo**, ou com **Continuar** se é feito passo a passo.

## 7. Projetar controle robusto

### 7.1 Conformação de malha clássica

Com **Conformação de malha (ganho, PI, avanço, notch, filtro)**, o compensador é construído a partir de um ganho, uma ação integral (frequência de canto ω_I), um avanço ou atraso (centro ω_m e razão α), um notch (frequência ω_n e o amortecimento dos seus zeros e polos) e um filtro passa-baixas (frequência de canto ω_f). O diagrama de Bode da malha aberta mostra |L| entre os limitantes |W_S| + 1 e 1/(|W_T| + 1); um notch na ressonância do sistema de duas inércias elimina o pico.

### 7.2 Projeto H∞

**Projeto H∞** mostra como o controlador H∞ da planta generalizada é encontrado: os níveis da bissecção em γ com o motivo pelo qual cada um falha (uma equação de Riccati sem solução estabilizante, ou ρ(X∞Y∞) ≥ γ²), as soluções X∞ e Y∞ com ρ(X∞Y∞) e γ² no γ escolhido, e a ordem e os polos do controlador. Um **γ / γ_opt** abaixo de 1 mostra por que não existe controlador nesse nível.

### 7.3 Sensibilidade mista

**Projeto de sensibilidade mista** mostra as funções ponderadas |W_S S|, |W_u KS| e |W_T T| frente a γ, e |S|, |T| e |KS| frente a γ/|W|, com o pico de cada termo e o maior (o termo que define γ), as larguras de banda de S e T, ‖S‖∞, ‖T‖∞, o maior |u|, a inclinação de |K| em altas frequências, as ordens de G e das ponderações e, com o conjunto de plantas, ‖W_I T‖∞ e as malhas estáveis do conjunto. Aumente ω_B para uma malha mais rápida, diminua ω_T para robustez em altas frequências, aumente w_u para uma entrada menor.

<!-- shot: mix -->
![Projeto de sensibilidade mista](img/mix.pt.png)

### 7.4 Conformação de malha H∞

Com **Conformação de malha H∞ (Glover–McFarlane)**, a malha é primeiro conformada por W₁ (o compensador da conformação de malha), e K∞ então estabiliza G W₁ de forma robusta frente à incerteza dos fatores coprimos. O painel **Conformação de malha H∞** desenha a malha conformada |G W₁| e a malha obtida |G K|, com γ_min, a maior margem de estabilidade ε_max = 1/γ_min, o γ e o ε do controlador, sua ordem e seus polos, e as margens de ganho e de fase. Um ε_max acima de cerca de 0,25 significa que a forma pode ser mantida de forma robusta; um ε_max pequeno pede uma nova forma.

<!-- shot: hls -->
![Conformação de malha H∞ do sistema de duas inércias](img/hls.pt.png)

### 7.5 Dois graus de liberdade

O **Pré-filtro da referência F(s)** = 1/(s/ω_F + 1)ⁿ (4.3) conforma a resposta à referência sem alterar a malha: a robustez é definida por K, o seguimento por F. É desenhado no diagrama de blocos e usado por todo controlador.

### 7.6 Vereditos das especificações de projeto

**Vereditos das especificações de projeto** mede a resposta ao degrau da planta nominal e, com **Também para cada planta do conjunto**, a da pior planta do conjunto: sobressinal, tempo de acomodação e maior |u| frente aos seus limites (4.7), e os vereditos de desempenho nominal, estabilidade robusta e desempenho robusto quando são exigidos.

### 7.7 Comparação de projetos

**Comparação de projetos** guarda até quatro projetos (**Guardar este projeto**: o controlador e o pré-filtro das configurações atuais) e os executa na planta e no conjunto das configurações: as respostas ao degrau de y e u (a planta nominal em traço grosso, as plantas do conjunto em traço fino), e uma tabela com o sobressinal, o tempo de acomodação e o maior |u| nominais e piores, as malhas estáveis do conjunto, ‖S‖∞ e ε. **Limite de |u| (0: nenhum)** simula os projetos com a entrada limitada. **Apagar os projetos guardados** os descarta.

<!-- shot: compare -->
![PI, sensibilidade mista e conformação de malha H∞ no mesmo conjunto](img/compare.pt.png)

### 7.8 Redução de modelos

**Redução de modelos** baixa a ordem do controlador (K, ou K∞ da conformação de malha H∞) por truncamento balanceado: **Ordem do controlador (0: completa)**. Desenha os valores singulares de Hankel (azul: mantidos, vermelho: removidos) e dá o limitante 2 Σ σᵢ dos removidos, o erro real ‖K − K_r‖∞ e o erro que garante a estabilidade da malha. O controlador reduzido é usado por todos os painéis.

### 7.9 Controle digital

**Controle digital** amostra o controlador (o reduzido, quando uma ordem é definida) com o **Período de amostragem Ts (0: nenhum)** e a **Discretização** (**Tustin (transformação bilinear)** ou **Segurador de ordem zero**). Desenha a resposta ao degrau nos instantes de amostragem frente à contínua, e dá o raio espectral da malha amostrada, suas margens de ganho, de fase e vetorial, as plantas do conjunto com malha amostrada estável e as equações de atualização do controlador discreto, x[k+1] = A x[k] + B e[k] e u[k] = C x[k] + D e[k], com os valores de A, B, C, D.

### 7.10 Iteração D–K

**Iteração D–K** projeta um controlador de desempenho robusto com os parâmetros incertos de 4.9 e as ponderações W_S e W_u do cartão Controlador (síntese μ). Cada iteração projeta o controlador H∞ da planta escalonada por D(s) (o passo K; o primeiro com D = I), calcula μ da sua malha e ajusta os escalonamentos d_i(ω) da limitante superior de μ por D_i(s) estáveis de fase mínima da **Ordem dos ajustes de D** (o passo D). Os parâmetros reais são tomados como complexos no passo D, de modo que o projeto é conservador para eles.

**Próxima iteração** executa uma iteração e **Executar a iteração D–K** as restantes até o **Máximo de iterações**; cada iteração leva alguns segundos, e a iteração também para quando o pico de μ cai menos de 1 % ou um controlador não estabiliza a malha. O painel mostra a limitante superior de μ de cada iteração, os escalonamentos do último passo D com seus ajustes, o registro das iterações (γ alcançado, pico de μ com os parâmetros reais reais e tudo complexo, ordem do controlador, método) e as respostas ao degrau do melhor controlador nos vértices da caixa com a resposta nominal do controlador das configurações.

### 7.11 Desigualdades matriciais lineares (LMI)

**Desigualdades matriciais lineares (LMI)** desenha o conjunto viável de uma LMI F(x) ⪰ 0 em duas variáveis x = (x₁, x₂) e resolve o programa semidefinido que minimiza cᵀx sobre ele por um método primal–dual de pontos interiores. A **LMI** é uma de três: **Complemento de Schur [[x₁, 1], [1, x₂]] ⪰ 0**; **Desigualdade de Lyapunov de A (X₂₂ = 1)**, isto é, X ⪰ 0 e −(AᵀX + XA) ⪰ 0 com X = [[x₁, x₂], [x₂, 1]] para uma matriz **A** 2 × 2, que tem pontos interiores exatamente quando A é estável; e **F₀ + x₁F₁ + x₂F₂ ⪰ 0 (digitada)**, com matrizes simétricas **F₀**, **F₁**, **F₂** do mesmo tamanho. Abaixo se definem o **Custo c** e os intervalos de x₁ e x₂.

O plano mostra os pontos de uma grade onde cada bloco é definido positivo, os iterados do método de pontos interiores a partir de x = 0 (o início não precisa ser viável), a solução e a reta cᵀx = custo ótimo; abaixo, a lacuna e o maior resíduo de cada iterado em log₁₀. A tabela dá o estado, a solução, o custo primal cᵀx e o custo dual −Σ tr(F₀Z), a lacuna de dualidade, o número de iterações, o menor autovalor de cada bloco na solução (zero para um bloco na fronteira) e, para a desigualdade de Lyapunov, os autovalores de A.

### 7.12 Análise com LMI

**Análise com LMI** resolve LMI sobre a malha fechada das configurações. Para o **Sistema das normas** escolhido (**sensibilidade complementar T**, **sensibilidade S** ou **KS (de r a u)**) dá a norma H∞ pelo lema real limitado e a norma H2 por sua LMI, cada uma ao lado do valor da bisseção hamiltoniana ou do gramiano. Para os parâmetros incertos do cartão **Parâmetros incertos**, examina a malha fechada nos vértices de sua caixa: estabilidade quadrática (uma só matriz de Lyapunov X para todos os vértices) na caixa das configurações e o maior fator k_Q da caixa que a mantém, ao lado da margem de estabilidade exata k_m dos parâmetros reais. O botão **X dependente dos parâmetros** faz o mesmo com uma matriz de Lyapunov por vértice (um X dependente dos parâmetros, com matrizes auxiliares comuns), uma LMI de cada vez: dá o veredito na caixa e o maior fator k_P. Um gráfico compara k_Q, k_P e k_m com a caixa das configurações (fator 1).

A matriz da malha fechada é multiafim nos parâmetros (nos inversos das inércias, massas e constantes de tempo), de modo que uma LMI que vale nos vértices vale em toda a caixa. Os modos muito rápidos que os controladores H∞ podem ter (mais de 1000 vezes o polo mais rápido da planta) são substituídos por seus ganhos estáticos para as LMI, como indica a tabela; um valor que o solver não atingiu dentro de sua tolerância é marcado como o melhor iterado.

### 7.13 Projeto com LMI

**Projeto com LMI** projeta com LMI uma realimentação de estado u = Kx para a planta das configurações, com a perturbação de entrada w que entra junto com u e a saída z = [y; ρu]. O **Objetivo** é a norma H2 ou a norma H∞ de w a z, com o **Peso de u ρ**; a **Taxa de decaimento α** pede aos polos em malha fechada partes reais menores que −α, e o **Amortecimento ζ** um amortecimento de pelo menos ζ (0 desativa cada um). Com **Todos os vértices da caixa**, o mesmo K deve satisfazer as LMI em todos os vértices da caixa do cartão **Parâmetros incertos** (um K que estabiliza quadraticamente). As LMI são escritas em X ≻ 0 e Y = KX, de modo que K = YX⁻¹; primeiro se acha o menor limite e depois K é tomado bem dentro das LMI a 1,05 vez esse valor.

O gráfico mostra os polos em malha fechada (nominal e nos vértices da caixa) com a fronteira da região, e abaixo a resposta de y a um degrau unitário de w. A tabela dá K, o limite das LMI (γ ou √tr W), a norma com K para a planta nominal e a maior nos vértices, a maior parte real e o menor amortecimento dos polos, o polo mais rápido, e se os polos estão na região. Com a região e o objetivo em um só X, o limite fica acima da norma alcançada: é o preço de uma matriz de Lyapunov comum. Com o objetivo H∞ e um ρ pequeno, o limite fica próximo de ρ: uma perturbação constante deve ser compensada por u. Abaixo, para comparação, a tabela dá γ_opt da realimentação de saída H∞ dos pesos de sensibilidade mista do cartão Controlador pelas equações de Riccati e por LMI, e ‖F_l(P, K)‖∞ e a ordem do controlador LMI feito para 1,1 γ_opt.

### 7.14 Controle H2 e filtro de Kalman

**Controle H2 e filtro de Kalman** acrescenta à planta das configurações um ruído de processo branco w, que entra com u, e um ruído de medição branco v, somado a y, com as intensidades **Ruído de processo W** e **Ruído de medição V**. O filtro de Kalman x̂' = Ax̂ + Bu + L(y + v − Cx̂) tem o ganho L = PCᵀ/V, onde P, a covariância do erro de estimação em regime permanente, resolve a equação de Riccati do filtro AP + PAᵀ − PCᵀCP/V + W BBᵀ = 0. O LQR u = −Kx minimiza E[yᵀy + ρ²uᵀu] com o **Peso de u ρ**, e o controlador H2 (LQG) é u = −Kx̂.

Com **Malha** em **Estimação (u um degrau unitário)**, o primeiro gráfico mostra o y verdadeiro, o y + v medido e a estimativa Cx̂ para um degrau unitário de u; com **Controle LQG (H2)**, mostra y com o controlador H2 e y sem controle sob o mesmo w. O segundo gráfico mostra o **Estado mostrado** e sua estimativa, com a faixa x̂ ± 2σ de P. Os ruídos são mantidos constantes em cada um dos 2000 passos (variâncias W/h e V/h); a **Semente dos ruídos** os muda. A tabela dá L, os desvios padrão √P_ii e o RMS dos erros na segunda metade da simulação, os polos do filtro, K e os polos do regulador, a norma H2 da malha LQG dos ruídos normalizados para [y; ρu] com seu quadrado decomposto em tr(CᵀC P) + tr(X L V Lᵀ), e se os polos em malha fechada são os do regulador e do filtro (a separação). O controlador H2 requer D = 0.

### 7.15 LQG e recuperação da transferência da malha

**LQG e recuperação da transferência da malha** compara, para uma planta de uma entrada e uma saída, a malha do LQR, K(sI − A)⁻¹B, com as malhas K(s)G(s) de controladores LQG, abertas na entrada da planta. O LQR é o do **Peso de u ρ**, como em 7.14; o filtro de cada controlador LQG é projetado com o ruído de medição **Ruído de medição V** e o ruído de processo W + q², que entra com u, para cada valor de **Recuperação q (lista)** (de um a cinco números): q = 0 é o controlador LQG do **Ruído de processo W**, e um q grande recupera a malha do LQR quando a planta é de fase mínima (recuperação da transferência da malha, Doyle e Stein), ao custo de um filtro rápido.

O diagrama de Nyquist mostra as malhas perto de −1 com o círculo |1 + L| = 1, no qual a malha do LQR nunca entra (margens de ganho [1/2, ∞) e margem de fase de pelo menos 60°); abaixo estão seus ganhos. A tabela dá, para o LQR, cada controlador LQG e o controlador das configurações, o intervalo dos ganhos que mantêm a malha estável, a margem de fase, o mínimo de |1 + L| e a margem k_m dos parâmetros incertos (6.5), calculada depois de desenhar a página.

### 7.16 Escalonamento de ganho e LPV

**Escalonamento de ganho e LPV** faz variar um parâmetro de um sistema de exemplo, o **Parâmetro θ** (por padrão a inércia da carga do sistema de duas inércias), em **Faixa ± (%)** em torno de seu valor nas configurações. As plantas nas duas extremidades são os vértices de um politopo que contém todas as plantas intermediárias quando a matriz do sistema é afim em θ ou em 1/θ (a tabela dá a distância); as matrizes de entrada e de saída não podem mudar com θ. O desempenho é a norma H∞ da perturbação w (que entra conforme **Entrada da perturbação w**: com u, ou como derivada de um estado) para z = [y; ρu], com o **Peso de u ρ**. Projetam-se duas realimentações de estado por LMI: o ganho robusto fixo, com uma única matriz de Lyapunov para as duas extremidades, válido por mais rápido que θ varie; e o ganho LPV K(θ) de uma matriz de Lyapunov que depende de θ, para a maior taxa de uma variação senoidal de θ com o **Período da variação T (s)** (Wu; Apkarian e Adams).

O primeiro gráfico mostra as normas H∞ das duas malhas fechadas com θ congelado na faixa, com as cotas das LMIs e a cota com θ congelado (taxa 0). O segundo mostra suas respostas a um degrau unitário de w enquanto θ varia como no terceiro (dois períodos). A tabela dá a taxa, as três cotas, as maiores normas com θ congelado, os ganhos, os picos das respostas e a distância das plantas ao politopo.

### 7.17 Redução do controlador

**Redução do controlador** reduz o controlador de uma malha de uma entrada e uma saída a cada ordem abaixo da sua, pelo **Método** escolhido: **Truncamento balanceado** (a limitante 2 Σ σᵢ de ‖K − K_r‖∞); **Aproximação na norma de Hankel** (a aproximação ótima na norma de Hankel de Glover: ‖K − K_r‖_H = σᵣ₊₁, e ‖K − K_r‖∞ é no máximo Σ σᵢ, metade da limitante do truncamento balanceado); **Fatores coprimos** (truncamento balanceado dos fatores coprimos normalizados de K, que pode ser instável; a malha permanece estável enquanto o erro dos fatores for menor que a margem de estabilidade b(G, K)); e **Ponderado pela malha fechada** (o truncamento balanceado ponderado em frequência de Enns com o peso de entrada S e o peso de saída S G, pois T − T_r ≈ S G (K − K_r) S; não se garantem nem a estabilidade nem uma limitante). Os outros três métodos mantêm como está a parte instável de K (um integrador). **Controlador** escolhe o controlador: **O das configurações**, ou **O melhor da iteração D–K**, o melhor controlador da execução da **Iteração D–K** (execute-a antes em seu painel). **Ordem r** define a ordem mostrada nos gráficos.

O primeiro gráfico mostra os ganhos de K, de K_r e de sua diferença; o segundo, as respostas ao degrau das malhas com K e com K_r; o terceiro, com parâmetros incertos, o pico de μ do desempenho robusto (como na **Iteração D–K**) em função da ordem, com o de K, calculado uma ordem de cada vez depois de a página ser desenhada (sem parâmetros incertos, ‖T − T_r‖∞). A tabela dá para cada ordem o valor truncado, a limitante, ‖K − K_r‖∞ (para os fatores coprimos, o erro dos fatores, em verde abaixo de b(G, K)), ‖S G (K − K_r)‖∞ (em verde abaixo de 1: a malha permanece estável com certeza pelo teorema do pequeno ganho), ‖T − T_r‖∞ e o pico de μ; abaixo vêm a ordem de K, os estados de sua parte instável, μ de K e a norma de Hankel do erro da ordem mostrada.

### 7.18 Controle amostrado

**Controle amostrado** coloca um controlador digital na planta das configurações (uma única malha): sua entrada é mantida durante cada **Período de amostragem h (s)** e sua saída é amostrada no início. O problema é a sensibilidade mista dos pesos do cartão Controlador, com a referência passando pelo passa-baixas (ω_r/(s + ω_r))² de **Largura de banda da referência ω_r**, de modo que a entrada exógena chega ao amostrador apenas através de sistemas estritamente próprios (um sinal que chega diretamente sofre aliasing). Três controladores são comparados: **Projeto contínuo, Tustin** (o controlador das configurações discretizado por Tustin), **Projeto discreto nas amostras** (o projeto H∞ discreto que só vê os sinais nas amostras) e **Projeto amostrado (N = 4)** (o projeto H∞ da planta elevada com **Amostras rápidas N** instantes por período, que vê os sinais entre as amostras). Os projetos, por LMI através da transformação bilinear, levam alguns segundos cada e são calculados depois de pressionar **Executar os projetos** (depois a cada mudança das configurações).

O primeiro gráfico mostra as respostas ao degrau das malhas entre as amostras (as amostras como pontos) com a malha contínua do controlador das configurações. Com **Varrer o período**, o segundo gráfico mostra as normas amostradas dos três controladores para períodos de h/2 a 3h, calculadas uma a uma. A tabela dá para cada controlador a norma nas amostras, a norma amostrada (elevação com 32 instantes), o raio espectral da malha nas amostras e os picos de y entre as amostras e nelas; a última linha dá a norma da malha contínua.

### 7.19 Comparação dos projetos robustos

**Comparação dos projetos robustos** faz os projetos dos dois livros para a malha dos parâmetros incertos das configurações (uma única malha de um sistema de exemplo) e os mede da mesma forma, um a um depois de pressionar **Executar os projetos**: **Sensibilidade mista H∞** e **Conformação de malha H∞** (com os pesos e a conformação das configurações), **LQG** (W, V e ρ de **Controle H2 e filtro de Kalman**; sem ação integral), **Síntese μ (D–K)** (duas iterações, ajustes de ordem 1, como **Iteração D–K**; algumas dezenas de segundos) e o controlador μ reduzido à ordem 4 pelos pesos da malha fechada.

O primeiro gráfico mostra as respostas ao degrau nominais, o segundo as limitantes superiores de μ do desempenho robusto (log₁₀). A tabela dá para cada projeto a ordem, o pico de μ (em verde abaixo de 1), a margem k_m dos parâmetros incertos (a caixa pode crescer k_m vezes; em verde acima de 1), o sobressinal e o tempo de acomodação da resposta nominal e da pior resposta na caixa (procurada também no interior, não só nos vértices), o maior período até o qual a malha do controlador discretizado por Tustin é estável nas amostras, e o tempo do projeto.

## 8. Como escrever as entradas: resumo

| Campo | Como se escreve | Exemplo |
|---|---|---|
| Matrizes A, B, C, D | elementos separados por espaços ou vírgulas, linhas por ; ou uma quebra de linha | `[0 1; -10 -2]` |
| Função de transferência | uma expressão em s; um produto sem * tem prioridade sobre / | `10/(s^2 + 2 s + 10)`, `1/(s + 1)(0.5 s + 1)` |
| Matriz de funções de transferência | elementos separados por vírgulas, linhas por ; | `[1/(s + 1), 0; 0, 2/(s + 3)]` |
| Erros relativos, fatores | uma lista separada por vírgulas ou espaços | `0.2, -0.2`, `0.5, 2` |
| Limitantes de um polinômio intervalar | a partir de a₀ | `1, 3, 2, 1` |

## 9. Exercícios

O menu **Exercícios** lista, sob os temas dos capítulos do livro (numerados), os tipos de exercício de autoavaliação e, por último, as tarefas de projeto. Escolhe-se um exercício por vez; **Nenhum (sem exercício)** o encerra.

### 9.1 Exercícios de autoavaliação

Um exercício de autoavaliação é um problema pequeno resolvido à mão. Escolher um tipo mostra apenas o painel **Exercício de autoavaliação** (os demais painéis são fechados); isso não altera as configurações. Cada **Número** (1 a 9999) dá um problema próprio, sempre o mesmo; **Novo problema** sorteia um número. Digite cada resposta (um número; uma lista separada por vírgulas quando o rótulo pedir) e pressione **Verificar**: cada entrada é marcada como certa ou errada, com tolerância de cerca de 1 %. **Mostrar a resposta** dá os valores verdadeiros, e **Mostrar os passos** mostra a solução passo a passo (**Próximo passo**). **Experimentar no simulador** coloca o problema nas configurações (a planta, o controlador, o conjunto de plantas, a ponderação ou o período de amostragem do problema; as demais configurações nos padrões) e mostra apenas os painéis onde se pode ler a resposta, com o exercício.

| Tema | Tipos |
|---|---|
| Sensibilidade, normas e incerteza | **Sensibilidade de uma malha de primeira ordem**, **Frequência de cruzamento de ganho e margem de fase**, **Normas H∞ e H2 de um sistema de primeira ordem**, **Pico de ressonância de um sistema de segunda ordem**, **Valores singulares de uma matriz**, **Erro relativo de um tempo morto**, **Ganho nominal de um ganho incerto** |
| Estabilidade e desempenho robustos | **Teorema do pequeno ganho**, **Teorema de Kharitonov**, **Integral de sensibilidade de Bode**, **Limite devido a um zero instável**, **Matriz de ganhos relativos** |
| Projeto e implementação | **Ponderação da sensibilidade**, **Valor singular de Hankel de um controlador de primeira ordem**, **Discretização pelo método de Tustin** |
| μ e LMIs | **Margem de estabilidade de um ganho incerto**, **Uma LMI de duas variáveis** |
| Controle H2, LQG e amostrado | **Filtro de Kalman de uma planta de primeira ordem**, **LQR de uma planta de primeira ordem**, **Discretização por segurador de ordem zero**, **Limite de ganho de uma malha amostrada** |

<!-- shot: quiz -->
![Um exercício de autoavaliação sobre o teorema do pequeno ganho, com seus primeiros passos](img/quiz.pt.png)

### 9.2 Tarefas de projeto

**Exercícios** lista os tipos de tarefa de projeto sob **Tarefas de projeto**: **Controle robusto de um sistema de primeira ordem com tempo morto** (seu ganho numa faixa e um tempo morto), **Estabilização robusta de um sistema de primeira ordem instável** (seu ganho numa faixa, um atraso do atuador), **Controle robusto de posição de um sistema massa-mola-amortecedor** (sua massa e seu amortecimento em faixas) e **Controle robusto de velocidade de um sistema de duas inércias** (a inércia da carga numa faixa). Escolher um mostra o painel **Tarefa de projeto** no topo, com apenas os painéis de que a tarefa precisa (**Resposta temporal da saída**, **Resposta temporal da entrada**, **Vereditos das especificações de projeto** e **Estabilidade robusta**; os demais são fechados); escolha um **Número** (cada número dá outros valores) e pressione **Iniciar a tarefa**. A planta, o conjunto de plantas, as especificações e o tempo final da tarefa são definidos, e o controlador passa a ser zero. Projete qualquer controlador; cada alteração é avaliada na pior planta do conjunto (sobressinal, tempo de acomodação, maior |u| e as malhas estáveis do conjunto), e o painel diz se a planta, o conjunto, as especificações e o tempo final ainda são os da tarefa. **Projeto de referência** mostra um projeto que cumpre a tarefa (um controlador PI; um controlador PID para o sistema massa-mola-amortecedor). Numa turma, cada estudante pode receber um número e mostrar o link do seu projeto (**Arquivo › Copiar link**). **Controle digital robusto de um sistema de duas inércias** (a inércia de carga e a rigidez em faixas) pede ainda um controlador de ordem no máximo dada (reduza-o em **Redução de modelos**) cuja malha, discretizada por Tustin com o período da tarefa, seja estável para todas as plantas do conjunto; abre também **Redução de modelos** e **Controle digital**.

<!-- shot: task -->
![Uma tarefa de projeto cumprida pelo projeto de referência](img/task.pt.png)

## 10. Salvar, compartilhar e exportar

- **Arquivo › Copiar link**: um link com o idioma e as configurações no endereço, na forma `#lang=…&s=…`; ao abri-lo, começa-se com as mesmas configurações. Os links da edição web do livro têm a mesma forma.
- **Arquivo › Salvar em arquivo**, **Arquivo › Abrir arquivo**: as configurações num arquivo JSON. As configurações também ficam guardadas no navegador.
- **Arquivo › Restaurar padrões**: todas as configurações voltam ao primeiro valor.
- **Arquivo › Exportar resultados**:
  - **Resposta temporal (CSV)**: o tempo t, a referência r, cada saída y e cada entrada u.
  - **Respostas em frequência (CSV)**: a frequência angular ω e os ganhos (dB) de G, K, L, S e T (o maior valor singular com várias malhas), e a fase de L para uma única malha.
  - **Diagrama de blocos (PNG)**, **Diagrama de blocos (SVG)**: o diagrama de blocos das configurações como imagem.
  - **Planta, controlador e planta generalizada (MATLAB/Octave)**, **Planta, controlador e planta generalizada (Python)**: suas matrizes como script.
- No artefato, o visualizador pergunta antes de salvar um arquivo.

## 11. O livro-texto

Cada capítulo de *Hands-On Robust Control* tem quadros “Experimentar no GammaDelta”; na edição web, eles têm links que abrem o GammaDelta com suas configurações.

| Livro | Recursos do GammaDelta |
|---|---|
| Capítulo 1 | o sistema de duas inércias, variar um parâmetro |
| Capítulo 2 | S e T, as margens, o diagrama de Nyquist |
| Capítulo 3 | normas e valores singulares |
| Capítulo 4 | o conjunto de plantas e a ponderação W_I |
| Capítulo 5 | estabilidade robusta, teorema de Kharitonov |
| Capítulo 6 | desempenho robusto, os limites do desempenho |
| Capítulo 7 | várias entradas e saídas, erros de ganho |
| Capítulo 8 | especificações de projeto, tarefas de projeto |
| Capítulo 9 | conformação de malha clássica |
| Capítulo 10 | projeto H∞, a planta generalizada |
| Capítulo 11 | sensibilidade mista |
| Capítulo 12 | conformação de malha H∞, dois graus de liberdade, comparação de projetos |
| Capítulo 13 | controle robusto de várias malhas |
| Capítulo 14 | redução de modelos, controle digital |
