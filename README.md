# Plano de rigging

Calcula e monta planos de movimentação de carga com um ou dois guindastes. Abra `index.html` no navegador: não precisa instalar nada.

1. Clique em **Novo plano** e preencha peça, local, guindaste, lingas e patolamento.
2. Resolva o que aparecer como pendente, atenção ou não atende.
3. Clique em **Baixar PDF** e leve ao responsável técnico para revisão e assinatura.

Em **Cadastro e planos** há uma biblioteca com 28 modelos de guindaste. Escolha o modelo e o contrapeso, adicione ao cadastro e confira com o manual da máquina.
Se o seu não estiver lá, cole a tabela do manual, na configuração exata: uma linha por raio, com raio e capacidade.
Se a tabela tiver várias lanças, comece com uma linha como `lança 11,5 17,3 21,9`. Use `-` onde não houver capacidade.
Ela também não verifica olhais nem resistência da peça. As hipóteses saem impressas na memória de cálculo.

## Escolher guindaste e corrente

- **Achar guindaste que serve**: com peça e raio informados, lista do menor para o maior os guindastes do cadastro e da biblioteca que atendem ao limite, à altura e à folga da lança. É conta de partida, em `sugestao.js`: reserva 1,5% da capacidade nominal para moitão e cabo.
- **Corrente grau 8 pronta**: preenche bitola, peso e capacidade. A capacidade vem da definição do grau (800 MPa, fator 4; 1,4 para duas pernas e 2,1 para três ou quatro, a 45°). Vale a plaqueta.
- **Corrigir** nas verificações aplica o valor que resolve: passadas, dormentes ou subida.

- **Calcular o peso pela forma**: chapa, cilindro, tubo ou perfil, por material. Entra como peso estimado, com margem de 10% ou mais.

## Caminhão munck

Em **Tipo de equipamento**, escolha munck. A tabela tem duas colunas: alcance e capacidade. A altura máxima do gancho e a folga entre braço e peça são lidas por você no diagrama do fabricante; sem elas o plano fica pendente. A dobra dos braços no desenho é ilustrativa.

## Obra de construção civil

Com **É obra, reforma, demolição ou manutenção de edifício ou via?** em Sim, o plano cobra o conteúdo do item 18.10.1.17 da NR-18 (`nr18.js`) e imprime uma folha com o que foi informado e o que falta. É ajuda para conferir, não garante conformidade.

## Vento e solo

O vento pode ser digitado em km/h ou m/s. Se veio da previsão do tempo, que vale a 10 m do piso, a ferramenta corrige para a altura da ponta da lança. Sem laudo do solo, dá para escolher o tipo; o plano fica em atenção até haver ensaio.

## Enviar

- **Enviar PDF**: no celular, manda direto para WhatsApp ou e-mail.
- **Copiar link do plano**: só com o app publicado em um site. O plano vai dentro do próprio link, sem fotos nem logotipo. Quem tiver o link vê os dados.
- Publicado em um site, abre sem internet depois da primeira visita e pode ser instalado no celular.

## Apresentar

**Apresentar** abre o plano em tela cheia: a câmera passa por içamento, guindastes, amarração, patolamento, área isolada, posição final e resultado, com os números do plano. Avança sozinho; as setas do teclado também servem. O botão aparece quando o plano tem dados para o desenho 3D.

## Vista 3D e arquivo CAD

Em **3D**, arraste para girar e use a roda ou dois dedos para aproximar. A vista mostra guindaste, lança, patolas, dormentes, lingas, peça, obstáculos e a foto do local, em escala.

- 27 dos 28 modelos da biblioteca usam as medidas do manual do fabricante (`modelos.js`): eixos, base de patolas, pino da lança, altura, largura e raio do contrapeso. O SANY STC800T5 e qualquer outra máquina saem com medidas genéricas. Muncks também.
- Onde o manual não cota uma medida, ela foi tirada da proporção do desenho. A lista está em `modelos.js` e a folha 3D do PDF avisa.
- Os desenhos partem de modelos 3D prontos, com licença livre (CC BY 4.0) e crédito aos autores em `cad/CREDITOS.md`. São quatro máquinas: Liebherr LTM 1060 (2 a 5 eixos), um multieixo pesado (7 e 8 eixos), Grove RT (terreno acidentado) e um munck. Cada guindaste usa a mais parecida, ajustada às suas medidas: **não é o desenho do fabricante**.
- **Baixar CAD 3D (DXF)**: arquivo em metros, com camadas separadas, para AutoCAD e similares.
- Nas máquinas com medidas, o mapa usa a posição real das patolas, que não é centrada no giro, e o caminhão inteiro, com cabine.
- O pé da lança fica atrás do centro de giro. Nos modelos com medidas vale a posição do manual; nos outros, a conta supõe 2,5 m do piso e 2,9 m atrás.

## Ajuda para não errar

- **Próximo dado**, na faixa amarela, leva ao próximo campo que falta.
- Cada número é conferido ao digitar (`faixas.js`). Valor impossível não entra na conta; valor fora do comum, como 18 kg para uma máquina de 18 t, vira ponto de atenção até alguém confirmar em **O valor está certo**.
- Os números também são comparados entre si: linga mais forte que o guindaste, patola com menos que a média do peso, ganchos fora da peça.
- Uma confirmação vale só para o valor e o aviso conferidos: se o dado muda, o aviso volta. O PDF lista os valores fora do comum que alguém confirmou.
- Mudar raio, lança, contrapeso ou base apaga a capacidade, o ângulo e o cabo digitados para a configuração anterior.
- **Revisão antes do PDF** lista o que reprova, o que falta e o que sai em branco.

## Folhas do PDF

O PDF sai como prancha de desenho técnico: moldura com grade, logotipo, carimbo e tabelas numeradas. Primeiro vem uma folha por guindaste, as vistas de topo, corte e isométrica em traço, a posição final, o detalhe de patolamento e amarração e as considerações. Depois vêm os anexos: vista 3D, mapa do local, diagrama de alcance, curva de carga, memória de cálculo, verificações, sequência da operação, análise de risco, lista de verificação, plano de carga NR-18, conferência em campo, condições gerais e foto da página do manual. A situação do plano aparece no alto de todas as folhas.

Os desenhos em traço saem do modelo 3D. Em aparelho sem WebGL, entram os desenhos simples. Sequência, riscos e conferência são gerados em `campo.js` com os números do plano; a equipe completa no local.

**Pedir os dados que faltam** monta a mensagem para o cliente ou para o dono do guindaste.

Com dois guindastes, a ferramenta também verifica o uso com a peça inclinada 5°, supondo o centro de gravidade à meia altura, e a distância entre as duas lanças e entre os contrapesos em todo o trajeto. Se a peça for virada no ar, cada guindaste é calculado com o peso todo.

## Mapa

Em **Mover guindastes**, arraste guindastes e peça com o mouse, o dedo ou as setas do teclado (Shift anda 1 m). O raio sai da distância, e capacidade, folgas e verificações mudam na hora.

- **Marcar posição final**: o plano usa o maior e o menor raio do trajeto. **Adicionar ponto** cria um ponto que se arrasta para desviar o caminho. Entre dois pontos, um guindaste gira pelo lado mais curto; com dois, a carga anda em linha reta.
- **Percorrer o trajeto** mostra raio e utilização em cada ponto.
- A lista de lanças mostra a utilização de cada uma na posição atual.
- **O que há em volta**: prédios, rede elétrica e valas entram no mapa com medidas. A ferramenta acusa a menor distância até lança, contrapeso, patolas e peça.
- Ângulo, cabo e capacidade digitados à mão ficam guardados por lança e raio: somem ao afastar e voltam ao retornar.
- A carga por patola é corrigida para o raio novo, na pior direção. Depois de conferir, use **Conferi no manual**.
- **Foto do local**: ponha imagem de drone, satélite ou planta, vista de cima, atrás do mapa. Use **Medir no mapa** em algo de tamanho conhecido para acertar a escala.
- **Inclinação do terreno**: calcula quanto calçar as patolas.

O mapa só conhece o que foi marcado nele. A visita ao local continua necessária.

## Cadastro

Guindastes, amarrações, dormentes, peças, clientes, responsáveis e empresa são preenchidos uma vez e escolhidos numa lista nos próximos planos.
Itens marcados com **Usar sempre** já entram em todo plano novo. Mudar o cadastro não muda planos já feitos.
Lança, raio, passadas, solo, vento e rede elétrica nunca são reaproveitados: precisam ser informados em cada içamento.

Aberto como arquivo, o cadastro fica no navegador. Use **Baixar cópia do cadastro** e **Abrir arquivo** para levar a outro aparelho.

As fontes da biblioteca, o que falta e os outros manuais estão em `MANUAIS.md`.

- `biblioteca.js`: tabelas de carga de fabricantes
- `cadastro.js`: itens reutilizáveis
- `calc.js`: contas e verificações
- `nr18.js`: conteúdo exigido pela NR-18 e lista de verificação
- `mapa.js`: posições, raios e folgas tirados do mapa
- `modelos.js`: medidas dos guindastes, com a página do manual
- `modelo3d.js`: sólidos 3D e arquivo DXF
- `cad/`: peças dos modelos 3D e créditos
- `encaixe.js`: carrega as peças e ajusta às medidas de cada guindaste
- `apresentar.js`: apresentação em tela cheia
- `visor3d.js`: tela 3D e imagens do PDF
- `desenhos.js`: vistas 3D, corte, topo e diagrama de alcance
- `sw.js`, `manifest.webmanifest`: uso sem internet e instalação
- `faixas.js`: valores possíveis e comuns de cada campo
- `folhas.js`: folhas do PDF
- `app.js`: formulário
- `testes/`: rode com `node --test testes/*.test.js`. Ao publicar, mude `NOME` em `sw.js` e `VERSAO` em `calc.js`; o teste de versão avisa se faltar
- `testes/segunda-conta.py`: refaz as contas em Python e compara. Rode com `python3 testes/segunda-conta.py`
- `lib/`: jsPDF 2.5.2, svg2pdf.js 2.2.4 e three.js 0.160.1 (licença MIT)
