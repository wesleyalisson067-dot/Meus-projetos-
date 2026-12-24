/* Navegação (mapa e aulas), fórmulas, exercícios e progresso salvo neste navegador. */
{
  const main = document.getElementById('conteudo'), F = Curso.F;
  const ler = (k, d) => { try { return JSON.parse(localStorage.getItem('fisica:' + k)) ?? d; } catch { return d; } };
  const gravar = (k, v) => { try { localStorage.setItem('fisica:' + k, JSON.stringify(v)); } catch {} };
  let limpar = [];

  const totalAulas = Curso.mapa.reduce((s, m) => s + m.aulas.length, 0);
  const feitas = () => ler('feitas', []);

  function telaMapa() {
    const ok = feitas(), prontas = Object.keys(Curso.aulas), prox = prontas.find((i) => !ok.includes(i)) || prontas[prontas.length - 1];
    main.innerHTML = `
      <section class="faixa capa">
        <div class="capa-txt">
          <h1>Física, do zero ao universo</h1>
          <p>${Curso.mapa.length} módulos e ${totalAulas} aulas, na ordem em que cada ideia precisa da anterior. Cada aula tem animação e laboratório 3D, a dedução completa e exercícios.</p>
          <a class="botao" href="#${prox}">${ok.length ? 'Continuar' : 'Começar'}: ${Curso.aulas[prox].titulo}</a>
          <p class="prog">${ok.length ? `Você concluiu ${ok.length} de ${totalAulas} aulas.` : 'Nenhuma aula concluída ainda.'}</p>
        </div>
        ${Curso.aneis()}
      </section>
      <section class="faixa">
        <h2>O mapa completo</h2>
        <p class="lead">Só se avança quando o módulo termina: todos fecham com revisão, desafio final e teste de domínio. As aulas são construídas uma a uma; as que já têm link estão prontas.</p>
        <nav class="pulos scroll" aria-label="Módulos">${Curso.mapa.map((m, i) => `<button data-ir="mod-${i}">${i}. ${m.curto}</button>`).join('')}</nav>
        <div class="mapa">${Curso.mapa.map((m, i) => `
          <article id="mod-${i}">
            <header><b class="nmod">${i}</b><h3>${m.nome}</h3><p>${m.meta}</p></header>
            <ol>${m.aulas.map((a, j) => {
              const id = `m${i}-a${j + 1}`;
              return `<li>${Curso.aulas[id] ? `<a href="#${id}">${a}</a>${ok.includes(id) ? ' <small>concluída</small>' : ''}` : a}</li>`;
            }).join('')}</ol>
            <p class="rev">Revisão, desafio final e teste de domínio</p>
          </article>`).join('')}</div>
      </section>`;
  }

  function telaAula(id) {
    const a = Curso.aulas[id];
    main.innerHTML = `<article class="aula">${a.html}
      <section class="faixa fim"><button class="botao" id="concluir"></button><a href="#mapa">Voltar ao mapa do curso</a></section></article>`;
    renderMathInElement(main, { delimiters: [{ left: '\\[', right: '\\]', display: true }, { left: '\\(', right: '\\)', display: false }], throwOnError: false });
    const b = document.getElementById('concluir');
    const pinta = () => (b.textContent = feitas().includes(id) ? 'Aula concluída (desmarcar)' : 'Marcar aula como concluída');
    b.onclick = () => { const f = feitas(); gravar('feitas', f.includes(id) ? f.filter((x) => x !== id) : [...f, id]); pinta(); };
    pinta();
    exercicios(id);
    try { limpar = a.iniciar(F) || []; } catch (e) { console.error(e); }
  }

  // Exercícios: aceita vírgula ou ponto, e "−" ou "-".
  function exercicios(id) {
    const salvo = ler('resp:' + id, {});
    main.querySelectorAll('[data-r]').forEach((li) => {
      const n = li.id;
      li.insertAdjacentHTML('beforeend', `<div class="resp"><label for="${n}-i">Sua resposta</label><input id="${n}-i" inputmode="text" autocomplete="off"><button>Conferir</button><span role="status"></span></div>`);
      const i = li.querySelector('input'), s = li.querySelector('[role=status]');
      i.value = salvo[n] || '';
      const conferir = () => {
        const v = i.value.trim().replace(/[−–]/g, '-').replace(/\s/g, '').replace(',', '.');
        const certo = v !== '' && Number(v) === +li.dataset.r;
        s.textContent = v === '' ? '' : Number.isNaN(Number(v)) ? 'Digite só o número.' : certo ? 'Certo.' : 'Ainda não. Refaça a conta ou veja o gabarito no fim.';
        s.className = certo ? 'certo' : '';
      };
      i.oninput = () => { salvo[n] = i.value; gravar('resp:' + id, salvo); s.textContent = ''; };
      i.onkeydown = (e) => { if (e.key === 'Enter') conferir(); };
      li.querySelector('button').onclick = conferir;
    });
  }

  function rota() {
    limpar.forEach((p) => p.destruir?.());
    limpar = [];
    const id = location.hash.slice(1), a = Curso.aulas[id];
    document.getElementById('onde').textContent = a ? a.onde : 'Mapa do curso';
    a ? telaAula(id) : telaMapa();
    scrollTo(0, 0);
  }
  main.addEventListener('click', (e) => {
    const b = e.target.closest('[data-ir]');
    if (b) document.getElementById(b.dataset.ir).scrollIntoView({ behavior: F.reduzido ? 'auto' : 'smooth' });
  });
  addEventListener('hashchange', rota);
  rota();
}
