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

## Folhas do PDF

Resumo, dados de cada guindaste, corte, posição final, topo, patolamento e amarração, curva de carga, memória de cálculo, verificações, sequência da operação, análise de risco, conferência em campo e condições gerais. Sequência, riscos e conferência são gerados em `campo.js` com os números do plano; a equipe completa no local.

**Pedir os dados que faltam** monta a mensagem para o cliente ou para o dono do guindaste.

Com dois guindastes, a ferramenta também verifica o uso com a peça inclinada 5°, supondo o centro de gravidade à meia altura.

## Mapa

Em **Mover guindastes**, arraste guindastes e peça com o mouse, o dedo ou as setas do teclado (Shift anda 1 m). O raio sai da distância, e capacidade, folgas e verificações mudam na hora.

- **Marcar posição final**: o plano usa o maior e o menor raio do trajeto. **Adicionar ponto** cria um ponto que se arrasta para desviar o caminho. Entre dois pontos, um guindaste gira pelo lado mais curto; com dois, a carga anda em linha reta.
- **Percorrer o trajeto** mostra raio e utilização em cada ponto.
- A lista de lanças mostra a utilização de cada uma na posição atual.
- **O que há em volta**: prédios, rede elétrica e valas entram no mapa com medidas. A ferramenta acusa a menor distância até lança, contrapeso, patolas e peça.
- Ângulo, cabo e capacidade digitados à mão ficam guardados por lança e raio: somem ao afastar e voltam ao retornar.
- A carga por patola é corrigida para o raio novo, na pior direção. Depois de conferir, use **Conferi no manual**.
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
- `mapa.js`: posições, raios e folgas tirados do mapa
- `desenhos.js`: vistas 3D, corte e topo
- `folhas.js`: folhas do PDF
- `app.js`: formulário
- `testes/`: rode com `node --test testes/*.test.js`
- `lib/`: jsPDF 2.5.2 e svg2pdf.js 2.2.4 (licença MIT)
