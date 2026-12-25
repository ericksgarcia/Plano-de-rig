# Plano de rigging

Calcula e monta planos de movimentação de carga com um ou dois guindastes. Abra `index.html` no navegador: não precisa instalar nada.

1. Clique em **Novo plano** e preencha peça, local, guindaste, lingas e patolamento.
2. Resolva o que aparecer como pendente, atenção ou não atende.
3. Clique em **Baixar PDF** e leve ao responsável técnico para revisão e assinatura.

Em **Cadastro e planos** há uma biblioteca com 28 modelos de guindaste. Escolha o modelo e o contrapeso, adicione ao cadastro e confira com o manual da máquina.
Se o seu não estiver lá, cole a tabela do manual, na configuração exata: uma linha por raio, com raio e capacidade.
Se a tabela tiver várias lanças, comece com uma linha como `lança 11,5 17,3 21,9`. Use `-` onde não houver capacidade.
Ela também não verifica olhais nem resistência da peça. As hipóteses saem impressas na memória de cálculo.

## Cadastro

Guindastes, amarrações, dormentes, peças, clientes, responsáveis e empresa são preenchidos uma vez e escolhidos numa lista nos próximos planos.
Itens marcados com **Usar sempre** já entram em todo plano novo. Mudar o cadastro não muda planos já feitos.
Lança, raio, passadas, solo, vento e rede elétrica nunca são reaproveitados: precisam ser informados em cada içamento.

Aberto como arquivo, o cadastro fica no navegador. Use **Baixar cópia do cadastro** e **Abrir arquivo** para levar a outro aparelho.

As fontes da biblioteca, o que falta e os outros manuais estão em `MANUAIS.md`.

- `biblioteca.js`: tabelas de carga de fabricantes
- `cadastro.js`: itens reutilizáveis
- `calc.js`: contas e verificações
- `desenhos.js`: vistas 3D, corte e topo
- `folhas.js`: folhas do PDF
- `app.js`: formulário
- `testes/`: rode com `node --test testes/*.test.js`
- `lib/`: jsPDF 2.5.2 e svg2pdf.js 2.2.4 (licença MIT)
