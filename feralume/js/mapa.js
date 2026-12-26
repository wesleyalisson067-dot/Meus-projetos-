// Mapa de Feralume (dados compartilhados). x leste(+)/oeste(-), z sul(+)/norte(-), metros. Mundo: -2000..2000.
export const TAM = 4000, NIVEL_MAR = 0;
// centro e raio de influência de cada região (o terreno mistura pela distância)
export const REGIOES = [
  { id: 'campina', nome: 'Campinas de Aurel', x: 0, z: 300, r: 700 },
  { id: 'floresta', nome: 'Floresta de Sylvaren', x: -1050, z: 150, r: 700 },
  { id: 'picos', nome: 'Picos de Korrun', x: -550, z: -1350, r: 750 },
  { id: 'brasas', nome: 'Terra das Brasas', x: 1200, z: -1250, r: 700 },
  { id: 'deserto', nome: 'Areias de Anhur', x: 1300, z: 200, r: 700 },
  { id: 'pantano', nome: 'Pântano de Nhal', x: -900, z: 1250, r: 600 },
  { id: 'costa', nome: 'Costa Partida', x: 600, z: 1450, r: 700 }, // mar ao sul (z > ~1650)
];
// lugares: y = altura do platô (o terreno aplaina num raio r e suaviza até 1,6 r)
export const LUGARES = [
  { id: 'saida', nome: 'Boca do Esgoto', x: 260, z: -560, r: 14, y: 46, tipo: 'saida', regiao: 'campina' },
  { id: 'fortaleza', nome: 'Fortaleza do Rei Voraz', x: 300, z: -760, r: 130, y: 70, tipo: 'fortaleza', povo: 'humano', regiao: 'campina' },
  { id: 'refugio', nome: 'Refúgio dos Libertos', x: -180, z: 120, r: 55, y: 34, tipo: 'vila', povo: 'humano', regiao: 'campina' },
  { id: 'valdouro', nome: 'Cidade de Valdouro', x: 240, z: 520, r: 120, y: 28, tipo: 'cidade', povo: 'humano', regiao: 'campina' },
  { id: 'elfos', nome: 'Aldeia de Sylvaren', x: -1120, z: 60, r: 75, y: 62, tipo: 'vila', povo: 'elfo', regiao: 'floresta' },
  { id: 'satiros', nome: 'Clareira dos Sátiros', x: -820, z: 520, r: 45, y: 44, tipo: 'acampamento', povo: 'satiro', regiao: 'floresta' },
  { id: 'centauros', nome: 'Acampamento Centauro', x: 620, z: 60, r: 60, y: 36, tipo: 'acampamento', povo: 'centauro', regiao: 'campina' },
  { id: 'anoes', nome: 'Forja de Korrun', x: -420, z: -1180, r: 65, y: 215, tipo: 'vila', povo: 'anao', regiao: 'picos' },
  { id: 'harpias', nome: 'Ninho das Harpias', x: -980, z: -1420, r: 45, y: 330, tipo: 'ninho', povo: 'harpia', regiao: 'picos' },
  { id: 'minotauros', nome: 'Caldeira dos Minotauros', x: 1180, z: -1180, r: 75, y: 120, tipo: 'acampamento', povo: 'minotauro', regiao: 'brasas' },
  { id: 'dragao', nome: 'Cratera de Vorhaz', x: 1480, z: -1560, r: 90, y: 190, tipo: 'arena', regiao: 'brasas' },
  { id: 'chacais', nome: 'Necrópole de Anhur', x: 1420, z: 320, r: 95, y: 30, tipo: 'templo', povo: 'chacal', regiao: 'deserto' },
  { id: 'nagas', nome: 'Templo Naga', x: -960, z: 1300, r: 65, y: 7, tipo: 'templo', povo: 'naga', regiao: 'pantano' },
  { id: 'banshees', nome: 'Capela Afundada', x: -560, z: 1060, r: 35, y: 9, tipo: 'ruina', povo: 'banshee', regiao: 'pantano' },
  { id: 'porto', nome: 'Porto de Maréalta', x: 560, z: 1500, r: 85, y: 4, tipo: 'cidade', povo: 'humano', regiao: 'costa' },
  { id: 'lupinos', nome: 'Toca dos Lupinos', x: -1500, z: -520, r: 45, y: 90, tipo: 'acampamento', povo: 'lupino', regiao: 'floresta' },
  { id: 'posto1', nome: 'Posto da Estrada Velha', x: 60, z: -260, r: 28, y: 40, tipo: 'posto', regiao: 'campina' },
  { id: 'posto2', nome: 'Posto do Vau', x: -520, z: 260, r: 28, y: 38, tipo: 'posto', regiao: 'campina' },
  { id: 'posto3', nome: 'Posto das Dunas', x: 960, z: 420, r: 28, y: 32, tipo: 'posto', regiao: 'deserto' },
  { id: 'posto4', nome: 'Posto da Neve', x: -160, z: -980, r: 28, y: 150, tipo: 'posto', regiao: 'picos' },
  { id: 'posto5', nome: 'Posto das Cinzas', x: 820, z: -900, r: 28, y: 84, tipo: 'posto', regiao: 'brasas' },
  { id: 'posto6', nome: 'Posto do Farol', x: 980, z: 1380, r: 28, y: 22, tipo: 'posto', regiao: 'costa' },
  // altares de poder: também são torres de observação (escala e sincroniza o mapa)
  { id: 'altar_vento', nome: 'Torre do Vento', x: -300, z: 620, r: 16, y: 58, tipo: 'altar', elem: 'vento', regiao: 'campina' },
  { id: 'altar_raio', nome: 'Torre do Raio', x: -760, z: -900, r: 16, y: 235, tipo: 'altar', elem: 'raio', regiao: 'picos' },
  { id: 'altar_fogo', nome: 'Torre do Fogo', x: 1000, z: -1480, r: 16, y: 140, tipo: 'altar', elem: 'fogo', regiao: 'brasas' },
  { id: 'altar_agua', nome: 'Torre da Água', x: 260, z: 1260, r: 16, y: 34, tipo: 'altar', elem: 'agua', regiao: 'costa' },
  { id: 'altar_sombra', nome: 'Torre da Sombra', x: -1360, z: 860, r: 16, y: 30, tipo: 'altar', elem: 'sombra', regiao: 'pantano' },
  { id: 'altar_luz', nome: 'Torre da Luz', x: 1180, z: 760, r: 16, y: 52, tipo: 'altar', elem: 'luz', regiao: 'deserto' },
];
export const lugar = id => LUGARES.find(l => l.id === id);
export const ESTRADAS = [['saida', 'posto1', 'refugio'], ['posto1', 'fortaleza'], ['refugio', 'valdouro', 'altar_agua', 'porto'], ['refugio', 'posto2', 'satiros', 'elfos', 'lupinos'], ['valdouro', 'centauros', 'posto3', 'chacais'], ['posto3', 'altar_luz'], ['posto2', 'banshees', 'nagas', 'altar_sombra'], ['posto1', 'posto4', 'anoes', 'altar_raio', 'harpias'], ['fortaleza', 'posto5', 'minotauros', 'altar_fogo', 'dragao'], ['porto', 'posto6'], ['valdouro', 'altar_vento']];
export const RIOS = [[[-420, -900], [-380, -500], [-420, -120], [-400, 260], [-120, 700], [60, 1100], [200, 1700]], [[-1300, -300], [-1250, 400], [-1100, 900], [-900, 1500], [-600, 1750]]];
// a masmorra fica fora do mapa, embaixo da terra
export const MASMORRA = { x: 3000, y: -200, z: 0 };
