import { createServer } from "node:http";

/** Serves an object of path -> html (or { status, headers, body }) on a free local port. */
export async function serve(t, routes) {
  const server = createServer((req, res) => {
    const r = routes[req.url.split("?")[0]];
    if (!r) { res.writeHead(404).end(); return; }
    const { status = 200, headers = {}, body = "" } = typeof r === "string" ? { body: r } : r;
    res.writeHead(status, { "content-type": "text/html; charset=utf-8", ...headers }).end(body);
  });
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  t.after(() => { server.closeAllConnections(); server.close(); });
  return `http://127.0.0.1:${server.address().port}/`;
}

// An invented shop that has everything in place.
const FOOTER = `<footer>
  <p>Loiça da Serra Exemplo, Lda. NIPC 500 000 000. Rua Inventada 1, 1000-001 Lisboa</p>
  <p>Matriculada na Conservatória do Registo Comercial de Lisboa. <a href="mailto:ola@example.pt">ola@example.pt</a></p>
  <p>Tel. <a href="tel:+351210000000">210 000 000</a> (Chamada para a rede fixa nacional)</p>
  <a href="/privacidade">Política de privacidade</a> <a href="/termos">Termos</a> <a href="/acessibilidade">Acessibilidade</a>
  <a href="https://www.livroreclamacoes.pt/Inicio/"><img src="livro.png" alt="Livro de Reclamações"></a>
</footer>`;
const LONG = "<p>" + "Texto de exemplo sobre o tratamento de dados. ".repeat(25) + "</p>";

export const shop = (over = {}) => ({
  "/": `<html><body><h1>Loiça feita à mão</h1><button>Adicionar ao carrinho</button>${FOOTER}</body></html>`,
  "/privacidade": `<h1>Política de privacidade</h1><p>A finalidade é tratar encomendas. O prazo de conservação é de 10 anos. Tem direito de acesso e pode reclamar junto da CNPD.</p>${LONG}${FOOTER}`,
  "/termos": `<h1>Termos</h1><p>Tem direito de livre resolução no prazo de 14 dias.</p><p>Em caso de litígio pode recorrer ao centro de arbitragem CNIACC, <a href="https://www.cniacc.pt">cniacc.pt</a>.</p>${FOOTER}`,
  "/acessibilidade": `<h1>Acessibilidade</h1>${FOOTER}`,
  ...over,
});
export { FOOTER, LONG };
