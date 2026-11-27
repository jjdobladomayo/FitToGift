import type { AuditConfig } from '../types/game';

export interface ConfigPreset {
  id: string;
  label: string;
  description: string;
  config: AuditConfig;
}

export const DEFAULT_CONFIG: AuditConfig = {
  title: 'Certificación Navideña 2026',
  subtitle:
    'Supera el examen obligatorio (válido en oficina, teletrabajo o desde el campo) para desbloquear tu diploma y el regalo.',
  recipient: 'Afortunado/a',
  gridSize: 14,
  difficulty: 'experto',
  wordMaskMode: 'mezclada',
  words: [
    {
      id: 'custom-1795772883102',
      word: 'CERTIFICACION',
      note: 'Tienes tres o más y pero no sabes para que valen',
    },
    {
      id: 'custom-1795772906830',
      word: 'IA GENERATIVA',
      note: 'Moda, pero generar, generar...',
    },
    {
      id: 'custom-1795772926915',
      word: 'TECNILOGICOS',
      note: 'Siempre unidos, siempre juntos',
    },
    {
      id: 'custom-1795772945238',
      word: 'ALEXANDRIA',
      note: 'Nadie sabe para que se usa aun',
    },
    {
      id: 'custom-1795772962578',
      word: 'MSAGENTIC',
      note: 'Paga las copas este año',
    },
    {
      id: 'custom-1795772979445',
      word: 'VARIABLE',
      note: 'Esta os gusta!!! +K +K +K',
    },
    {
      id: 'custom-1795772996597',
      word: 'PARGUELA',
      note: 'Mejor palabra según COPILOT este año del grupo',
    },
    {
      id: 'custom-1795773011920',
      word: 'INJERTO',
      note: 'Su granito de arena, especial para ti',
    },
    {
      id: 'custom-1795773030595',
      word: 'JAMÓN',
      note: 'La mejor cesta de la historia AÑO 2027',
    },
  ],
  unlockMessage:
    '¡Enhorabuena! Has superado las dos fases de la certificación (en modalidad híbrida, remota o rural) y te has ganado oficialmente tu sorpresa.',
  giftTitle: 'VALE POR UN REGALO SORPRESA',
  giftMessage:
    'Con ello me comprometo, el día que uno sea despedido de Accenture, vamos todos a firmar, cada uno con el suyo',
  giftCode: 'BOLIGRAFO',
  sender: 'Tribunal de Certificación Fit-to-Gift',
};

export const CONFIG_PRESETS: ConfigPreset[] = [
  {
    id: 'fit-to-gift',
    label: 'Fit-to-Gift 2026',
    description: 'Plantilla oficial Fit-to-Gift (9 palabras · 14×14 · Experto).',
    config: DEFAULT_CONFIG,
  },
  {
    id: 'clasicos',
    label: 'Clásicos Navideños',
    description: '10 palabras tradicionales de Navidad en cuadrícula 12×12.',
    config: {
      title: 'Auditoría Clásica 2026',
      subtitle: 'Encuentra los elementos esenciales de estas fiestas para abrir tu vale.',
      recipient: 'Familia y Amigos',
      gridSize: 12,
      difficulty: 'normal',
      wordMaskMode: 'mezclada',
      words: [
        { id: 'c1', word: 'BELEN', note: 'Montado a tiempo y con todas las figuras.' },
        { id: 'c2', word: 'ABETO', note: 'Iluminación revisada sin luces fundidas.' },
        { id: 'c3', word: 'MAZAPAN', note: 'Control de calidad dulce superado.' },
        { id: 'c4', word: 'CAMPANA', note: 'Resonancia festiva en niveles óptimos.' },
        { id: 'c5', word: 'TRINEO', note: 'Logística nocturna lista para despegar.' },
        { id: 'c6', word: 'NOCHEBUENA', note: 'Mesa reservada y ambiente garantizado.' },
        { id: 'c7', word: 'REYES', note: 'Carta enviada antes de la fecha límite.' },
        { id: 'c8', word: 'UVAS', note: 'Doce unidades calibradas para medianoche.' },
        { id: 'c9', word: 'CHIMENEA', note: 'Calidez certificada en el salón.' },
        { id: 'c10', word: 'ROSCÓN', note: 'Sorpresa y haba en equilibrio perfecto.' },
      ],
      unlockMessage:
        '¡Enhorabuena! Has descifrado la sopa y el código navideño. Aquí tienes tu certificado oficial.',
      giftTitle: 'Regalo Especial de Navidad',
      giftMessage:
        'Has superado cada punto de la inspección tradicional. Este certificado desbloquea tu regalo físico bajo el árbol.',
      giftCode: 'NAVIDAD-2026',
      sender: 'Tu Amigo Invisible',
    },
  },
  {
    id: 'express',
    label: 'Express (6 palabras)',
    description: 'Partida rápida 10×10 ideal para abrir un regalo en persona.',
    config: {
      title: 'Auditoría Express 2026',
      subtitle: 'Seis palabras clave para validar tu pase directo al regalo.',
      recipient: 'Invitado/a Especial',
      gridSize: 10,
      difficulty: 'facil',
      wordMaskMode: 'mezclada',
      words: [
        { id: 'e1', word: 'REGALO', note: 'A un paso de cambiar de manos.' },
        { id: 'e2', word: 'FIESTA', note: 'Alegría validada para esta noche.' },
        { id: 'e3', word: 'DESEO', note: 'Registrado para el próximo año.' },
        { id: 'e4', word: 'ABRAZO', note: 'Imprescindible antes de abrir el sobre.' },
        { id: 'e5', word: 'BRINDIS', note: 'Copas listas para celebrar.' },
        { id: 'e6', word: 'MAGIA', note: 'Presente en cada detalle.' },
      ],
      unlockMessage:
        '¡Prueba superada en tiempo récord! Ya puedes abrir tu sorpresa.',
      giftTitle: 'Sobre Sorpresa Desbloqueado',
      giftMessage:
        'Auditoría exprés completada en tiempo récord. Ya puedes reclamar tu regalo oficial de Navidad 2026.',
      giftCode: 'EXPRESS-26',
      sender: 'Fit-to-Gift',
    },
  },
];
