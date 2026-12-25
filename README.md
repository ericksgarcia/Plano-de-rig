# Plano de rigging

Calcula e monta planos de movimentação de carga com um ou dois guindastes. Abra `index.html` no navegador: não precisa instalar nada.

1. Clique em **Novo plano** e preencha peça, local, guindaste, lingas e patolamento.
2. Resolva o que aparecer como pendente, atenção ou não atende.
3. Clique em **Baixar PDF** e leve ao responsável técnico para revisão e assinatura.

A ferramenta não contém tabelas de carga. Cole a do manual do guindaste, na configuração exata: uma linha por raio, com raio e capacidade.
Se a tabela tiver várias lanças, comece com uma linha como `lança 11,5 17,3 21,9`. Use `-` onde não houver capacidade.
Ela também não verifica olhais nem resistência da peça. As hipóteses saem impressas na memória de cálculo.

## Cadastro

Guindastes, amarrações, dormentes, peças, clientes, responsáveis e empresa são preenchidos uma vez e escolhidos numa lista nos próximos planos.
Itens marcados com **Usar sempre** já entram em todo plano novo. Mudar o cadastro não muda planos já feitos.
Lança, raio, passadas, solo, vento e rede elétrica nunca são reaproveitados: precisam ser informados em cada içamento.

Aberto como arquivo, o cadastro fica no navegador. Use **Baixar cópia do cadastro** e **Abrir arquivo** para levar a outro aparelho.

`cadastros/guindastes-sany.json` traz o STC800T5 e o STC600S prontos: abra com **Abrir arquivo** e confira com o manual da máquina. As fontes e os outros manuais estão em `MANUAIS.md`.

- `cadastro.js`: itens reutilizáveis
- `calc.js`: contas e verificações
- `desenhos.js`: vistas 3D, corte e topo
- `folhas.js`: folhas do PDF
- `app.js`: formulário
- `testes/`: rode com `node --test testes/*.test.js`
- `lib/`: jsPDF 2.5.2 e svg2pdf.js 2.2.4 (licença MIT)
