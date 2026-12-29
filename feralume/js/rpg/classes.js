// CLASSES, PODERES e HABILIDADES (árvores). Tudo dado puro.
// Uso do líder:
//   PODERES[id]      -> os 18 nomes de Fx.magia(). custo (energia "lume"), recarga (s), mult (x dano de arma), elem, raio, alcance, alvo.
//   HABILIDADES[id]  -> { classe|povo, nome, ramo, nivel, max, requer[], efeito{stat:valorPorPonto}, poder?, libera?, desc, x, y }
//                       x,y = posição sugerida na tela da árvore (coluna, linha). descreverEfeito(hab, pontos) dá o texto dos números.
//   regras.tem('libera_x') -> bool para mecânicas que o Jogador/Combate implementa. Lista completa em LIBERA.
//   regras.atributos().<stat> -> soma final de tudo (STATS explica cada chave).
export const STATS = {
  vidaMax: 'Vida máxima', folegoMax: 'Fôlego máximo', energiaMax: 'Lume máximo', armadura: 'Armadura', danoArma: 'Dano com arma', danoLeve: 'Dano de golpe leve', danoPesado: 'Dano de golpe pesado', danoPoder: 'Dano de poder',
  danoCorrida: 'Dano na corrida', danoAereo: 'Dano vindo do alto', danoFurtivo: 'Dano furtivo', danoCostas: 'Dano pelas costas', danoContra: 'Dano de contra-ataque', danoMorto: 'Dano em mortos-vivos', danoCorrompido: 'Dano em corrompidos', danoChefe: 'Dano em chefes', danoFera: 'Dano em feras',
  crit: 'Chance de crítico', critDano: 'Dano crítico', velAtaque: 'Velocidade de ataque', precisao: 'Precisão', quebraGuarda: 'Quebra de guarda', equilibrio: 'Equilíbrio', bloqueio: 'Bloqueio',
  furtividade: 'Furtividade', velFurtiva: 'Velocidade agachado', velEscalar: 'Velocidade de escalada', corrida: 'Velocidade de corrida', salto: 'Altura do salto', quedaDano: 'Resistência a queda', esquivaCusto: 'Custo da esquiva', esquivaJanela: 'Janela da esquiva', aparoJanela: 'Janela do aparo',
  custoPoder: 'Custo dos poderes', recarga: 'Recarga dos poderes', curaRecebida: 'Cura recebida', regenVida: 'Vida por segundo', regenFolego: 'Fôlego por segundo', regenEnergia: 'Lume por segundo', roubaVida: 'Roubo de vida', sangria: 'Sangramento', veneno: 'Dano de veneno',
  doma: 'Chance de domar', vinculo: 'Ganho de vínculo', feraDano: 'Dano da fera', feraVida: 'Vida da fera', montariaVel: 'Velocidade da montaria', ouro: 'Ouro encontrado', sorte: 'Sorte no saque', xp: 'Experiência', preco: 'Preço nas lojas', forja: 'Ofício de forja', faro: 'Alcance do olho de fera', flechas: 'Flechas na aljava',
  res_fisico: 'Resistência física', res_vento: 'Resistência a vento', res_raio: 'Resistência a raio', res_fogo: 'Resistência a fogo', res_agua: 'Resistência a água', res_sombra: 'Resistência a sombra', res_luz: 'Resistência a luz',
};
export const INTEIROS = new Set(['flechas', 'forja']);
// mecânicas liberadas por habilidade: o Jogador consulta regras.tem(id)
export const LIBERA = {
  eliminar_ar: 'Eliminação saltando do alto', eliminar_dupla: 'Eliminação em dois inimigos lado a lado', eliminar_borda: 'Puxar inimigo para fora da borda', eliminar_feno: 'Eliminar de dentro do esconderijo', eliminar_corrente: 'Depois de eliminar, 3 s para emendar outra',
  arremesso: 'Arremessar faca com arma na mão', assobio: 'Assobiar para atrair guarda', carregar_corpo: 'Correr carregando corpo', tiro_carregado: 'Segurar o arco atravessa o alvo', tiro_correndo: 'Atirar correndo e no salto', camera_lenta_ar: 'Tempo lento ao mirar no ar',
  contra_ampla: 'Contra-ataque acerta todos em volta', aparar_flecha: 'Aparar flecha no ar', chute_borda: 'Chute que derruba', escudo_investida: 'Investida com escudo', golpe_carregado: 'Golpe pesado carregado em 2 níveis', segunda_chance: 'Levanta uma vez por luta com 30% da vida',
  escalar_salto: 'Salto entre apoios ao escalar', corrida_parede: 'Três passos na parede', rolar_queda: 'Rolar anula queda alta', deslizar_golpe: 'Rasteira deslizando', quebra_portao: 'Quebra portão e muro rachado', carga: 'Carga em linha reta',
  rastro_visivel: 'Pegadas ficam visíveis', ponto_fraco: 'Mostra ponto fraco das feras', ver_mortos: 'Vê e ouve os mortos', faro: 'Segue cheiro por 60 m', fera_ordem: 'Dar ordens à fera (atacar/ficar/distrair)', fera_segunda: 'Segunda fera em campo', montar_feras: 'Montar feras grandes', montar_ataque: 'Atacar montado sem perder fôlego',
  poder_duplo: 'Soltar o mesmo poder duas vezes seguidas', aura_canto: 'Canto que segue enquanto anda', armadilha: 'Armar laço e estaca', veneno_arma: 'Untar arma com veneno', totem: 'Fincar totem', andar_agua: 'Andar sobre a água por 6 s', queda_leve: 'Cair devagar', andar_brasa: 'Pisar em brasa sem dano', tregua: 'Animais comuns não atacam primeiro',
};
// mecânicas já ligadas no jogo; as outras aparecem na árvore como "em breve"
export const LIGADAS = new Set(['poder_duplo', 'segunda_chance', 'rastro_visivel', 'montar_ataque']);
const P = (nome, elem, custo, recarga, mult, raio, alcance, alvo, desc, extra) => ({ nome, elem, custo, recarga, mult, raio, alcance, alvo, desc, ...extra });
// alvo: 'ponto' (mira no chão), 'dir' (sai do corpo), 'inimigo', 'corpo' (em volta), 'aliado'
export const PODERES = {
  tornado: P('Tornado', 'vento', 38, 16, 3.4, 4.5, 24, 'ponto', 'Uma coluna de vento que anda e arrasta quem encontra.', { dur: 5, golpes: 6, puxa: true }),
  lanca_raio: P('Lança de Raio', 'raio', 30, 9, 3.6, 1.2, 40, 'dir', 'Segure para carregar, solte para atravessar tudo na linha.', { carrega: 0.9, perfura: true }),
  meteoro: P('Meteoro', 'fogo', 50, 24, 5.6, 6, 34, 'ponto', 'Uma pedra do céu. Demora a chegar; chega.', { atraso: 1.6 }),
  estacas_gelo: P('Estacas de Gelo', 'agua', 28, 10, 2.8, 3, 18, 'dir', 'O chão cospe gelo em linha e prende os pés.', { golpes: 3 }),
  onda: P('Onda', 'agua', 32, 13, 2.6, 5, 16, 'dir', 'Parede d’água que empurra e apaga fogo.', { empurra: 7 }),
  passo_sombrio: P('Passo Sombrio', 'sombra', 18, 6, 1.4, 1.5, 14, 'inimigo', 'Some aqui, aparece nas costas do alvo.', { teleporta: true }),
  correntes: P('Correntes', 'sombra', 26, 12, 1.8, 6, 16, 'inimigo', 'Prende até três inimigos no lugar.', { prende: 3.5, max: 3 }),
  domo_luz: P('Domo de Luz', 'luz', 40, 26, 0, 4.5, 0, 'corpo', 'Cúpula que segura flechas e reduz o dano de quem está dentro.', { dur: 7, protege: 0.6 }),
  cura: P('Cura', 'luz', 34, 18, 0, 5, 0, 'corpo', 'Devolve vida a você e aos aliados perto.', { cura: 0.35 }),
  grito: P('Grito', 'vento', 22, 14, 1.2, 8, 0, 'corpo', 'Atordoa quem ouve e dá coragem a quem é seu.', { atordoa: 1.4, bonus: { danoArma: 0.12 }, dur: 8 }),
  salto_quebra_chao: P('Salto Quebra-Chão', 'fisico', 30, 11, 3.6, 5, 12, 'ponto', 'Sobe, desce e o chão levanta em placas.', { derruba: true }),
  chuva_flechas: P('Chuva de Flechas', 'fisico', 32, 14, 3.4, 5, 45, 'ponto', 'O céu fica escuro por três segundos.', { dur: 3, golpes: 8 }),
  corvos: P('Corvos', 'sombra', 28, 13, 2.6, 4, 28, 'inimigo', 'Um bando que cega, bica e volta com o que viu.', { dur: 5, golpes: 6, revela: true }),
  raizes: P('Raízes', 'agua', 26, 12, 2, 5, 22, 'ponto', 'A terra segura pelos tornozelos.', { prende: 4 }),
  marca_cacador: P('Marca do Caçador', 'fisico', 14, 10, 0, 0, 50, 'inimigo', 'O alvo marcado é visto através de parede e recebe mais dano.', { dur: 14, vulneravel: 0.22 }),
  nova_fogo: P('Nova de Fogo', 'fogo', 34, 12, 3.2, 6, 0, 'corpo', 'Um anel de fogo sai do seu peito.', { empurra: 3 }),
  raio_cadeia: P('Raio em Cadeia', 'raio', 30, 10, 2.9, 8, 24, 'inimigo', 'Pula de um para outro, até cinco.', { saltos: 5, perde: 0.18 }),
  lobo_espectral: P('Lobo Espectral', 'luz', 36, 28, 3.8, 0, 20, 'inimigo', 'Um lobo feito de lume luta ao seu lado.', { dur: 18, invoca: true }),
};
// atributos de classe somam aos 10 de base e aos do povo. arma: ids de ITENS. arvore: ramos com nome.
const C = (nome, desc, atributos, principal, arma, armas, roupa, passiva, poder, ramos, mestre) => ({ nome, desc, atributos, principal, arma, armas, roupa, passiva, poder, ramos, mestre });
export const CLASSES = {
  cacador: C('Caçador', 'Arco, armadilha e paciência. Escolhe a presa, depois a hora.', { destreza: 4, instinto: 2 }, 'destreza', 'arco_teixo', ['arco', 'espada', 'adagas'], 'mateiro', { nome: 'Sangue Frio', desc: 'Tiro na cabeça ou em ponto fraco devolve 8 de fôlego.', efeito: { precisao: 0.1, flechas: 8 } }, 'marca_cacador', { arco: 'Arco', trilha: 'Trilha', laco: 'Armadilha' }, 'maira'),
  rastreador: C('Rastreador', 'Conversa com bicho melhor do que com gente. Luta ao lado da fera.', { instinto: 4, vigor: 2 }, 'instinto', 'lanca_freixo', ['lanca', 'arco', 'machado'], 'mateiro', { nome: 'Mão Aberta', desc: 'Feras confiam mais cedo: domar é mais fácil e o vínculo cresce mais.', efeito: { doma: 0.15, vinculo: 0.2 } }, 'raizes', { fera: 'Fera', trilha: 'Trilha', lanca: 'Lança' }, 'halvor'),
  guerreiro: C('Guerreiro', 'Aço na mão e pé firme. Resolve de frente.', { forca: 4, vigor: 2 }, 'forca', 'espada_soldado', ['espada', 'machado', 'duas', 'lanca', 'escudo'], 'miliciano', { nome: 'Sangue Quente', desc: 'Cada acerto seguido aumenta o dano em 2%, até 16%.', efeito: { danoArma: 0.05 } }, 'salto_quebra_chao', { aco: 'Aço', folego: 'Fôlego', furia: 'Fúria' }, 'aurelio'),
  mago: C('Mago', 'Pega o lume do ar e devolve com raiva. Corpo frágil, mão pesada.', { espirito: 5, instinto: 1 }, 'espirito', 'cajado_olmo', ['cajado', 'espada'], 'erudito', { nome: 'Pavio', desc: 'Golpes de cajado devolvem 4 de lume.', efeito: { danoPoder: 0.08, energiaMax: 0.15 } }, 'nova_fogo', { fogo: 'Brasa', ceu: 'Céu', veu: 'Véu' }, 'teo'),
  assassino: C('Assassino', 'Entra, resolve, some. Ninguém sabe se foi uma pessoa ou o vento.', { destreza: 4, espirito: 1, instinto: 1 }, 'destreza', 'adagas_par', ['adagas', 'espada', 'duas'], 'sombra', { nome: 'Sem Testemunha', desc: 'Eliminação furtiva devolve 15% da vida.', efeito: { furtividade: 0.12, danoCostas: 0.1 } }, 'passo_sombrio', { lamina: 'Lâmina', telhado: 'Telhado', veneno: 'Veneno' }, 'sibila'),
  guardiao: C('Guardião', 'Fica entre o golpe e os outros. O último a sair da ponte.', { vigor: 5, forca: 1 }, 'vigor', 'maca_guarda', ['espada', 'machado', 'lanca', 'escudo'], 'miliciano', { nome: 'Muralha', desc: 'Bloquear custa menos fôlego e aliados perto recebem 10% menos dano.', efeito: { armadura: 0.12, bloqueio: 0.15 } }, 'domo_luz', { escudo: 'Escudo', juramento: 'Juramento', peso: 'Peso' }, 'aurelio'),
  xama: C('Xamã', 'Pede licença à terra. Às vezes ela dá.', { espirito: 3, vigor: 1, instinto: 2 }, 'espirito', 'cajado_osso', ['cajado', 'lanca', 'machado'], 'mateiro', { nome: 'Raiz Funda', desc: 'Parado por 2 s, regenera vida devagar.', efeito: { regenVida: 0.004, res_sombra: 0.08 } }, 'corvos', { terra: 'Terra', bicho: 'Bicho', cura: 'Cura' }, 'halvor'),
  bardo: C('Bardo', 'Canta alto o bastante para mudar o rumo de uma briga.', { instinto: 2, espirito: 2, destreza: 2 }, 'espirito', 'espada_curta', ['espada', 'adagas', 'arco'], 'andarilho', { nome: 'Língua de Ouro', desc: 'Preços melhores e reputação sobe 20% mais rápido.', efeito: { preco: -0.1, velAtaque: 0.05 } }, 'grito', { canto: 'Canto', palco: 'Palco', boato: 'Boato' }, 'lirio'),
};
// [id, nome, ramo(0-2), linha(1-5), nivel, pontos max, requer, efeito por ponto, descrição, {poder, libera}]
const A = {
  cacador: [
    ['cac_puxada', 'Puxada Longa', 0, 1, 1, 3, '', { danoArma: 0.05, precisao: 0.05 }, 'Costas largas, cotovelo alto. O arco agradece.'],
    ['cac_atravessa', 'Atravessa Dois', 0, 2, 4, 1, 'cac_puxada', { danoPesado: 0.12 }, 'Segure a corda até doer. A flecha não para no primeiro.', { libera: 'tiro_carregado' }],
    ['cac_chuva', 'Chuva de Flechas', 0, 3, 8, 1, 'cac_atravessa', { flechas: 6 }, 'Uma aljava inteira para o céu.', { poder: 'chuva_flechas' }],
    ['cac_correndo', 'Tiro Correndo', 0, 4, 13, 1, 'cac_atravessa', { precisao: 0.1 }, 'O pé corre, o olho fica.', { libera: 'tiro_correndo' }],
    ['cac_queda', 'Olho do Falcão', 0, 5, 22, 1, 'cac_correndo', { critDano: 0.25 }, 'No ar, tudo anda devagar.', { libera: 'camera_lenta_ar' }],
    ['cac_pegada', 'Pegada Fresca', 1, 1, 2, 1, '', { faro: 0.3 }, 'Barro conta quem passou, quando e com quanta pressa.', { libera: 'rastro_visivel' }],
    ['cac_folha', 'Pisar na Folha', 1, 2, 5, 3, 'cac_pegada', { furtividade: 0.06, velFurtiva: 0.08 }, 'Calcanhar primeiro. Depois o resto do mundo.'],
    ['cac_anatomia', 'Anatomia', 1, 3, 10, 3, 'cac_pegada', { danoFera: 0.08, crit: 0.02 }, 'Coração de urso fica mais embaixo do que parece.', { libera: 'ponto_fraco' }],
    ['cac_lanca', 'Lança do Temporal', 1, 5, 20, 1, 'cac_anatomia', { danoPoder: 0.1 }, 'Uma flecha que o céu termina.', { poder: 'lanca_raio' }],
    ['cac_laco', 'Laço e Estaca', 2, 1, 3, 1, '', { danoFurtivo: 0.1 }, 'A paciência trabalhando sozinha.', { libera: 'armadilha' }],
    ['cac_raiz', 'Chão que Segura', 2, 2, 7, 1, 'cac_laco', { danoPoder: 0.05 }, 'Aprendido com quem aprendeu com a mata.', { poder: 'raizes' }],
    ['cac_erva', 'Ponta Ervada', 2, 3, 12, 3, 'cac_laco', { veneno: 0.15 }, 'Folha amarga, ponta fina.', { libera: 'veneno_arma' }],
    ['cac_escoteiro', 'Bolso Fundo', 2, 4, 16, 3, 'cac_laco', { flechas: 5, sorte: 0.05 }, 'Nada do que cai no chão é lixo.'],
    ['cac_mestre', 'Uma Flecha, Um Nome', 2, 5, 28, 1, 'cac_erva,cac_escoteiro', { danoChefe: 0.18, crit: 0.05 }, 'Você já sabe onde ela vai cair antes de soltar.'],
  ],
  rastreador: [
    ['ras_assobio', 'Chamado', 0, 1, 1, 3, '', { feraDano: 0.08, feraVida: 0.08 }, 'Dois assobios curtos: vem. Um longo: fica.', { libera: 'fera_ordem' }],
    ['ras_paciencia', 'Paciência de Tratador', 0, 2, 4, 3, 'ras_assobio', { doma: 0.07, vinculo: 0.1 }, 'Bicho nenhum gosta de pressa.'],
    ['ras_sela', 'Montaria Bruta', 0, 3, 9, 1, 'ras_paciencia', { montariaVel: 0.12 }, 'Se tem costas, tem jeito.', { libera: 'montar_feras' }],
    ['ras_galope', 'Guerra a Galope', 0, 4, 15, 1, 'ras_sela', { danoCorrida: 0.2 }, 'O peso da fera entra junto no golpe.', { libera: 'montar_ataque' }],
    ['ras_dupla', 'Matilha Pequena', 0, 5, 26, 1, 'ras_galope', { feraDano: 0.12 }, 'Duas feras. Elas dividem a comida; você, a cama.', { libera: 'fera_segunda' }],
    ['ras_faro', 'Faro Emprestado', 1, 1, 2, 3, '', { faro: 0.2 }, 'Aprendeu a cheirar o vento olhando a fera cheirar.', { libera: 'rastro_visivel' }],
    ['ras_tregua', 'Trégua', 1, 2, 6, 1, 'ras_faro', { doma: 0.05 }, 'Você entra no pasto e o pasto continua.', { libera: 'tregua' }],
    ['ras_marca', 'Marca', 1, 3, 8, 1, 'ras_faro', {}, 'Aponta. A fera entende.', { poder: 'marca_cacador' }],
    ['ras_corvos', 'Olhos Emprestados', 1, 4, 14, 1, 'ras_marca', { danoPoder: 0.08 }, 'Os corvos trazem notícia e levam olho.', { poder: 'corvos' }],
    ['ras_lobo', 'Lobo de Lume', 1, 5, 21, 1, 'ras_corvos', { danoPoder: 0.1 }, 'O primeiro lobo que você perdeu. Ele voltou.', { poder: 'lobo_espectral' }],
    ['ras_ponta', 'Ponta Baixa', 2, 1, 3, 3, '', { danoArma: 0.05, quebraGuarda: 0.06 }, 'A lança mantém os dentes longe.'],
    ['ras_couro', 'Couro Curtido', 2, 2, 7, 3, 'ras_ponta', { armadura: 0.06, res_agua: 0.04 }, 'Chuva, neve, unha: já passou por tudo.'],
    ['ras_ferida', 'Ferida Aberta', 2, 3, 12, 3, 'ras_ponta', { sangria: 0.1, danoFera: 0.05 }, 'Quem sangra deixa caminho.'],
    ['ras_mestre', 'Rei Sem Coroa', 2, 5, 30, 1, 'ras_couro,ras_ferida', { feraDano: 0.2, vidaMax: 0.1 }, 'As feras abrem passagem. Não é medo.'],
  ],
  guerreiro: [
    ['gue_corte', 'Corte Limpo', 0, 1, 1, 3, '', { danoLeve: 0.06 }, 'Sem enfeite. O golpe que a mão repetiu dez mil vezes.'],
    ['gue_pesado', 'Braço Pesado', 0, 2, 4, 3, 'gue_corte', { danoPesado: 0.08, quebraGuarda: 0.08 }, 'Escudo é madeira. Madeira racha.', { libera: 'golpe_carregado' }],
    ['gue_contra', 'Resposta', 0, 3, 8, 3, 'gue_corte', { aparoJanela: 0.12, danoContra: 0.12 }, 'Deixa vir. Agora.'],
    ['gue_roda', 'Roda de Aço', 0, 4, 14, 1, 'gue_contra', { danoContra: 0.15 }, 'Um contra-ataque para todos os interessados.', { libera: 'contra_ampla' }],
    ['gue_mestre', 'Dono da Praça', 0, 5, 27, 1, 'gue_roda,gue_pesado', { danoArma: 0.12, crit: 0.05 }, 'Eles param de avançar. Você não.'],
    ['gue_folego', 'Pulmão de Ferreiro', 1, 1, 2, 3, '', { folegoMax: 0.08, regenFolego: 0.08 }, 'Luta se ganha respirando.'],
    ['gue_calejado', 'Calejado', 1, 2, 6, 3, 'gue_folego', { vidaMax: 0.06 }, 'Cicatriz também é armadura.'],
    ['gue_chute', 'Bota no Peito', 1, 3, 9, 1, 'gue_folego', { equilibrio: 0.1 }, 'Ponte, muralha, sacada: use o que tiver.', { libera: 'chute_borda' }],
    ['gue_flecha', 'Tira do Ar', 1, 4, 17, 1, 'gue_chute', { precisao: 0.05 }, 'Ninguém acredita até ver.', { libera: 'aparar_flecha' }],
    ['gue_levanta', 'Ainda Não', 1, 5, 24, 1, 'gue_calejado', { vidaMax: 0.05 }, 'Cair, você cai. Ficar é outra conversa.', { libera: 'segunda_chance' }],
    ['gue_grito', 'Grito de Guerra', 2, 1, 5, 1, '', { danoPoder: 0.05 }, 'Aprendido com os leoninos, sem licença deles.', { poder: 'grito' }],
    ['gue_furia', 'Sangue nos Olhos', 2, 2, 10, 3, 'gue_grito', { roubaVida: 0.015, velAtaque: 0.02 }, 'Cada golpe devolve um pouco do que tiraram.'],
    ['gue_nova', 'Peito em Brasa', 2, 3, 16, 1, 'gue_furia', { res_fogo: 0.1 }, 'A raiva acha por onde sair.', { poder: 'nova_fogo' }],
    ['gue_carrasco', 'Fim de Conversa', 2, 4, 20, 3, 'gue_furia', { danoChefe: 0.06, critDano: 0.08 }, 'O último golpe é o único que lembram.'],
  ],
  mago: [
    ['mag_brasa', 'Brasa Viva', 0, 1, 1, 3, '', { danoPoder: 0.06 }, 'O fogo sempre quer ir. Você só aponta.'],
    ['mag_fagulha', 'Mão Quente', 0, 2, 4, 3, 'mag_brasa', { danoArma: 0.05, regenEnergia: 0.06 }, 'O cajado bate e o lume volta.'],
    ['mag_meteoro', 'Meteoro', 0, 4, 18, 1, 'mag_fagulha', { danoPoder: 0.08 }, 'Peça com educação. Depois corra.', { poder: 'meteoro' }],
    ['mag_cinza', 'Pele de Cinza', 0, 3, 9, 3, 'mag_brasa', { res_fogo: 0.08, armadura: 0.04 }, 'O que já queimou não queima de novo.'],
    ['mag_cadeia', 'Raio em Cadeia', 1, 1, 5, 1, '', { danoPoder: 0.04 }, 'Trovão não gosta de escolher um só.', { poder: 'raio_cadeia' }],
    ['mag_tornado', 'Olho do Tornado', 1, 2, 11, 1, 'mag_cadeia', { danoPoder: 0.05 }, 'No meio, silêncio. Em volta, o resto.', { poder: 'tornado' }],
    ['mag_lanca', 'Lança de Raio', 1, 3, 15, 1, 'mag_cadeia', { danoPoder: 0.05 }, 'Segure enquanto aguentar.', { poder: 'lanca_raio' }],
    ['mag_eco', 'Eco', 1, 5, 28, 1, 'mag_tornado,mag_lanca', { recarga: -0.08 }, 'O mundo repete o que você disse.', { libera: 'poder_duplo' }],
    ['mag_gelo', 'Palavra Fria', 1, 4, 13, 1, 'mag_cadeia', { danoPoder: 0.04 }, 'O chão responde em cristal.', { poder: 'estacas_gelo' }],
    ['mag_poco', 'Poço Fundo', 2, 1, 2, 3, '', { energiaMax: 0.08 }, 'Mais fundo do que parece da borda.'],
    ['mag_economia', 'Gesto Curto', 2, 2, 7, 3, 'mag_poco', { custoPoder: -0.05 }, 'Os velhos quase não mexem as mãos.'],
    ['mag_relogio', 'Ampulheta Rachada', 2, 3, 12, 3, 'mag_poco', { recarga: -0.05 }, 'A areia sabe um atalho.'],
    ['mag_pena', 'Corpo Leve', 2, 4, 10, 1, 'mag_poco', { quedaDano: 0.5 }, 'Cair é uma sugestão.', { libera: 'queda_leve' }],
    ['mag_mestre', 'Lume Inteiro', 2, 5, 32, 1, 'mag_economia,mag_relogio', { danoPoder: 0.15, energiaMax: 0.1 }, 'Por um instante, você entende por que o rei tinha fome.'],
  ],
  assassino: [
    ['ass_fio', 'Fio Fino', 0, 1, 1, 3, '', { danoArma: 0.04, crit: 0.02 }, 'Pressa cega a lâmina.'],
    ['ass_costas', 'Pelas Costas', 0, 2, 4, 3, 'ass_fio', { danoCostas: 0.1, danoFurtivo: 0.08 }, 'Honra é um luxo de quem tem exército.', { libera: 'carregar_corpo' }],
    ['ass_dupla', 'Duas Mãos', 0, 3, 9, 1, 'ass_costas', { velAtaque: 0.05 }, 'Um para cada lado. Ao mesmo tempo.', { libera: 'eliminar_dupla' }],
    ['ass_corrente', 'Um, Dois, Três', 0, 4, 16, 1, 'ass_dupla', { velAtaque: 0.05 }, 'O segundo ainda está virando a cabeça.', { libera: 'eliminar_corrente' }],
    ['ass_mestre', 'Nome Riscado', 0, 5, 29, 1, 'ass_corrente', { danoFurtivo: 0.25, danoChefe: 0.1 }, 'Você já estava aqui quando ele chegou.'],
    ['ass_gato', 'Pé de Gato', 1, 1, 2, 3, '', { velEscalar: 0.1, furtividade: 0.05 }, 'Telha solta avisa. Aprenda a ouvir antes de pisar.'],
    ['ass_ar', 'Queda Certa', 1, 2, 5, 1, 'ass_gato', { danoAereo: 0.15 }, 'O chão vem rápido. Você chega antes.', { libera: 'eliminar_ar' }],
    ['ass_borda', 'Mão na Borda', 1, 3, 8, 1, 'ass_gato', { velEscalar: 0.1 }, 'Puxa e deixa a altura trabalhar.', { libera: 'eliminar_borda' }],
    ['ass_feno', 'Palha Não Fala', 1, 4, 11, 1, 'ass_borda', { furtividade: 0.05 }, 'Cabe você e mais um.', { libera: 'eliminar_feno' }],
    ['ass_correntes', 'Correntes de Sombra', 1, 5, 19, 1, 'ass_ar', { danoPoder: 0.1 }, 'Você já usou correntes. Agora é a vez deles.', { poder: 'correntes' }],
    ['ass_untar', 'Untar a Lâmina', 2, 1, 3, 3, '', { veneno: 0.12 }, 'Uma gota. Duas é desperdício.', { libera: 'veneno_arma' }],
    ['ass_faca', 'Faca Sem Volta', 2, 2, 6, 1, 'ass_untar', { precisao: 0.1 }, 'Não conte com ela de novo.', { libera: 'arremesso' }],
    ['ass_assobio', 'Vem Ver', 2, 3, 7, 1, 'ass_untar', { furtividade: 0.04 }, 'Curiosidade é uma isca que nunca acaba.', { libera: 'assobio' }],
    ['ass_corvos', 'Bando', 2, 4, 14, 1, 'ass_faca', { danoPoder: 0.06 }, 'Enquanto olham para cima, você passa.', { poder: 'corvos' }],
  ],
  guardiao: [
    ['gua_madeira', 'Braço de Carvalho', 0, 1, 1, 3, '', { bloqueio: 0.06, equilibrio: 0.08 }, 'Dobra o joelho, solta o ar, deixa bater.'],
    ['gua_aparo', 'Aparo de Escudo', 0, 2, 4, 3, 'gua_madeira', { aparoJanela: 0.12, danoContra: 0.08 }, 'Escudo não é porta. É punho.'],
    ['gua_investida', 'Investida de Escudo', 0, 3, 8, 1, 'gua_aparo', { danoCorrida: 0.15 }, 'Abre caminho para quem vem atrás.', { libera: 'escudo_investida' }],
    ['gua_flecha', 'Chuva Não Molha', 0, 4, 13, 1, 'gua_aparo', { armadura: 0.05 }, 'Devolva a flecha com juros.', { libera: 'aparar_flecha' }],
    ['gua_mestre', 'Última Ponte', 0, 5, 30, 1, 'gua_investida,gua_flecha', { armadura: 0.15, vidaMax: 0.1 }, 'Passaram todos. Só então você atravessa.'],
    ['gua_voto', 'Voto', 1, 1, 2, 3, '', { vidaMax: 0.06 }, 'Dito em voz baixa, para ninguém cobrar.'],
    ['gua_mao', 'Mão Que Cura', 1, 2, 6, 1, 'gua_voto', { curaRecebida: 0.1 }, 'Aprendido no hospital de campanha, com sono.', { poder: 'cura' }],
    ['gua_vigilia', 'Vigília', 1, 3, 11, 3, 'gua_mao', { regenVida: 0.002, res_sombra: 0.06 }, 'Alguém tem que ficar acordado.'],
    ['gua_clarao', 'Lume Emprestado', 1, 4, 18, 1, 'gua_vigilia', { danoPoder: 0.1 }, 'O lobo que guarda a porta também é da casa.', { poder: 'lobo_espectral' }],
    ['gua_levanta', 'De Pé', 1, 5, 23, 1, 'gua_vigilia', { equilibrio: 0.15 }, 'Prometeu, cumpre.', { libera: 'segunda_chance' }],
    ['gua_peso', 'Mão de Pilão', 2, 1, 3, 3, '', { danoPesado: 0.07, quebraGuarda: 0.07 }, 'Lento. E daí?', { libera: 'golpe_carregado' }],
    ['gua_chao', 'Quebra-Chão', 2, 2, 9, 1, 'gua_peso', { equilibrio: 0.1 }, 'O chão também pode bater.', { poder: 'salto_quebra_chao' }],
    ['gua_espinho', 'Casca de Espinho', 2, 3, 14, 3, 'gua_peso', { res_fisico: 0.03, danoContra: 0.08 }, 'Quem bate se machuca.'],
    ['gua_correntes', 'Corrente Curta', 2, 4, 20, 1, 'gua_chao', { danoPoder: 0.08 }, 'Ninguém passa por você. Ninguém volta também.', { poder: 'correntes' }],
  ],
  xama: [
    ['xam_licenca', 'Pedir Licença', 0, 1, 1, 3, '', { danoPoder: 0.05, regenEnergia: 0.04 }, 'Antes de tirar, pergunte. A terra anota.'],
    ['xam_raiz', 'Raízes', 0, 2, 4, 1, 'xam_licenca', { danoPoder: 0.04 }, 'Ela segura. Você decide o resto.', { poder: 'raizes' }],
    ['xam_gelo', 'Geada Fora de Hora', 0, 3, 9, 1, 'xam_raiz', { res_agua: 0.1 }, 'O inverno devia um favor.', { poder: 'estacas_gelo' }],
    ['xam_onda', 'Rio Chamado', 0, 4, 15, 1, 'xam_gelo', { danoPoder: 0.06 }, 'Até o rio atende, se o nome estiver certo.', { poder: 'onda' }],
    ['xam_tornado', 'Dança do Vento', 0, 5, 22, 1, 'xam_onda', { danoPoder: 0.1 }, 'Gire com ele, não contra.', { poder: 'tornado' }],
    ['xam_totem', 'Totem', 1, 1, 3, 1, '', { feraVida: 0.1 }, 'Um pau, três dentes e alguém que acredita.', { libera: 'totem' }],
    ['xam_tregua', 'Cheiro de Mato', 1, 2, 6, 3, 'xam_totem', { doma: 0.06, vinculo: 0.08 }, 'Os bichos esquecem que você é gente.', { libera: 'tregua' }],
    ['xam_lobo', 'Avô Lobo', 1, 3, 12, 1, 'xam_tregua', { danoPoder: 0.05 }, 'Ele reclama, mas vem.', { poder: 'lobo_espectral' }],
    ['xam_agua', 'Passo de Garça', 1, 4, 17, 1, 'xam_tregua', { corrida: 0.05 }, 'Só não pare para pensar.', { libera: 'andar_agua' }],
    ['xam_cura', 'Cura', 2, 1, 2, 1, '', { curaRecebida: 0.08 }, 'Cuspe, cinza e a palavra certa.', { poder: 'cura' }],
    ['xam_erva', 'Chá Amargo', 2, 2, 5, 3, 'xam_cura', { curaRecebida: 0.08, veneno: 0.08 }, 'A dose separa o remédio do outro.'],
    ['xam_casca', 'Casca Grossa', 2, 3, 10, 3, 'xam_cura', { armadura: 0.06, vidaMax: 0.04 }, 'Árvore velha não cai com vento novo.'],
    ['xam_pulso', 'Pulso da Terra', 2, 4, 16, 3, 'xam_erva', { regenVida: 0.002, regenEnergia: 0.06 }, 'Bate devagar. Bate sempre.'],
    ['xam_mestre', 'Boca da Terra', 2, 5, 31, 1, 'xam_pulso,xam_casca', { danoPoder: 0.14, custoPoder: -0.1 }, 'Agora é ela quem fala, e você quem escuta.'],
  ],
  bardo: [
    ['bar_verso', 'Verso de Abertura', 0, 1, 1, 3, '', { danoPoder: 0.05, energiaMax: 0.05 }, 'Prenda a plateia no primeiro verso. Ou nas correntes.'],
    ['bar_marcha', 'Marcha', 0, 2, 4, 1, 'bar_verso', { corrida: 0.06, regenFolego: 0.1 }, 'Canta andando. Os aliados acertam o passo.', { libera: 'aura_canto' }],
    ['bar_acalanto', 'Acalanto', 0, 3, 9, 1, 'bar_marcha', { curaRecebida: 0.1 }, 'O que o Bento cantava. Funciona até em feridas.', { poder: 'cura' }],
    ['bar_agudo', 'Nota Que Quebra Vidro', 0, 4, 14, 1, 'bar_marcha', { quebraGuarda: 0.15 }, 'E armadura. E paciência.', { poder: 'raio_cadeia' }],
    ['bar_mestre', 'Refrão', 0, 5, 29, 1, 'bar_acalanto,bar_agudo', { recarga: -0.12, danoPoder: 0.1 }, 'Todo mundo canta junto. Até o inimigo, sem querer.', { libera: 'poder_duplo' }],
    ['bar_floreio', 'Floreio', 1, 1, 2, 3, '', { velAtaque: 0.03, crit: 0.02 }, 'Se vai furar alguém, que seja bonito.'],
    ['bar_deixa', 'A Deixa', 1, 2, 6, 3, 'bar_floreio', { aparoJanela: 0.1, danoContra: 0.1 }, 'Tempo de palco é tempo de aparo.'],
    ['bar_faca', 'Truque da Faca', 1, 3, 8, 1, 'bar_floreio', { precisao: 0.1 }, 'Observe esta mão. Não: esta.', { libera: 'arremesso' }],
    ['bar_sumico', 'Saída de Cena', 1, 4, 13, 1, 'bar_deixa', { esquivaJanela: 0.15 }, 'Fumaça, aplauso, ninguém no palco.', { poder: 'passo_sombrio' }],
    ['bar_rolar', 'Tombo Ensaiado', 1, 5, 18, 1, 'bar_faca', { quedaDano: 0.4 }, 'Parece acidente. Ensaiou três anos.', { libera: 'rolar_queda' }],
    ['bar_conversa', 'Conversa Mole', 2, 1, 3, 3, '', { preco: -0.03, ouro: 0.05 }, 'Ninguém cobra caro de quem faz rir.'],
    ['bar_boato', 'Boato', 2, 2, 7, 1, 'bar_conversa', { furtividade: 0.08 }, 'Diga que viu alguém ali. Alguém vai olhar.', { libera: 'assobio' }],
    ['bar_epopeia', 'Epopeia', 2, 3, 12, 3, 'bar_conversa', { xp: 0.03, sorte: 0.05 }, 'Contada, a luta fica maior. E rende mais.'],
    ['bar_corvos', 'Plateia de Corvos', 2, 4, 17, 1, 'bar_boato', { danoPoder: 0.06 }, 'Crítica severa.', { poder: 'corvos' }],
  ],
};
// habilidades de povo: [id, nome, tipo, efeito, desc, {fx: poder dos 18 cujo efeito visual serve, custo, recarga, mult...}]. São ganhas ao criar o personagem.
const R = {
  humano: [['teimosia', 'Teimosia', 'ativa', {}, 'Levanta do golpe, tira os efeitos ruins e recupera 25% da vida perdida.', { fx: 'grito', custo: 20, recarga: 45, cura: 0.25, limpa: true, raio: 3 }], ['mao_de_oficio', 'Mão de Ofício', 'passiva', { sorte: 0.08, ouro: 0.08 }, 'Sabe o preço das coisas porque já teve de vendê-las.'], ['pao_partido', 'Pão Partido', 'passiva', { curaRecebida: 0.1, xp: 0.02 }, 'Comida rende mais. Reputação com aliados sobe um pouco mais.']],
  elfo: [['instante_da_folha', 'Instante da Folha', 'ativa', { }, 'Por 4 segundos tudo anda devagar, menos a sua mão.', { fx: 'marca_cacador', custo: 26, recarga: 40, dur: 4, tempo: 0.4 }], ['andar_de_galho', 'Andar de Galho', 'passiva', { velEscalar: 0.25, velFurtiva: 0.15 }, 'Corre em galho como em rua.', { libera: 'escalar_salto' }], ['olho_de_vigia', 'Olho de Vigia', 'passiva', { faro: 0.3, crit: 0.04 }, 'Marca o que brilha errado no meio do mato.']],
  anao: [['pe_de_bigorna', 'Pé de Bigorna', 'ativa', {}, 'Bate o pé: por 8 segundos ninguém derruba você e o dano recebido cai 35%.', { fx: 'salto_quebra_chao', custo: 24, recarga: 38, mult: 1.2, raio: 4, dur: 8, protege: 0.35 }], ['pele_de_mina', 'Pele de Mina', 'passiva', { res_fogo: 0.12, res_fisico: 0.04 }, 'Cresceu do lado do forno.'], ['ouvido_de_pedra', 'Ouvido de Pedra', 'passiva', { sorte: 0.1, danoPesado: 0.08 }, 'Ouve oco na parede: baús e minérios aparecem de longe.', { libera: 'ponto_fraco' }]],
  satiro: [['coice_de_bode', 'Coice de Bode', 'ativa', {}, 'Salta para trás com os dois cascos no peito do inimigo.', { fx: 'salto_quebra_chao', custo: 14, recarga: 12, mult: 2, raio: 1.8, empurra: 8, derruba: true }], ['casco_de_rocha', 'Casco de Rocha', 'passiva', { salto: 0.15, quedaDano: 0.4 }, 'Encosta impossível é rua principal.', { libera: 'corrida_parede' }], ['folego_de_festa', 'Fôlego de Festa', 'passiva', { regenFolego: 0.2, esquivaCusto: -0.12 }, 'Três dias dançando. A luta é só mais uma música.']],
  centauro: [['carga_de_cascos', 'Carga de Cascos', 'ativa', {}, 'Dispara 18 metros em linha e passa por cima do que houver.', { fx: 'salto_quebra_chao', custo: 22, recarga: 16, mult: 2.8, raio: 2, alcance: 18, derruba: true, avanca: 18 }], ['folego_de_rota', 'Fôlego de Rota', 'passiva', { folegoMax: 0.2, corrida: 0.05 }, 'Galope não gasta fôlego em estrada.', { libera: 'montar_ataque' }], ['salto_de_vala', 'Salto de Vala', 'passiva', { danoCorrida: 0.15, quedaDano: 0.3 }, 'Salta vãos de até sete metros e meio a galope.', { libera: 'carga' }]],
  harpia: [['mergulho', 'Mergulho', 'ativa', {}, 'Cai do céu com as garras na frente. No chão, sobe num golpe de asa antes.', { fx: 'tornado', custo: 20, recarga: 14, mult: 3, raio: 2.5, derruba: true, avanca: 10 }], ['asas_largas', 'Asas Largas', 'passiva', { quedaDano: 1, danoAereo: 0.1 }, 'Não sofre queda. Correntes de ar rendem o dobro.', { libera: 'eliminar_ar' }], ['vista_do_alto', 'Vista do Alto', 'passiva', { faro: 0.25, precisao: 0.1 }, 'Planando, marca guardas e baús embaixo.', { libera: 'camera_lenta_ar' }]],
  naga: [['bote', 'Bote', 'ativa', {}, 'Avança sete metros, enrosca o alvo e injeta veneno.', { fx: 'raizes', custo: 20, recarga: 15, mult: 2.2, raio: 1.2, alcance: 7, prende: 2.5, veneno: true, avanca: 7 }], ['pele_trocada', 'Pele Trocada', 'passiva', { regenVida: 0.003, res_fisico: 0.04 }, 'Ferida fica na pele velha.'], ['folego_de_brejo', 'Fôlego de Brejo', 'passiva', { furtividade: 0.08, danoFurtivo: 0.1 }, 'Na água, some. Puxa guarda da margem para o fundo.', { libera: 'eliminar_borda' }]],
  leonino: [['rugido_de_oru', 'Rugido de Oru', 'ativa', {}, 'Inimigos comuns fogem; chefes baixam a guarda. Dano +15% por 10 s.', { fx: 'grito', custo: 24, recarga: 32, mult: 0.8, raio: 10, atordoa: 1.2, dur: 10, bonus: { danoArma: 0.15 } }], ['orgulho', 'Orgulho', 'passiva', { danoChefe: 0.1, vidaMax: 0.04 }, 'Luta melhor quando estão olhando.'], ['garras_guardadas', 'Garras Guardadas', 'passiva', { danoLeve: 0.06, sangria: 0.08 }, 'Desarmado ainda é armado.', { libera: 'deslizar_golpe' }]],
  lupino: [['faro_de_sangue', 'Faro de Sangue', 'ativa', {}, 'Marca todos os vivos em 40 m por 12 s. Feridos recebem mais dano.', { fx: 'marca_cacador', custo: 14, recarga: 24, raio: 40, dur: 12, vulneravel: 0.12, revela: true }], ['quatro_patas', 'Quatro Patas', 'passiva', { corrida: 0.1, danoCorrida: 0.12 }, 'Segure correr para pôr as mãos no chão.', { libera: 'faro' }], ['matilha', 'Matilha', 'passiva', { feraDano: 0.12, doma: 0.08 }, 'Com aliado ou fera por perto, bate mais forte.', { libera: 'fera_ordem' }]],
  minotauro: [['investida', 'Investida', 'ativa', {}, 'Baixa os chifres. Quebra portão, muro rachado e fila de escudos.', { fx: 'salto_quebra_chao', custo: 24, recarga: 15, mult: 3, raio: 2.2, alcance: 14, derruba: true, avanca: 14, quebraPortao: true }], ['couro_grosso', 'Couro Grosso', 'passiva', { armadura: 0.1, equilibrio: 0.2 }, 'Flecha comum não para você.'], ['arromba_portao', 'Arromba-Portão', 'passiva', { danoPesado: 0.12 }, 'Porta trancada é opinião.', { libera: 'quebra_portao' }]],
  chacal: [['balanca_de_anhur', 'Balança de Anhur', 'ativa', {}, 'Pesa o alvo: ele perde até 12% da vida que lhe falta e você ganha metade.', { fx: 'correntes', custo: 26, recarga: 30, mult: 1.6, raio: 1, alcance: 16, prende: 1.5, roubo: 0.5 }], ['ver_mortos', 'Ver os Mortos', 'passiva', { faro: 0.15, danoMorto: 0.1 }, 'Os mortos contam onde esconderam as coisas. Alguns mentem.', { libera: 'ver_mortos' }], ['passo_de_areia', 'Passo de Areia', 'passiva', { velFurtiva: 0.15, corrida: 0.04 }, 'Areia, neve e lama não seguram o pé.']],
  demonio: [['pacto_de_brasa', 'Pacto de Brasa', 'ativa', {}, 'Paga 10% da vida: por 12 s os poderes custam metade e queimam mais.', { fx: 'nova_fogo', custo: 0, custoVida: 0.1, recarga: 40, mult: 1.6, raio: 5, dur: 12, bonus: { custoPoder: -0.5, danoPoder: 0.15 } }], ['sangue_quente', 'Sangue Quente', 'passiva', { regenEnergia: 0.12 }, 'Anda em brasa. Reclama do inverno.', { libera: 'andar_brasa' }], ['letra_miuda', 'Letra Miúda', 'passiva', { preco: -0.06, ouro: 0.1 }, 'Acha a cláusula que ninguém leu.']],
  banshee: [['lamento', 'Lamento', 'ativa', {}, 'Um choro que congela: medo em todos à frente, silêncio em quem conjura.', { fx: 'grito', custo: 24, recarga: 26, mult: 1.8, raio: 9, atordoa: 1.8, medo: 4, silencia: 6 }], ['passo_sem_peso', 'Passo Sem Peso', 'passiva', { furtividade: 0.12, quedaDano: 0.8 }, 'Pisa e o chão não fica sabendo.', { libera: 'queda_leve' }], ['palavra_presa', 'Palavra Presa', 'passiva', { danoPoder: 0.06, res_sombra: 0.1 }, 'O que não foi dito vira força.', { libera: 'ver_mortos' }]],
  celestial: [['clarao', 'Clarão', 'ativa', {}, 'A luz dos ossos sai toda de uma vez: cega inimigos e cura 15%.', { fx: 'domo_luz', custo: 28, recarga: 30, mult: 1.8, raio: 7, cega: 3, cura: 0.15 }], ['osso_de_luz', 'Osso de Luz', 'passiva', { danoCorrompido: 0.1, regenVida: 0.002 }, 'Ilumina caverna sem tocha.'], ['voto', 'Voto', 'passiva', { res_sombra: 0.1, bloqueio: 0.08 }, 'Cada celestial promete uma coisa só. Você ainda não contou a sua.']],
};
export const HABILIDADES = {};
for (const [classe, lista] of Object.entries(A)) {
  const ramos = Object.keys(CLASSES[classe].ramos);
  for (const [id, nome, r, linha, nivel, max, req, efeito, desc, ex] of lista)
    HABILIDADES[id] = { id, classe, nome, ramo: ramos[r], tipo: ex?.poder ? 'ativa' : 'passiva', nivel, max, requer: req ? req.split(',') : [], efeito, desc, x: r, y: linha, ...ex };
}
for (const [povo, lista] of Object.entries(R)) for (const [id, nome, tipo, efeito, desc, ex] of lista)
  HABILIDADES[id] = { id, povo, nome, ramo: 'povo', tipo, nivel: 1, max: 1, requer: [], efeito, desc, x: 0, y: 0, ...ex };
// As seis torres dão um poder a qualquer classe e um bônus permanente.
export const DADIVAS = {
  vento: { poder: 'tornado', efeito: { energiaMax: 0.06, corrida: 0.04, res_vento: 0.15 }, texto: 'A torre volta a soprar: o vento é de todos outra vez.', corpo: 'Um redemoinho leve nunca sai do seu cabelo.' },
  raio: { poder: 'raio_cadeia', efeito: { energiaMax: 0.06, velAtaque: 0.03, res_raio: 0.15 }, texto: 'O pico responde com trovão: o raio desce sem dono.', corpo: 'Riscos claros sobem pelos antebraços.' },
  fogo: { poder: 'nova_fogo', efeito: { energiaMax: 0.06, danoArma: 0.04, res_fogo: 0.15 }, texto: 'O fogo de antes do rei acorda na pedra.', corpo: 'A palma da mão marca de fuligem tudo o que toca.' },
  agua: { poder: 'onda', efeito: { energiaMax: 0.06, curaRecebida: 0.08, res_agua: 0.15 }, texto: 'A maré sobe pela torre e o rio volta a ser doce.', corpo: 'Seus olhos ficam da cor do fundo.' },
  sombra: { poder: 'correntes', efeito: { energiaMax: 0.06, furtividade: 0.06, res_sombra: 0.15 }, texto: 'A sombra volta a abrigar quem foge.', corpo: 'A sua sombra chega um passo antes.' },
  luz: { poder: 'domo_luz', efeito: { energiaMax: 0.06, regenVida: 0.002, res_luz: 0.15 }, texto: 'Acende uma luz que não cobra nada.', corpo: 'No escuro, dá para ver os ossos das mãos.' },
};
// AFINIDADE: usar poderes de um elemento enche a barra; cada estágio muda corpo e aura (Pessoa/Fx leem `visual`).
export const AFINIDADE = {
  limites: [0, 120, 420, 1100], bonusPorEstagio: 0.05,
  estagios: {
    vento: [null, { titulo: 'Tocado pelo Vento', olho: '#cfeee4', marca: 'espiral_pulso', brilho: 0.15, aura: 0 }, { titulo: 'Cria do Vento', olho: '#d9fff2', marca: 'espiral_bracos', brilho: 0.4, aura: 0.35, cabeloSolto: true }, { titulo: 'Boca da Ventania', olho: '#ffffff', marca: 'espiral_corpo', brilho: 0.8, aura: 0.8, cabeloSolto: true, passo: 'vento' }],
    raio: [null, { titulo: 'Tocado pelo Raio', olho: '#a9d3ff', marca: 'ramo_pulso', brilho: 0.2, aura: 0 }, { titulo: 'Cria do Raio', olho: '#c4e2ff', marca: 'ramo_bracos', brilho: 0.5, aura: 0.35 }, { titulo: 'Filho da Tempestade', olho: '#f1f8ff', marca: 'ramo_corpo', brilho: 1, aura: 0.8, passo: 'faisca' }],
    fogo: [null, { titulo: 'Tocado pelo Fogo', olho: '#ffb27a', marca: 'brasa_pulso', brilho: 0.2, aura: 0 }, { titulo: 'Cria da Brasa', olho: '#ff9a4a', marca: 'brasa_bracos', brilho: 0.55, aura: 0.35 }, { titulo: 'Forja Viva', olho: '#ffd08a', marca: 'brasa_corpo', brilho: 1, aura: 0.8, passo: 'cinza' }],
    agua: [null, { titulo: 'Tocado pela Água', olho: '#7cc6d6', marca: 'mare_pulso', brilho: 0.12, aura: 0 }, { titulo: 'Cria da Maré', olho: '#8fdcec', marca: 'mare_bracos', brilho: 0.35, aura: 0.3, peleUmida: true }, { titulo: 'Fundo do Mar', olho: '#c8f6ff', marca: 'mare_corpo', brilho: 0.7, aura: 0.75, peleUmida: true, passo: 'poca' }],
    sombra: [null, { titulo: 'Tocado pela Sombra', olho: '#a98adf', marca: 'veia_pulso', brilho: 0.1, aura: 0 }, { titulo: 'Cria da Sombra', olho: '#b48cff', marca: 'veia_bracos', brilho: 0.3, aura: 0.4 }, { titulo: 'Noite que Anda', olho: '#d5bcff', marca: 'veia_corpo', brilho: 0.6, aura: 0.9, passo: 'fumaca' }],
    luz: [null, { titulo: 'Tocado pela Luz', olho: '#ffe9b5', marca: 'fissura_pulso', brilho: 0.25, aura: 0 }, { titulo: 'Cria da Luz', olho: '#fff0c8', marca: 'fissura_bracos', brilho: 0.6, aura: 0.35 }, { titulo: 'Manhã Inteira', olho: '#ffffff', marca: 'fissura_corpo', brilho: 1, aura: 0.85, passo: 'luz' }],
  },
};
const NEG_BOM = new Set(['custoPoder', 'recarga', 'esquivaCusto', 'preco']);
export function descreverEfeito(efeito, pontos = 1) {
  return Object.entries(efeito || {}).map(([k, val]) => {
    const n = val * pontos, s = n > 0 ? '+' : '−', a = Math.abs(n);
    return `${s}${INTEIROS.has(k) ? a : (Math.round(a * 1000) / 10).toString().replace('.', ',') + '%'} ${STATS[k] ?? k}`;
  });
}
export const efeitoBom = (k, v) => NEG_BOM.has(k) ? v < 0 : v > 0;
