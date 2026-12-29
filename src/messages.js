const list = (items, and) => items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} ${and} ${items.at(-1)}`;
const pt = (a) => list(a, "e");
const en = (a) => list(a, "and");
const PT = { nif: "NIF", email: "email", address: "morada com código postal", purpose: "as finalidades", retention: "o prazo de conservação", rights: "os direitos do titular", authority: "a CNPD" };
const EN = { nif: "tax number (NIF)", email: "email address", address: "street address with postcode", purpose: "the purposes", retention: "how long data is kept", rights: "people's rights", authority: "the regulator (CNPD)" };

export const MESSAGES = {
  pt: {
    status: { pass: "Encontrado", fail: "Em falta", review: "A rever", skip: "Não se aplica" },
    ui: {
      read: (n) => `${n} ${n === 1 ? "página lida" : "páginas lidas"}`,
      shop: "loja online detetada",
      failed: "Páginas que não abriram",
      empty: "Este site é construído em grande parte no browser, por isso só consegui ler uma parte. Confirme à mão o que está a rever.",
      disclaimer: "Verificação automática e parcial. Não é aconselhamento jurídico nem prova de que o site cumpre a lei.",
      reviewed: (d) => `Regras revistas a ${d}.`,
      stale: (d) => `As regras foram revistas pela última vez a ${d} e a lei pode ter mudado. Atualize o conforme e confirme na fonte antes de usar este resultado.`,
      report: "Relatório de verificação", law: "Base legal", result: "Resultado", topic: "Tema",
    },
    skipConsumers: "O site foi indicado como não vendendo a consumidores.",
    skipShop: "Não foi detetada uma loja online.",
    checks: {
      identity: { title: "Identificação da empresa", unseen: () => "Não encontrei no HTML que o site envia, mas parte da página é construída no browser. Confirme à mão.", pass: () => "NIF, email e morada encontrados.", badNif: (d) => `O NIF ${d.nif} não é válido: o dígito de controlo não bate certo.`, missing: (d) => `Não encontrei: ${pt(d.missing.map((m) => PT[m]))}.`, registry: () => "NIF, email e morada encontrados. Se for uma sociedade, indique também a conservatória e o número de matrícula." },
      "complaints-book": { title: "Livro de Reclamações", unseen: () => "Não encontrei no HTML que o site envia, mas parte da página é construída no browser. Confirme à mão.", pass: () => "A página inicial tem ligação para livroreclamacoes.pt.", notHome: (d) => `A ligação só aparece em ${d.page}. Tem de estar em local visível e destacado: ponha-a no rodapé de todas as páginas.`, noLink: () => "O livro é mencionado, mas sem ligação para https://www.livroreclamacoes.pt.", fail: () => "Falta a ligação para https://www.livroreclamacoes.pt, em local visível e destacado." },
      "dispute-resolution": { title: "Resolução alternativa de litígios", pass: () => "Há uma entidade de RAL identificada, com o respetivo site.", incomplete: () => "Há uma referência a RAL, mas falta o nome da entidade ou a ligação para o site dela.", none: () => "Sem referência a RAL. Se a empresa aderiu a um centro de arbitragem, ou está sujeita a arbitragem necessária, tem de o identificar e indicar o site." },
      "eu-odr-link": { title: "Plataforma europeia ODR", pass: () => "Não há ligações para a plataforma encerrada.", review: (d) => `${d.page} ainda remete para a plataforma ODR, encerrada a 20 de julho de 2025. Retire a referência.` },
      "phone-cost": { title: "Custo das chamadas", unseen: (d) => `${d.number} aparece em ${d.page}, mas não encontrei o custo da chamada na parte que consegui ler. Confirme à mão.`, pass: () => "Os números de telefone indicam o custo da chamada.", fail: (d) => `${d.number} aparece em ${d.page} sem o custo. Junte «Chamada para a rede fixa nacional», «Chamada para rede móvel nacional», «Chamada gratuita» ou o preço.`, mismatch: (d) => `${d.number}, em ${d.page}, não tem a menção que corresponde ao tipo de número.`, skip: () => "Não encontrei números de telefone portugueses." },
      "privacy-policy": { title: "Política de privacidade", unseen: () => "Não encontrei no HTML que o site envia, mas parte da página é construída no browser. Confirme à mão.", pass: (d) => `Encontrada em ${d.page}, com os pontos principais.`, incomplete: (d) => `Em ${d.page} não encontrei ${pt(d.missing.map((m) => PT[m]))}.`, broken: (d) => `A ligação ${d.page} não abre (${d.error}).`, unread: () => "Há uma ligação, mas não consegui ler a política. Confirme que abre e que está completa.", none: () => "Não encontrei política de privacidade. Se o site recolhe dados pessoais, é obrigatória.", fail: () => "O site recolhe dados e não encontrei política de privacidade." },
      trackers: { title: "Cookies e rastreadores", pass: () => "Nenhum rastreador conhecido no código da página.", cookies: (d) => `O servidor grava cookies de rastreio antes de qualquer escolha: ${pt(d.cookies)}.`, fail: (d) => `${pt(d.services)} no código, sem sinal de pedido de consentimento.`, tagManager: (d) => `${pt(d.services)} no código. O pedido de consentimento pode vir do Tag Manager: confirme no browser que nada é gravado antes de aceitar.`, managed: (d) => `${pt(d.services)} no código, com ${pt(d.consent)}. Confirme no browser que nada é gravado antes de aceitar.`, embeds: (d) => `${pt(d.services)} incorporado na página. Pode gravar cookies antes de haver consentimento.` },
      "ticked-boxes": { title: "Caixas pré-marcadas", pass: () => "As caixas de consentimento começam vazias.", fail: (d) => `Em ${d.page} há uma caixa já marcada: «${d.label}». O consentimento tem de ser um ato da pessoa.`, skip: () => "Não encontrei caixas de consentimento." },
      withdrawal: { title: "Livre resolução em 14 dias", unseen: () => "Não encontrei no HTML que o site envia, mas parte da página é construída no browser. Confirme à mão.", pass: (d) => `O direito está explicado em ${d.page}.`, noPeriod: (d) => `${d.page} fala do direito, mas não encontrei o prazo.`, fail: () => "A loja não informa sobre o direito de livre resolução.", none: () => "Parece uma loja, mas não encontrei o direito de livre resolução. Há exceções, como bens personalizados ou perecíveis." },
      accessibility: { title: "Acessibilidade da loja", pass: () => "Há informação sobre acessibilidade.", review: () => "O comércio eletrónico está abrangido desde 28 de junho de 2025, com exceção das microempresas. Confirme se se aplica." },
    },
  },
  en: {
    status: { pass: "Found", fail: "Missing", review: "Review", skip: "Not applicable" },
    ui: {
      read: (n) => `${n} ${n === 1 ? "page" : "pages"} read`,
      shop: "online shop detected",
      failed: "Pages that did not open",
      empty: "Much of this site is built in the browser, so only part of it could be read. Check the items marked for review by hand.",
      disclaimer: "Automated and partial check. It is not legal advice or proof that the site complies with the law.",
      reviewed: (d) => `Rules reviewed on ${d}.`,
      stale: (d) => `The rules were last reviewed on ${d} and the law may have changed. Update conforme and check the source before relying on this result.`,
      report: "Website check", law: "Legal basis", result: "Result", topic: "Topic",
    },
    skipConsumers: "The site was declared as not selling to consumers.",
    skipShop: "No online shop was detected.",
    checks: {
      identity: { title: "Company details", unseen: () => "Not found in the HTML the site sends, but part of the page is built in the browser. Check by hand.", pass: () => "Tax number, email and address found.", badNif: (d) => `NIF ${d.nif} is not valid: the check digit is wrong.`, missing: (d) => `Not found: ${en(d.missing.map((m) => EN[m]))}.`, registry: () => "Tax number, email and address found. Companies must also show their commercial registry and registration number." },
      "complaints-book": { title: "Complaints book", unseen: () => "Not found in the HTML the site sends, but part of the page is built in the browser. Check by hand.", pass: () => "The home page links to livroreclamacoes.pt.", notHome: (d) => `The link only appears on ${d.page}. It must be visible and prominent: put it in the footer of every page.`, noLink: () => "The book is mentioned without a link to https://www.livroreclamacoes.pt.", fail: () => "There is no visible link to https://www.livroreclamacoes.pt." },
      "dispute-resolution": { title: "Alternative dispute resolution", pass: () => "A dispute resolution body is named, with its website.", incomplete: () => "Dispute resolution is mentioned, but the body's name or website is missing.", none: () => "No dispute resolution body found. A business that joined an arbitration centre, or is subject to mandatory arbitration, must name it and give its website." },
      "eu-odr-link": { title: "EU ODR platform", pass: () => "No links to the closed platform.", review: (d) => `${d.page} still points to the ODR platform, which closed on 20 July 2025. Remove it.` },
      "phone-cost": { title: "Cost of calls", unseen: (d) => `${d.number} appears on ${d.page}, but the cost of the call was not in the part that could be read. Check by hand.`, pass: () => "Phone numbers state the cost of the call.", fail: (d) => `${d.number} appears on ${d.page} without the cost. Add "Chamada para a rede fixa nacional", "Chamada para rede móvel nacional", "Chamada gratuita" or the price.`, mismatch: (d) => `${d.number}, on ${d.page}, lacks the wording for its type of number.`, skip: () => "No Portuguese phone numbers found." },
      "privacy-policy": { title: "Privacy policy", unseen: () => "Not found in the HTML the site sends, but part of the page is built in the browser. Check by hand.", pass: (d) => `Found at ${d.page}, with the main points.`, incomplete: (d) => `${d.page} does not seem to cover ${en(d.missing.map((m) => EN[m]))}.`, broken: (d) => `The link ${d.page} does not open (${d.error}).`, unread: () => "There is a link, but the policy could not be read. Check that it opens and is complete.", none: () => "No privacy policy found. It is required if the site collects personal data.", fail: () => "The site collects data and no privacy policy was found." },
      trackers: { title: "Cookies and trackers", pass: () => "No known tracker in the page code.", cookies: (d) => `The server sets tracking cookies before any choice: ${en(d.cookies)}.`, fail: (d) => `${en(d.services)} in the code, with no sign of a consent request.`, tagManager: (d) => `${en(d.services)} in the code. The consent request may come from the Tag Manager: check in a browser that nothing is stored before acceptance.`, managed: (d) => `${en(d.services)} in the code, with ${en(d.consent)}. Check in a browser that nothing is stored before acceptance.`, embeds: (d) => `${en(d.services)} embedded in the page. It may store cookies before consent.` },
      "ticked-boxes": { title: "Pre-ticked boxes", pass: () => "Consent boxes start empty.", fail: (d) => `${d.page} has a box already ticked: "${d.label}". Consent must be an action by the person.`, skip: () => "No consent boxes found." },
      withdrawal: { title: "14-day right of withdrawal", unseen: () => "Not found in the HTML the site sends, but part of the page is built in the browser. Check by hand.", pass: (d) => `The right is explained at ${d.page}.`, noPeriod: (d) => `${d.page} mentions the right, but the period was not found.`, fail: () => "The shop does not explain the right of withdrawal.", none: () => "This looks like a shop, but the right of withdrawal was not found. There are exceptions, such as personalised or perishable goods." },
      accessibility: { title: "Shop accessibility", pass: () => "Accessibility information found.", review: () => "E-commerce has been covered since 28 June 2025, except for microenterprises. Check whether it applies." },
    },
  },
};
