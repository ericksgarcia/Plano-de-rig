# Plano de rigging

Calcula e monta planos de movimentação de carga com um ou dois guindastes. Abra `index.html` no navegador: não precisa instalar nada.

1. Clique em **Novo plano** e preencha peça, local, guindaste, lingas e patolamento.
2. Resolva o que aparecer como pendente, atenção ou não atende.
3. Clique em **Baixar PDF** e leve ao responsável técnico para revisão e assinatura.

A ferramenta não contém tabelas de carga. A capacidade precisa vir do manual do guindaste, na configuração exata.
Ela também não verifica olhais, resistência da peça nem força do vento sobre a peça. As hipóteses saem impressas na memória de cálculo.

- `calc.js`: contas e verificações
- `folhas.js`: desenhos e folhas do PDF
- `app.js`: formulário
- `testes/`: rode com `node --test testes/*.test.js`
- `lib/`: jsPDF 2.5.2 e svg2pdf.js 2.2.4 (licença MIT)
